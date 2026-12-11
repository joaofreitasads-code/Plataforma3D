import express, { type Request, type Response, type NextFunction } from 'express';
import { readJson, writeJson } from './storage.ts';
import { verifyAdminToken } from './emailService.ts';
import { OWNER_ADMIN_EMAIL } from '../data/dailyNotifications.ts';

/**
 * Produtos da esteira (ex.: Kit Lembrancinhas).
 * Cada produto tem preço, link de checkout e a lista de e-mails que compraram.
 * Quem está na lista vê o produto desbloqueado na área de membros.
 */
const STORE_KEY = 'product-access';
const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;

export const PRODUCT_IDS = ['lembrancinhas'] as const;
type ProductId = (typeof PRODUCT_IDS)[number];

interface ProductConfig {
  price: string;
  checkoutUrl: string;
  buyers: string[];
}

type ProductStore = Record<ProductId, ProductConfig>;

const DEFAULTS: ProductStore = {
  lembrancinhas: { price: 'R$ 27', checkoutUrl: '', buyers: [] },
};

async function loadStore(): Promise<ProductStore> {
  const saved = (await readJson<Partial<ProductStore>>(STORE_KEY)) || {};
  const out = { ...DEFAULTS } as ProductStore;
  for (const id of PRODUCT_IDS) out[id] = { ...DEFAULTS[id], ...(saved[id] || {}) };
  return out;
}

const hits = new Map<string, { count: number; resetAt: number }>();
function rateLimited(ip: string): boolean {
  const now = Date.now();
  const cur = hits.get(ip);
  if (!cur || cur.resetAt < now) {
    hits.set(ip, { count: 1, resetAt: now + 60_000 });
    return false;
  }
  cur.count += 1;
  return cur.count > 60;
}

function isProductId(id: string): id is ProductId {
  return (PRODUCT_IDS as readonly string[]).includes(id);
}

function sanitizeUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const v = raw.trim();
  if (!v) return '';
  try {
    const u = new URL(v);
    return u.protocol === 'https:' ? u.toString().slice(0, 500) : '';
  } catch {
    return '';
  }
}

type Handler = (req: Request, res: Response) => Promise<void>;
const safe = (fn: Handler) => async (req: Request, res: Response) => {
  try {
    await fn(req, res);
  } catch (err) {
    console.error('[products]', err);
    if (!res.headersSent) res.status(500).json({ error: 'Falha ao consultar o produto.', detail: err instanceof Error ? err.message.slice(0, 200) : String(err) });
  }
};

export function registerProducts(app: express.Express) {
  const json = express.json({ limit: '512kb' });
  const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
    if (!verifyAdminToken(req.headers.authorization)) {
      res.status(401).json({ error: 'Sessão administrativa expirada ou inválida.' });
      return;
    }
    next();
  };

  // Público: preço, checkout e se este e-mail já comprou
  app.get('/api/products/:id', safe(async (req, res) => {
    const id = req.params.id;
    if (!isProductId(id)) {
      res.status(404).json({ error: 'Produto não encontrado.' });
      return;
    }
    if (rateLimited(req.ip || 'anon')) {
      res.status(429).json({ error: 'Muitas consultas. Tente em instantes.' });
      return;
    }
    const email = String(req.query.email || '').trim().toLowerCase();
    const store = await loadStore();
    const p = store[id];
    res.json({
      id,
      price: p.price,
      checkoutUrl: p.checkoutUrl,
      unlocked: Boolean(email) && (email === OWNER_ADMIN_EMAIL || p.buyers.includes(email)),
    });
  }));

  // Admin: ver tudo
  app.get('/api/admin/products/:id', requireAdmin, safe(async (req, res) => {
    const id = req.params.id;
    if (!isProductId(id)) {
      res.status(404).json({ error: 'Produto não encontrado.' });
      return;
    }
    const store = await loadStore();
    res.json({ id, ...store[id] });
  }));

  // Admin: preço e link de checkout
  app.put('/api/admin/products/:id', json, requireAdmin, safe(async (req, res) => {
    const id = req.params.id;
    if (!isProductId(id)) {
      res.status(404).json({ error: 'Produto não encontrado.' });
      return;
    }
    const store = await loadStore();
    if (typeof req.body?.price === 'string' && req.body.price.trim()) store[id].price = req.body.price.trim().slice(0, 30);
    if (req.body && 'checkoutUrl' in req.body) {
      const url = sanitizeUrl(req.body.checkoutUrl);
      if (req.body.checkoutUrl && !url) {
        res.status(400).json({ error: 'Link de checkout inválido (precisa começar com https://).' });
        return;
      }
      store[id].checkoutUrl = url;
    }
    await writeJson(STORE_KEY, store);
    res.json({ id, ...store[id] });
  }));

  // Admin: liberar compradores (cola e-mails, CSV ou lista)
  app.post('/api/admin/products/:id/buyers', json, requireAdmin, safe(async (req, res) => {
    const id = req.params.id;
    if (!isProductId(id)) {
      res.status(404).json({ error: 'Produto não encontrado.' });
      return;
    }
    const text = typeof req.body?.text === 'string' ? req.body.text : '';
    const found: string[] = Array.from(new Set<string>((text.match(EMAIL_RE) || []).map((e: string) => e.toLowerCase())));
    const store = await loadStore();
    const before = new Set(store[id].buyers);
    const added = found.filter((e) => !before.has(e));
    store[id].buyers = [...added, ...store[id].buyers].slice(0, 20000);
    await writeJson(STORE_KEY, store);
    res.json({ id, ...store[id], addedCount: added.length, foundCount: found.length });
  }));

  // Admin: remover acesso
  app.delete('/api/admin/products/:id/buyers/:email', requireAdmin, safe(async (req, res) => {
    const id = req.params.id;
    if (!isProductId(id)) {
      res.status(404).json({ error: 'Produto não encontrado.' });
      return;
    }
    const email = String(req.params.email || '').toLowerCase();
    const store = await loadStore();
    store[id].buyers = store[id].buyers.filter((e) => e !== email);
    await writeJson(STORE_KEY, store);
    res.json({ id, ...store[id] });
  }));
}
