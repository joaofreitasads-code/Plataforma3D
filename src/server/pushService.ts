import crypto from 'crypto';
import express, { type Request, type Response, type NextFunction } from 'express';
import webpush from 'web-push';
import { readJson, writeJson, hashSet, hashDelete, hashGetAll } from './storage.ts';
import { verifyAdminToken } from './emailService.ts';

/**
 * Notificações no celular (Web Push) da Central 3D.
 *
 * - O membro toca em "Ativar notificações" e o navegador gera uma inscrição.
 * - O dono envia pelo painel (Configurações → Automação → Notificação no celular).
 * - As chaves VAPID vêm de VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY; se não existirem,
 *   são geradas uma única vez e guardadas no banco (Redis), sem configuração manual.
 */

const SUBS_KEY = 'central3d:push:subs';
const VAPID_KEY = 'central3d:push:vapid';
const HISTORY_KEY = 'central3d:push:history';

interface StoredSubscription {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  email?: string;
  name?: string;
  userAgent?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PushHistoryItem {
  id: string;
  createdAt: string;
  title: string;
  body: string;
  url: string;
  image?: string;
  total: number;
  sent: number;
  failed: number;
  removed: number;
  test: boolean;
}

let vapidCache: { publicKey: string; privateKey: string } | null = null;

async function getVapidKeys(): Promise<{ publicKey: string; privateKey: string }> {
  if (vapidCache) return vapidCache;
  const envPub = (process.env.VAPID_PUBLIC_KEY || '').trim();
  const envPriv = (process.env.VAPID_PRIVATE_KEY || '').trim();
  if (envPub && envPriv) {
    vapidCache = { publicKey: envPub, privateKey: envPriv };
    return vapidCache;
  }
  const stored = await readJson<{ publicKey: string; privateKey: string }>(VAPID_KEY);
  if (stored?.publicKey && stored?.privateKey) {
    vapidCache = stored;
    return stored;
  }
  const generated = webpush.generateVAPIDKeys();
  await writeJson(VAPID_KEY, generated);
  vapidCache = generated;
  return generated;
}

function subId(endpoint: string): string {
  return crypto.createHash('sha256').update(endpoint).digest('hex').slice(0, 32);
}

function isValidSubscription(raw: unknown): raw is { endpoint: string; keys: { p256dh: string; auth: string } } {
  if (!raw || typeof raw !== 'object') return false;
  const s = raw as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  return (
    typeof s.endpoint === 'string' &&
    /^https:\/\//.test(s.endpoint) &&
    s.endpoint.length < 1000 &&
    typeof s.keys?.p256dh === 'string' &&
    typeof s.keys?.auth === 'string' &&
    s.keys.p256dh.length < 200 &&
    s.keys.auth.length < 100
  );
}

const rateBuckets = new Map<string, { count: number; reset: number }>();
function rateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const b = rateBuckets.get(key);
  if (!b || b.reset < now) {
    rateBuckets.set(key, { count: 1, reset: now + windowMs });
    return true;
  }
  b.count += 1;
  return b.count <= max;
}

function cleanText(v: unknown, max: number): string {
  return typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '';
}

function cleanUrl(v: unknown): string {
  const s = typeof v === 'string' ? v.trim() : '';
  if (!s) return '/';
  if (s.startsWith('/') && !s.startsWith('//')) return s.slice(0, 500);
  if (/^https:\/\/[^\s]+$/i.test(s)) return s.slice(0, 500);
  return '/';
}

export async function sendPushToAll(
  payload: { title: string; body: string; url: string; image?: string },
  options: { onlyEndpoint?: string; deadlineMs?: number } = {},
): Promise<{ total: number; sent: number; failed: number; removed: number }> {
  const keys = await getVapidKeys();
  const contact = (process.env.VAPID_SUBJECT || process.env.APP_URL || 'https://plataforma3-d.vercel.app').trim();
  webpush.setVapidDetails(contact.startsWith('mailto:') || contact.startsWith('https://') ? contact : `https://${contact}`, keys.publicKey, keys.privateKey);

  const all = await hashGetAll<StoredSubscription>(SUBS_KEY);
  let entries = Object.entries(all);
  if (options.onlyEndpoint) entries = entries.filter(([, s]) => s.endpoint === options.onlyEndpoint);

  const body = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url,
    image: payload.image || undefined,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: `central3d-${Date.now()}`,
  });

  const deadline = Date.now() + (options.deadlineMs ?? 50_000);
  let sent = 0;
  let failed = 0;
  const dead: string[] = [];
  const CONCURRENCY = 25;
  let idx = 0;

  async function worker() {
    while (idx < entries.length && Date.now() < deadline) {
      const [id, sub] = entries[idx++];
      try {
        await webpush.sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, body, { TTL: 60 * 60 * 24, urgency: 'normal' });
        sent += 1;
      } catch (err) {
        failed += 1;
        const code = (err as { statusCode?: number }).statusCode;
        // Inscrição expirada ou cancelada no aparelho: remove da lista
        if (code === 404 || code === 410) dead.push(id);
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, entries.length) }, worker));
  await hashDelete(SUBS_KEY, dead);
  return { total: entries.length, sent, failed, removed: dead.length };
}

export async function countPushSubscribers(): Promise<number> {
  return Object.keys(await hashGetAll<StoredSubscription>(SUBS_KEY)).length;
}

export function registerPushRoutes(app: express.Express) {
  const jsonParser = express.json({ limit: '32kb' });

  const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
    if (!verifyAdminToken(req.headers.authorization)) {
      res.status(401).json({ error: 'Sessão administrativa expirada ou inválida.' });
      return;
    }
    next();
  };

  app.get('/api/push/key', async (_req, res) => {
    try {
      const { publicKey } = await getVapidKeys();
      res.json({ publicKey });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/push/subscribe', jsonParser, async (req, res) => {
    const ip = (req.ip || 'x').toString();
    if (!rateLimit(`push-sub:${ip}`, 30, 10 * 60 * 1000)) {
      res.status(429).json({ error: 'Muitas solicitações.' });
      return;
    }
    const sub = req.body?.subscription;
    if (!isValidSubscription(sub)) {
      res.status(400).json({ error: 'Inscrição inválida.' });
      return;
    }
    const email = cleanText(req.body?.email, 160).toLowerCase();
    const now = new Date().toISOString();
    const id = subId(sub.endpoint);
    const existing = (await hashGetAll<StoredSubscription>(SUBS_KEY))[id];
    const record: StoredSubscription = {
      endpoint: sub.endpoint,
      keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth },
      email: email || existing?.email,
      name: cleanText(req.body?.name, 80) || existing?.name,
      userAgent: cleanText(req.headers['user-agent'], 200),
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };
    await hashSet(SUBS_KEY, id, record);
    res.json({ ok: true });
  });

  app.post('/api/push/unsubscribe', jsonParser, async (req, res) => {
    const endpoint = typeof req.body?.endpoint === 'string' ? req.body.endpoint : '';
    if (endpoint) await hashDelete(SUBS_KEY, [subId(endpoint)]);
    res.json({ ok: true });
  });

  app.get('/api/admin/push', requireAdmin, async (_req, res) => {
    const subs = await hashGetAll<StoredSubscription>(SUBS_KEY);
    const history = (await readJson<PushHistoryItem[]>(HISTORY_KEY)) || [];
    res.json({ subscribers: Object.keys(subs).length, history });
  });

  app.post('/api/admin/push/send', jsonParser, requireAdmin, async (req, res) => {
    const title = cleanText(req.body?.title, 80);
    const body = cleanText(req.body?.body, 240);
    const url = cleanUrl(req.body?.url);
    const imageRaw = typeof req.body?.image === 'string' ? req.body.image.trim() : '';
    const image = /^https:\/\/[^\s]+$/i.test(imageRaw) || (imageRaw.startsWith('/') && !imageRaw.startsWith('//')) ? imageRaw.slice(0, 500) : '';
    const testEndpoint = typeof req.body?.testEndpoint === 'string' ? req.body.testEndpoint : '';
    if (!title || !body) {
      res.status(400).json({ error: 'Preencha o título e a mensagem.' });
      return;
    }
    if (req.body?.test === true && !testEndpoint) {
      res.status(400).json({ error: 'Ative as notificações neste aparelho para receber o teste.' });
      return;
    }
    try {
      const result = await sendPushToAll({ title, body, url, image }, { onlyEndpoint: req.body?.test === true ? testEndpoint : undefined });
      const item: PushHistoryItem = {
        id: `push-${Date.now()}`,
        createdAt: new Date().toISOString(),
        title,
        body,
        url,
        image: image || undefined,
        ...result,
        test: req.body?.test === true,
      };
      const history = (await readJson<PushHistoryItem[]>(HISTORY_KEY)) || [];
      await writeJson(HISTORY_KEY, [item, ...history].slice(0, 50));
      res.json({ ok: true, result, subscribers: await countPushSubscribers(), history: [item, ...history].slice(0, 50) });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });
}
