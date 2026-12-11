import crypto from 'crypto';
import type { Express, Request, Response, NextFunction } from 'express';
import express from 'express';
import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import {
  DEFAULT_DAILY_CAMPAIGNS,
  OWNER_ADMIN_EMAIL,
  type CampaignOfferItem,
  type DailyCampaignConfig,
  type DailySlotId,
} from '../data/dailyNotifications.ts';
import {
  readJson,
  writeJson,
  getStorageLabel,
  isPersistentStorageConfigured,
  acquireLock,
  releaseLock,
  pushToList,
  popAllFromList,
} from './storage.ts';

export interface SubscriberRecord {
  email: string;
  name: string;
  source: 'login' | 'manual' | 'import';
  subscribed: boolean;
  createdAt: string;
  lastNotifiedAt?: string;
}

export interface EmailDispatchLog {
  id: string;
  timestamp: string;
  slotId: DailySlotId | 'custom';
  slotLabel: string;
  subject: string;
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  provider: 'resend' | 'smtp' | 'none';
  mode: 'auto' | 'manual' | 'test';
  status: 'sent' | 'partial' | 'not_configured' | 'no_recipients' | 'error' | 'queued' | 'sending' | 'canceled';
  note?: string;
}

interface AdminCredentialHash {
  salt: string;
  hash: string;
  claimedAt: string;
}

/** Aviso enviado por um disparo personalizado: aparece no sino de notificações da plataforma. */
export interface BroadcastNotice {
  id: string;
  createdAt: string;
  categoryTag: string;
  subject: string;
  headline: string;
  introText: string;
  items: CampaignOfferItem[];
}

/** Conteúdo de um disparo (um dos 3 turnos diários ou um disparo personalizado). */
type CampaignContent = Pick<
  DailyCampaignConfig,
  'slotLabel' | 'categoryTag' | 'subject' | 'headline' | 'introText' | 'items'
> & { id: DailySlotId | 'custom' };

interface EmailAutomationStore {
  automationEnabled: boolean;
  subscribers: SubscriberRecord[];
  campaigns: DailyCampaignConfig[];
  logs: EmailDispatchLog[];
  adminCredentialHash: AdminCredentialHash | null;
  notices: BroadcastNotice[];
  /** Segredo gerado automaticamente quando SESSION_SECRET não está definido no ambiente. */
  sessionSecret?: string;
}

const STORE_KEY = 'email-automation';
const QUEUE_KEY = 'email-queue';
const QUEUE_LOCK_KEY = 'email-queue-lock';
const QUEUE_INBOX_KEY = 'email-queue-inbox';

/** Um disparo grande é enviado aos poucos: respeita o limite diário do provedor e o tempo da Vercel. */
interface QueueJob {
  id: string;
  logId: string;
  createdAt: string;
  mode: 'auto' | 'manual';
  content: CampaignContent;
  baseUrl: string;
  recipients: Array<{ email: string; name: string }>;
  cursor: number;
  sent: number;
  failed: number;
  lastError?: string;
  /** Destinatários devolvidos ao fim da lista por limite do provedor */
  requeued?: number;
}

interface QueueState {
  jobs: QueueJob[];
  daily: { date: string; count: number };
  /** Provedor (ex.: Gmail) recusou por limite: espera até este horário para tentar de novo */
  pausedUntil?: string;
}

export interface QueueStatus {
  pending: number;
  jobs: Array<{ id: string; subject: string; total: number; sent: number; failed: number; createdAt: string }>;
  dailyCount: number;
  dailyLimit: number;
  limitReached: boolean;
  pausedUntil?: string;
}

/** Limite diário de e-mails. Gmail comum aceita ~500/dia; Resend grátis, 100/dia. */
function getDailyLimit(provider: 'resend' | 'smtp' | 'none'): number {
  const fromEnv = Number(process.env.EMAIL_DAILY_LIMIT);
  if (Number.isFinite(fromEnv) && fromEnv > 0) return Math.floor(fromEnv);
  if (provider === 'resend') return 95;
  if (provider === 'smtp') {
    const user = (process.env.SMTP_USER || '').toLowerCase();
    const host = (process.env.SMTP_HOST || '').toLowerCase();
    return user.endsWith('@gmail.com') || host.includes('gmail') ? 400 : 1000;
  }
  return 0;
}
const MAX_NOTICES = 30;
const MAX_BULK_LINES = 5000;

// Em serverless cada execução pode ser uma instância nova: o segredo precisa ser estável.
// Usa SESSION_SECRET do ambiente; senão, um segredo gerado uma vez e salvo no armazenamento.
let runtimeSessionSecret = (process.env.SESSION_SECRET || '').trim();
function getSessionSecret(): string {
  if (!runtimeSessionSecret) {
    runtimeSessionSecret = crypto.randomBytes(32).toString('hex');
  }
  return runtimeSessionSecret;
}
const EMAIL_REGEX = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;
const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

const LOGIN_RATE_WINDOW_MS = 10 * 60 * 1000;
const LOGIN_RATE_MAX_ATTEMPTS = 10;
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || 'unknown';
}

function checkRateLimit(bucketKey: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(bucketKey);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= limit) {
    return false;
  }
  entry.count += 1;
  return true;
}

function escapeHtml(raw: string): string {
  return String(raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeHttpUrl(rawUrl: string, fallback: string): string {
  try {
    const parsed = new URL(String(rawUrl).trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // ignore invalid URL
  }
  return fallback;
}

function getSaoPauloClock(): { dateStr: string; timeStr: string; minutes: number } {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const get = (t: string) => parts.find((p) => p.type === t)?.value || '00';
  const year = get('year');
  const month = get('month');
  const day = get('day');
  let hourNum = Number(get('hour'));
  if (hourNum === 24) hourNum = 0;
  const minNum = Number(get('minute'));
  const hh = String(hourNum).padStart(2, '0');
  const mm = String(minNum).padStart(2, '0');
  return {
    dateStr: `${year}-${month}-${day}`,
    timeStr: `${hh}:${mm}`,
    minutes: hourNum * 60 + minNum,
  };
}

function parseMinutes(timeStr: string): number {
  const m = TIME_REGEX.exec(timeStr);
  if (!m) return 9 * 60;
  return Number(m[1]) * 60 + Number(m[2]);
}

function getConfiguredProvider(): {
  provider: 'resend' | 'smtp' | 'none';
  from: string;
  label: string;
} {
  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  const smtpUser = (process.env.SMTP_USER || '').trim();
  const smtpPass = (process.env.SMTP_PASS || '').trim();
  const smtpHost = (process.env.SMTP_HOST || '').trim();
  const customFrom = (process.env.EMAIL_FROM || '').trim();

  if (resendKey) {
    return {
      provider: 'resend',
      from: customFrom || 'Central 3D <onboarding@resend.dev>',
      label: 'Resend API',
    };
  }

  if (smtpUser && smtpPass && (smtpHost || smtpUser.includes('@'))) {
    const resolvedHost = smtpHost || (smtpUser.toLowerCase().endsWith('@gmail.com') ? 'smtp.gmail.com' : '');
    if (resolvedHost) {
      return {
        provider: 'smtp',
        from: customFrom || `Central 3D <${smtpUser}>`,
        label: `SMTP (${resolvedHost})`,
      };
    }
  }

  return {
    provider: 'none',
    from: customFrom || 'Central 3D',
    label: 'Não configurado',
  };
}

function signUnsubscribeToken(email: string): string {
  const normalized = email.trim().toLowerCase();
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(`unsub:${normalized}`).digest('base64url');
  const payload = Buffer.from(normalized, 'utf8').toString('base64url');
  return `${payload}.${sig}`;
}

function verifyUnsubscribeToken(token: string): string | null {
  const parts = String(token || '').split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  let email = '';
  try {
    email = Buffer.from(payload, 'base64url').toString('utf8').trim().toLowerCase();
  } catch {
    return null;
  }
  if (!EMAIL_REGEX.test(email)) return null;
  const expected = crypto.createHmac('sha256', getSessionSecret()).update(`unsub:${email}`).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  return email;
}

function getAllowedAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || OWNER_ADMIN_EMAIL).trim().toLowerCase();
}

function issueAdminToken(adminEmail: string): string {
  const payloadObj = {
    role: 'admin',
    email: adminEmail.trim().toLowerCase(),
    exp: Date.now() + 12 * 60 * 60 * 1000,
    jti: crypto.randomBytes(12).toString('hex'),
  };
  const payload = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(`admin:${payload}`).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyAdminToken(authHeader: string | undefined): boolean {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice('Bearer '.length).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', getSessionSecret()).update(`admin:${payload}`).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      email?: string;
      exp?: number;
    };
    return (
      decoded.role === 'admin' &&
      typeof decoded.email === 'string' &&
      decoded.email.trim().toLowerCase() === getAllowedAdminEmail() &&
      typeof decoded.exp === 'number' &&
      decoded.exp > Date.now()
    );
  } catch {
    return false;
  }
}

function timingSafeCompareStrings(a: string, b: string): boolean {
  const da = crypto.createHash('sha256').update(a).digest();
  const db = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(da, db);
}

function hashPasscode(passcode: string): AdminCredentialHash {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return { salt, hash, claimedAt: new Date().toISOString() };
}

function verifyScryptPasscode(passcode: string, saved: AdminCredentialHash): boolean {
  const derived = crypto.scryptSync(passcode, saved.salt, 64);
  const stored = Buffer.from(saved.hash, 'hex');
  return derived.length === stored.length && crypto.timingSafeEqual(derived, stored);
}

function cloneDefaultCampaigns(): DailyCampaignConfig[] {
  return DEFAULT_DAILY_CAMPAIGNS.map((c) => ({
    ...c,
    items: c.items.map((item) => ({ ...item })),
  }));
}

function buildCampaignEmailHtml(
  campaign: CampaignContent,
  recipientName: string,
  recipientEmail: string,
  baseAppUrl: string
): string {
  const safeBaseUrl = sanitizeHttpUrl(baseAppUrl, 'https://central3d.app');
  const unsubToken = signUnsubscribeToken(recipientEmail);
  const unsubUrl = `${safeBaseUrl.replace(/\/+$/, '')}/api/unsubscribe?token=${encodeURIComponent(unsubToken)}`;
  const firstName = escapeHtml((recipientName || '').trim().split(/\s+/)[0] || 'Membro VIP');

  const cardsHtml = campaign.items
    .map((item) => {
      const safeTitle = escapeHtml(item.title);
      const safeSubtitle = escapeHtml(item.subtitle);
      const safeCta = escapeHtml(item.ctaLabel || 'Acessar Agora');
      const safeUrl = sanitizeHttpUrl(item.url, safeBaseUrl);
      const badgeHtml = item.badge
        ? `<span style="display:inline-block;padding:3px 9px;border-radius:6px;background:#ff5500;color:#ffffff;font-size:10px;font-weight:800;letter-spacing:0.6px;text-transform:uppercase;margin-bottom:8px;">${escapeHtml(item.badge)}</span>`
        : '';
      const priceHtml = item.price
        ? `<span style="font-size:16px;font-weight:900;color:#ff7733;margin-right:12px;">${escapeHtml(item.price)}</span>`
        : '';

      return `
        <tr>
          <td style="padding:0 0 14px 0;">
            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#141824;border:1px solid #242a3b;border-radius:16px;">
              <tr>
                <td style="padding:18px 20px;">
                  ${badgeHtml}
                  <div style="font-size:16px;font-weight:800;color:#ffffff;line-height:1.35;margin-bottom:6px;">${safeTitle}</div>
                  <div style="font-size:13px;color:#b4bccd;line-height:1.5;margin-bottom:14px;">${safeSubtitle}</div>
                  <table cellpadding="0" cellspacing="0" border="0">
                    <tr>
                      <td style="vertical-align:middle;">
                        ${priceHtml}
                      </td>
                      <td style="vertical-align:middle;">
                        <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:10px 18px;border-radius:10px;background:#ff5500;color:#ffffff;font-size:12px;font-weight:800;text-decoration:none;text-transform:uppercase;letter-spacing:0.5px;">
                          ${safeCta} →
                        </a>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      `;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(campaign.subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#0a0b0e;font-family:Arial,Helvetica,sans-serif;color:#ffffff;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#0a0b0e;padding:28px 14px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background-color:#0e1118;border:1px solid #1f2433;border-radius:24px;overflow:hidden;">
          <tr>
            <td style="padding:26px 28px 20px 28px;border-bottom:1px solid #1c202e;background:linear-gradient(135deg,#171b27 0%,#0e1118 100%);">
              <div style="font-size:11px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;color:#ff7733;margin-bottom:8px;">
                CENTRAL 3D • ${escapeHtml(campaign.categoryTag)}
              </div>
              <div style="font-size:22px;font-weight:900;color:#ffffff;line-height:1.25;">
                ${escapeHtml(campaign.headline)}
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 28px 10px 28px;">
              <p style="margin:0 0 14px 0;font-size:14px;line-height:1.6;color:#d2d8e6;">
                Olá, <strong style="color:#ffffff;">${firstName}</strong>!
              </p>
              <p style="margin:0 0 22px 0;font-size:14px;line-height:1.6;color:#b4bccd;">
                ${escapeHtml(campaign.introText)}
              </p>
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                ${cardsHtml}
              </table>
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:8px;">
                <tr>
                  <td align="center" style="padding:14px 0 8px 0;">
                    <a href="${safeBaseUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 24px;border-radius:12px;border:1px solid #ff5500;color:#ff7733;font-size:12px;font-weight:800;text-decoration:none;text-transform:uppercase;">
                      Abrir Área de Membros Central 3D
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px 24px 28px;border-top:1px solid #1c202e;text-align:center;">
              <p style="margin:0 0 8px 0;font-size:11px;color:#7d8597;line-height:1.5;">
                Você está recebendo este informativo diário porque faz parte da Área de Membros Central 3D.
              </p>
              <p style="margin:0;font-size:11px;color:#7d8597;">
                Não quer mais receber lembretes diários? <a href="${unsubUrl}" style="color:#ff7733;text-decoration:underline;">Cancelar inscrição</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function normalizeStore(raw: Partial<EmailAutomationStore> | null): EmailAutomationStore {
  return {
    automationEnabled: typeof raw?.automationEnabled === 'boolean' ? raw.automationEnabled : true,
    subscribers: Array.isArray(raw?.subscribers) ? raw!.subscribers : [],
    campaigns:
      Array.isArray(raw?.campaigns) && raw!.campaigns.length === 3 ? raw!.campaigns : cloneDefaultCampaigns(),
    logs: Array.isArray(raw?.logs) ? raw!.logs.slice(0, 50) : [],
    adminCredentialHash: raw?.adminCredentialHash || null,
    notices: Array.isArray(raw?.notices) ? raw!.notices.slice(0, MAX_NOTICES) : [],
    sessionSecret: typeof raw?.sessionSecret === 'string' ? raw.sessionSecret : undefined,
  };
}

export interface EmailAutomationOptions {
  /** Liga o agendador interno de 60s (servidor Node contínuo). Na Vercel quem dispara é o Cron. */
  enableIntervalScheduler?: boolean;
}

export function registerEmailAutomation(app: Express, options: EmailAutomationOptions = {}) {
  let store: EmailAutomationStore = normalizeStore(null);

  const NOTICES_KEY = 'email-notices';
  let lastNoticesJson = '';
  let noticesCache: { at: number; notices: unknown[] } | null = null;

  const refreshStore = async () => {
    try {
      store = normalizeStore(await readJson<Partial<EmailAutomationStore>>(STORE_KEY));
    } catch (err) {
      console.error('Failed to load email automation store:', err);
    }
    if (!(process.env.SESSION_SECRET || '').trim()) {
      if (!store.sessionSecret) {
        store.sessionSecret = crypto.randomBytes(32).toString('hex');
        await saveStore();
      }
      runtimeSessionSecret = store.sessionSecret;
    }
  };

  const saveStore = async () => {
    try {
      await writeJson(STORE_KEY, store);
      // Cópia pequena só dos avisos: /api/notices (consultado por todos os membros) lê só isso
      const noticesJson = JSON.stringify(store.notices.slice(0, 15));
      if (noticesJson !== lastNoticesJson) {
        await writeJson(NOTICES_KEY, store.notices.slice(0, 15));
        lastNoticesJson = noticesJson;
      }
      noticesCache = { at: Date.now(), notices: store.notices.slice(0, 15) };
    } catch (err) {
      console.error('Failed to persist email automation store:', err);
    }
  };

  // Recarrega os dados antes de cada rota (cada execução serverless pode ser uma instância nova)
  app.use(['/api/subscribers', '/api/unsubscribe', '/api/admin', '/api/cron'], (_req, _res, next) => {
    refreshStore().then(() => next(), next);
  });

  const resolveAppBaseUrl = (req?: Request): string => {
    const envUrl = (process.env.APP_URL || '').trim();
    if (envUrl && envUrl !== 'MY_APP_URL') {
      return sanitizeHttpUrl(envUrl, 'https://central3d.app');
    }
    if (req) {
      const host = req.headers['x-forwarded-host'] || req.headers.host;
      const proto = req.headers['x-forwarded-proto'] || 'https';
      if (typeof host === 'string' && host.trim()) {
        return sanitizeHttpUrl(`${String(proto).split(',')[0]}://${host.split(',')[0].trim()}`, 'https://central3d.app');
      }
    }
    return 'https://central3d.app';
  };

  const sendViaResend = async (
    from: string,
    toEmail: string,
    subject: string,
    html: string
  ): Promise<void> => {
    const apiKey = (process.env.RESEND_API_KEY || '').trim();
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [toEmail],
        subject,
        html,
      }),
    });
    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      throw new Error(`Resend HTTP ${res.status}: ${errBody.slice(0, 160)}`);
    }
  };

  let cachedSmtpTransporter: Transporter | null = null;
  let cachedSmtpKey = '';

  const sendViaSmtp = async (
    from: string,
    toEmail: string,
    subject: string,
    html: string
  ): Promise<void> => {
    const smtpUser = (process.env.SMTP_USER || '').trim();
    const smtpPass = (process.env.SMTP_PASS || '').trim();
    const smtpHost =
      (process.env.SMTP_HOST || '').trim() ||
      (smtpUser.toLowerCase().endsWith('@gmail.com') ? 'smtp.gmail.com' : '');
    const smtpPort = Number(process.env.SMTP_PORT) || 465;
    const key = `${smtpHost}:${smtpPort}:${smtpUser}`;
    if (!cachedSmtpTransporter || cachedSmtpKey !== key) {
      cachedSmtpTransporter = nodemailer.createTransport({
        // Reaproveita a conexão: enviar centenas de e-mails fica bem mais rápido
        pool: true,
        maxConnections: 3,
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });
      cachedSmtpKey = key;
    }
    await cachedSmtpTransporter.sendMail({
      from,
      to: toEmail,
      subject,
      html,
    });
  };

  const sendViaResendBatch = async (
    from: string,
    messages: Array<{ to: string; subject: string; html: string }>
  ): Promise<void> => {
    const apiKey = (process.env.RESEND_API_KEY || '').trim();
    const res = await fetch('https://api.resend.com/emails/batch', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(messages.map((m) => ({ from, to: [m.to], subject: m.subject, html: m.html }))),
    });
    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      throw new Error(`Resend HTTP ${res.status}: ${errBody.slice(0, 160)}`);
    }
  };

  const dispatchCampaign = async (
    campaign: CampaignContent,
    recipients: Array<{ email: string; name: string }>,
    mode: 'auto' | 'manual' | 'test',
    baseAppUrl: string
  ): Promise<EmailDispatchLog> => {
    const cfg = getConfiguredProvider();
    const timestamp = new Date().toISOString();
    const id = `log-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;

    if (recipients.length === 0) {
      const log: EmailDispatchLog = {
        id,
        timestamp,
        slotId: campaign.id,
        slotLabel: campaign.slotLabel,
        subject: campaign.subject,
        totalRecipients: 0,
        sentCount: 0,
        failedCount: 0,
        provider: cfg.provider,
        mode,
        status: 'no_recipients',
        note: 'Nenhum cliente inscrito com e-mail ativo ainda.',
      };
      store.logs = [log, ...store.logs].slice(0, 50);
      await saveStore();
      return log;
    }

    if (cfg.provider === 'none') {
      const log: EmailDispatchLog = {
        id,
        timestamp,
        slotId: campaign.id,
        slotLabel: campaign.slotLabel,
        subject: campaign.subject,
        totalRecipients: recipients.length,
        sentCount: 0,
        failedCount: recipients.length,
        provider: 'none',
        mode,
        status: 'not_configured',
        note: 'Configure RESEND_API_KEY ou SMTP_USER + SMTP_PASS nas variáveis de ambiente da Vercel para enviar e-mails reais.',
      };
      store.logs = [log, ...store.logs].slice(0, 50);
      await saveStore();
      return log;
    }

    let sentCount = 0;
    let failedCount = 0;
    let lastError = '';

    const markNotified = (email: string) => {
      if (mode === 'test') return;
      const existing = store.subscribers.find((s) => s.email === email);
      if (existing) existing.lastNotifiedAt = timestamp;
    };

    if (cfg.provider === 'resend' && recipients.length > 1) {
      // Resend aceita até 100 e-mails por chamada: bem mais rápido dentro do limite de tempo da Vercel
      for (let i = 0; i < recipients.length; i += 100) {
        const chunk = recipients.slice(i, i + 100);
        try {
          await sendViaResendBatch(
            cfg.from,
            chunk.map((r) => ({
              to: r.email,
              subject: campaign.subject,
              html: buildCampaignEmailHtml(campaign, r.name, r.email, baseAppUrl),
            }))
          );
          sentCount += chunk.length;
          chunk.forEach((r) => markNotified(r.email));
        } catch (err) {
          failedCount += chunk.length;
          lastError = err instanceof Error ? err.message : 'Erro desconhecido';
        }
      }
    } else {
      for (const recipient of recipients) {
        try {
          const html = buildCampaignEmailHtml(campaign, recipient.name, recipient.email, baseAppUrl);
          if (cfg.provider === 'resend') {
            await sendViaResend(cfg.from, recipient.email, campaign.subject, html);
          } else {
            await sendViaSmtp(cfg.from, recipient.email, campaign.subject, html);
          }
          sentCount += 1;
          markNotified(recipient.email);
        } catch (err) {
          failedCount += 1;
          lastError = err instanceof Error ? err.message : 'Erro desconhecido';
        }
      }
    }

    const log: EmailDispatchLog = {
      id,
      timestamp,
      slotId: campaign.id,
      slotLabel: campaign.slotLabel,
      subject: campaign.subject,
      totalRecipients: recipients.length,
      sentCount,
      failedCount,
      provider: cfg.provider,
      mode,
      status: sentCount > 0 && failedCount === 0 ? 'sent' : sentCount > 0 ? 'partial' : 'error',
      note: lastError || undefined,
    };

    store.logs = [log, ...store.logs].slice(0, 50);
    await saveStore();
    return log;
  };

  // ---------------------------------------------------------------------------
  // Fila de envio
  // ---------------------------------------------------------------------------
  const loadQueue = async (): Promise<QueueState> => {
    try {
      const raw = await readJson<Partial<QueueState>>(QUEUE_KEY);
      return {
        jobs: Array.isArray(raw?.jobs) ? raw!.jobs : [],
        daily: raw?.daily && typeof raw.daily.count === 'number' ? raw.daily : { date: '', count: 0 },
      };
    } catch {
      return { jobs: [], daily: { date: '', count: 0 } };
    }
  };

  const summarizeQueue = (queue: QueueState): QueueStatus => {
    const cfg = getConfiguredProvider();
    const today = getSaoPauloClock().dateStr;
    const dailyCount = queue.daily.date === today ? queue.daily.count : 0;
    const dailyLimit = getDailyLimit(cfg.provider);
    return {
      pending: queue.jobs.reduce((acc, j) => acc + (j.recipients.length - j.cursor), 0),
      jobs: queue.jobs.map((j) => ({
        id: j.id,
        subject: j.content.subject,
        total: j.recipients.length - (j.requeued || 0),
        sent: j.sent,
        failed: j.failed,
        createdAt: j.createdAt,
      })),
      dailyCount,
      dailyLimit,
      pausedUntil: queue.pausedUntil && Date.parse(queue.pausedUntil) > Date.now() ? queue.pausedUntil : undefined,
      limitReached:
        dailyCount >= dailyLimit || Boolean(queue.pausedUntil && Date.parse(queue.pausedUntil) > Date.now()),
    };
  };

  /** Atualiza o registro do histórico de um disparo da fila (relendo os dados para não sobrescrever nada). */
  const updateQueueLog = async (job: QueueJob, status: EmailDispatchLog['status']) => {
    await refreshStore();
    const log = store.logs.find((l) => l.id === job.logId);
    if (!log) return;
    log.sentCount = job.sent;
    log.failedCount = job.failed;
    log.status = status;
    log.note = job.lastError;
    await saveStore();
  };

  /** Coloca um disparo na fila. Retorna o registro criado no histórico. */
  const enqueueCampaign = async (
    content: CampaignContent,
    recipients: Array<{ email: string; name: string }>,
    mode: 'auto' | 'manual',
    baseAppUrl: string
  ): Promise<EmailDispatchLog> => {
    const cfg = getConfiguredProvider();
    if (recipients.length === 0 || cfg.provider === 'none') {
      // Registra no histórico o motivo de não enviar
      return dispatchCampaign(content, recipients, mode, baseAppUrl);
    }
    const log: EmailDispatchLog = {
      id: `log-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      timestamp: new Date().toISOString(),
      slotId: content.id,
      slotLabel: content.slotLabel,
      subject: content.subject,
      totalRecipients: recipients.length,
      sentCount: 0,
      failedCount: 0,
      provider: cfg.provider,
      mode,
      status: 'queued',
    };
    store.logs = [log, ...store.logs].slice(0, 50);
    await saveStore();

    await pushToList(QUEUE_INBOX_KEY, {
      id: `job-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      logId: log.id,
      createdAt: log.timestamp,
      mode,
      content,
      baseUrl: baseAppUrl,
      recipients,
      cursor: 0,
      sent: 0,
      failed: 0,
    } satisfies QueueJob);
    return log;
  };

  /** Envia o próximo pedaço da fila dentro do tempo e do limite diário. */
  const isSendingLimitError = (message: string) =>
    /5\.4\.5|sending limit|limit exceeded|rate.?limit|too many|quota|429/i.test(message);

  const processQueue = async (budgetMs: number): Promise<QueueStatus> => {
    const lockToken = await acquireLock(QUEUE_LOCK_KEY, Math.ceil(budgetMs / 1000) + 20);
    if (!lockToken) {
      // Outra execução já está enviando: só informa o andamento
      return summarizeQueue(await loadQueue());
    }
    const startedAt = Date.now();
    const queue = await loadQueue();
    try {
      const incoming = await popAllFromList<QueueJob>(QUEUE_INBOX_KEY);
      if (incoming.length > 0) {
        queue.jobs.push(...incoming);
        await writeJson(QUEUE_KEY, queue);
      }
      const cfg = getConfiguredProvider();
      if (cfg.provider === 'none') return summarizeQueue(queue);
      const today = getSaoPauloClock().dateStr;
      if (queue.daily.date !== today) queue.daily = { date: today, count: 0 };
      const dailyLimit = getDailyLimit(cfg.provider);
      const unsubscribed = new Set(store.subscribers.filter((s) => !s.subscribed).map((s) => s.email));

      let sinceSave = 0;
      const pausedNow = Boolean(queue.pausedUntil && Date.parse(queue.pausedUntil) > Date.now());
      let providerLimitHit = false;
      while (
        queue.jobs.length > 0 &&
        !pausedNow &&
        !providerLimitHit &&
        Date.now() - startedAt < budgetMs &&
        queue.daily.count < dailyLimit
      ) {
        const job = queue.jobs[0];
        if (job.cursor === 0 && job.sent === 0) await updateQueueLog(job, 'sending');

        const chunkSize = Math.min(cfg.provider === 'resend' ? 100 : 6, dailyLimit - queue.daily.count);
        const chunk = job.recipients
          .slice(job.cursor, job.cursor + chunkSize)
          .filter((r) => !unsubscribed.has(r.email));
        const advanced = Math.min(chunkSize, job.recipients.length - job.cursor);

        if (chunk.length > 0) {
          if (cfg.provider === 'resend') {
            try {
              await sendViaResendBatch(
                cfg.from,
                chunk.map((r) => ({
                  to: r.email,
                  subject: job.content.subject,
                  html: buildCampaignEmailHtml(job.content, r.name, r.email, job.baseUrl),
                }))
              );
              job.sent += chunk.length;
            } catch (err) {
              const message = err instanceof Error ? err.message : 'Erro desconhecido';
              job.lastError = message;
              if (isSendingLimitError(message)) {
                // Limite do provedor: devolve o lote para a fila e para por hoje
                job.recipients.push(...chunk);
                job.requeued = (job.requeued || 0) + chunk.length;
                providerLimitHit = true;
              } else {
                job.failed += chunk.length;
              }
            }
          } else {
            const results = await Promise.allSettled(
              chunk.map((r) =>
                sendViaSmtp(
                  cfg.from,
                  r.email,
                  job.content.subject,
                  buildCampaignEmailHtml(job.content, r.name, r.email, job.baseUrl)
                )
              )
            );
            results.forEach((result, idx) => {
              if (result.status === 'fulfilled') {
                job.sent += 1;
                queue.daily.count += 1;
                return;
              }
              const message = result.reason instanceof Error ? result.reason.message : 'Erro desconhecido';
              job.lastError = message;
              if (isSendingLimitError(message)) {
                // Gmail recusou por limite diário: não é falha, tenta de novo amanhã
                job.recipients.push(chunk[idx]);
                job.requeued = (job.requeued || 0) + 1;
                providerLimitHit = true;
              } else {
                job.failed += 1;
                queue.daily.count += 1;
              }
            });
          }
          if (cfg.provider === 'resend' && !providerLimitHit) queue.daily.count += chunk.length;
        }
        job.cursor += advanced;

        if (job.cursor >= job.recipients.length) {
          queue.jobs.shift();
          await writeJson(QUEUE_KEY, queue);
          sinceSave = 0;
          await updateQueueLog(
            job,
            job.failed === 0 ? 'sent' : job.sent > 0 ? 'partial' : 'error'
          );
        } else if (++sinceSave >= 5) {
          await writeJson(QUEUE_KEY, queue);
          sinceSave = 0;
        }
      }
      if (providerLimitHit) queue.pausedUntil = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
      await writeJson(QUEUE_KEY, queue);
      if (queue.jobs[0] && queue.jobs[0].sent + queue.jobs[0].failed > 0) {
        await updateQueueLog(queue.jobs[0], 'sending');
      }
      return summarizeQueue(queue);
    } finally {
      await releaseLock(QUEUE_LOCK_KEY, lockToken);
    }
  };

  // JSON parser scoped only to API routes handled here
  const jsonParser = express.json({ limit: '256kb' });

  // Middleware protecting admin routes
  const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
    if (!verifyAdminToken(req.headers.authorization)) {
      res.status(401).json({ error: 'Sessão administrativa expirada ou inválida.' });
      return;
    }
    next();
  };

  // Public member registration (auto-called on login without exposing subscriber list)
  app.post('/api/subscribers/register', jsonParser, async (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`sub:${ip}`, 40, 10 * 60 * 1000)) {
      res.status(429).json({ error: 'Muitas solicitações. Tente em alguns minutos.' });
      return;
    }

    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const rawName = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 80) : '';
    const forceResubscribe = req.body?.resubscribe === true;

    if (!EMAIL_REGEX.test(rawEmail) || rawEmail.length > 160) {
      res.status(400).json({ error: 'E-mail inválido.' });
      return;
    }

    const safeName = rawName || 'Membro VIP';
    const existing = store.subscribers.find((s) => s.email === rawEmail);
    let changed = false;
    if (existing) {
      if (existing.name !== safeName && (existing.source === 'login' || existing.name === 'Cliente Central 3D')) {
        existing.name = safeName;
        changed = true;
      }
      if (forceResubscribe && !existing.subscribed) {
        existing.subscribed = true;
        changed = true;
      }
    } else {
      changed = true;
      store.subscribers.unshift({
        email: rawEmail,
        name: safeName,
        source: 'login',
        subscribed: true,
        createdAt: new Date().toISOString(),
      });
    }
    if (changed) await saveStore();
    res.json({ ok: true, subscribed: existing ? existing.subscribed : true });
  });

  // Public one-click unsubscribe from email footer
  app.get('/api/unsubscribe', async (req, res) => {
    const token = typeof req.query.token === 'string' ? req.query.token : '';
    const email = verifyUnsubscribeToken(token);
    if (!email) {
      res
        .status(400)
        .setHeader('Content-Type', 'text/html; charset=utf-8')
        .send(
          '<!doctype html><html lang="pt-BR"><body style="background:#0a0b0e;color:#fff;font-family:sans-serif;padding:40px;text-align:center;"><h2>Link de cancelamento inválido ou expirado.</h2></body></html>'
        );
      return;
    }

    const record = store.subscribers.find((s) => s.email === email);
    if (record) {
      record.subscribed = false;
      await saveStore();
    }

    res
      .status(200)
      .setHeader('Content-Type', 'text/html; charset=utf-8')
      .send(
        `<!doctype html><html lang="pt-BR"><body style="background:#0a0b0e;color:#fff;font-family:sans-serif;padding:48px 20px;text-align:center;"><div style="max-width:460px;margin:0 auto;background:#12151e;border:1px solid #252a38;border-radius:20px;padding:32px;"><h2 style="color:#ff5500;margin-top:0;">Inscrição Cancelada</h2><p style="color:#cbd5e1;font-size:14px;line-height:1.6;">O e-mail <strong>${escapeHtml(
          email
        )}</strong> não receberá mais os lembretes diários da Central 3D.</p></div></body></html>`
      );
  });

  // Admin Auth Status
  app.get('/api/admin/auth/status', async (req, res) => {
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const envLocked = Boolean(envPasscode);
    const hasClaimedPasscode = Boolean(store.adminCredentialHash);
    const configured = envLocked || hasClaimedPasscode;
    const authenticated = verifyAdminToken(req.headers.authorization);
    res.json({ configured, envLocked, hasClaimedPasscode, authenticated });
  });

  // First-run atomic Admin Passcode Claim (only available for owner email when ADMIN_PASSCODE env is unset and nothing claimed yet)
  app.post('/api/admin/auth/claim', jsonParser, async (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`claim:${ip}`, 5, LOGIN_RATE_WINDOW_MS)) {
      res.status(429).json({ error: 'Muitas tentativas. Aguarde alguns minutos.' });
      return;
    }

    const requestEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const allowedEmail = getAllowedAdminEmail();
    if (requestEmail !== allowedEmail) {
      res.status(403).json({ error: 'Acesso restrito exclusivamente ao e-mail do proprietário.' });
      return;
    }

    if ((process.env.ADMIN_PASSCODE || '').trim()) {
      res.status(403).json({ error: 'A senha de administrador já está definida nas variáveis do servidor.' });
      return;
    }
    if (store.adminCredentialHash) {
      res.status(409).json({ error: 'A senha de administrador já foi configurada anteriormente.' });
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 6 || passcode.length > 100) {
      res.status(400).json({ error: 'Escolha uma senha com pelo menos 6 caracteres.' });
      return;
    }

    store.adminCredentialHash = hashPasscode(passcode);
    await saveStore();

    res.json({ ok: true, token: issueAdminToken(allowedEmail) });
  });

  // Admin Login
  app.post('/api/admin/auth/login', jsonParser, async (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`login:${ip}`, LOGIN_RATE_MAX_ATTEMPTS, LOGIN_RATE_WINDOW_MS)) {
      res.status(429).json({ error: 'Muitas tentativas incorretas. Aguarde 10 minutos.' });
      return;
    }

    const requestEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const allowedEmail = getAllowedAdminEmail();
    if (requestEmail !== allowedEmail) {
      res.status(403).json({ error: 'Acesso restrito exclusivamente ao e-mail do proprietário.' });
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();

    if (!envPasscode && !store.adminCredentialHash) {
      res.status(400).json({ error: 'Configure a senha de administrador primeiro.' });
      return;
    }

    let valid = false;
    if (envPasscode) {
      valid = timingSafeCompareStrings(passcode, envPasscode);
    } else if (store.adminCredentialHash) {
      valid = verifyScryptPasscode(passcode, store.adminCredentialHash);
    }

    if (!valid) {
      res.status(401).json({ error: 'Senha de administrador incorreta.' });
      return;
    }

    res.json({ ok: true, token: issueAdminToken(allowedEmail) });
  });

  // Admin Overview (subscribers, 3 daily campaigns, provider state, logs)
  app.get('/api/admin/overview', requireAdmin, async (_req, res) => {
    const cfg = getConfiguredProvider();
    const clock = getSaoPauloClock();
    res.json({
      automationEnabled: store.automationEnabled,
      provider: cfg,
      serverClockBrasilia: `${clock.dateStr} ${clock.timeStr}`,
      subscribers: store.subscribers,
      campaigns: store.campaigns,
      logs: store.logs,
      notices: store.notices,
      storage: { label: getStorageLabel(), persistent: isPersistentStorageConfigured() },
      queue: summarizeQueue(await loadQueue()),
    });
  });

  // Toggle global daily automation
  app.put('/api/admin/automation', jsonParser, requireAdmin, async (req, res) => {
    if (typeof req.body?.automationEnabled !== 'boolean') {
      res.status(400).json({ error: 'Parâmetro inválido.' });
      return;
    }
    store.automationEnabled = req.body.automationEnabled;
    await saveStore();
    res.json({ ok: true, automationEnabled: store.automationEnabled });
  });

  // Update the 3 daily campaigns (time, enabled, subject, headline, introText, items)
  app.put('/api/admin/campaigns/:slotId', jsonParser, requireAdmin, async (req, res) => {
    const slotId = req.params.slotId as DailySlotId;
    const campaign = store.campaigns.find((c) => c.id === slotId);
    if (!campaign) {
      res.status(404).json({ error: 'Turno de disparo não encontrado.' });
      return;
    }

    const body = req.body || {};
    if (typeof body.enabled === 'boolean') {
      campaign.enabled = body.enabled;
    }
    if (typeof body.time === 'string') {
      const cleanTime = body.time.trim();
      if (!TIME_REGEX.test(cleanTime)) {
        res.status(400).json({ error: 'Horário inválido. Use o formato HH:MM.' });
        return;
      }
      campaign.time = cleanTime;
    }
    if (typeof body.subject === 'string' && body.subject.trim()) {
      campaign.subject = body.subject.trim().slice(0, 180);
    }
    if (typeof body.headline === 'string' && body.headline.trim()) {
      campaign.headline = body.headline.trim().slice(0, 180);
    }
    if (typeof body.introText === 'string' && body.introText.trim()) {
      campaign.introText = body.introText.trim().slice(0, 500);
    }
    if (Array.isArray(body.items) && body.items.length > 0 && body.items.length <= 6) {
      const sanitizedItems: CampaignOfferItem[] = [];
      for (const rawItem of body.items) {
        if (!rawItem || typeof rawItem.title !== 'string' || typeof rawItem.url !== 'string') continue;
        const cleanUrl = sanitizeHttpUrl(rawItem.url, '');
        if (!cleanUrl) {
          res.status(400).json({ error: 'URL de oferta inválida.' });
          return;
        }
        sanitizedItems.push({
          id: typeof rawItem.id === 'string' ? rawItem.id.slice(0, 60) : `item-${Date.now()}`,
          title: rawItem.title.trim().slice(0, 140),
          subtitle: typeof rawItem.subtitle === 'string' ? rawItem.subtitle.trim().slice(0, 260) : '',
          price: typeof rawItem.price === 'string' ? rawItem.price.trim().slice(0, 30) : undefined,
          badge: typeof rawItem.badge === 'string' ? rawItem.badge.trim().slice(0, 30) : undefined,
          url: cleanUrl,
          ctaLabel: typeof rawItem.ctaLabel === 'string' && rawItem.ctaLabel.trim() ? rawItem.ctaLabel.trim().slice(0, 40) : 'Acessar Agora',
        });
      }
      if (sanitizedItems.length > 0) {
        campaign.items = sanitizedItems;
      }
    }

    await saveStore();
    res.json({ ok: true, campaign });
  });

  // Add or batch-import client emails
  app.post('/api/admin/subscribers', jsonParser, requireAdmin, async (req, res) => {
    const entries: Array<{ email: string; name?: string }> = [];

    if (typeof req.body?.bulkText === 'string') {
      // Aceita CSV ("Nome;E-mail;..."), "Nome <email>", "Nome, email" ou só e-mails
      for (const r of parseRecipientsText(req.body.bulkText)) entries.push(r);
    } else if (typeof req.body?.email === 'string') {
      entries.push({
        email: req.body.email.trim().toLowerCase(),
        name: typeof req.body?.name === 'string' ? req.body.name.trim() : 'Cliente Central 3D',
      });
    }

    let addedCount = 0;
    let updatedCount = 0;
    let invalidCount = 0;

    for (const item of entries) {
      if (!EMAIL_REGEX.test(item.email) || item.email.length > 160) {
        invalidCount += 1;
        continue;
      }
      const existing = store.subscribers.find((s) => s.email === item.email);
      if (existing) {
        if (item.name && item.name !== 'Cliente Central 3D') {
          existing.name = item.name.slice(0, 80);
        }
        existing.subscribed = true;
        updatedCount += 1;
      } else {
        store.subscribers.unshift({
          email: item.email,
          name: (item.name || 'Cliente Central 3D').slice(0, 80),
          source: entries.length > 1 ? 'import' : 'manual',
          subscribed: true,
          createdAt: new Date().toISOString(),
        });
        addedCount += 1;
      }
    }

    await saveStore();
    res.json({
      ok: true,
      addedCount,
      updatedCount,
      invalidCount,
      subscribers: store.subscribers,
    });
  });

  // Toggle or remove subscriber
  app.patch('/api/admin/subscribers', jsonParser, requireAdmin, async (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const record = store.subscribers.find((s) => s.email === email);
    if (!record) {
      res.status(404).json({ error: 'Cliente não encontrado.' });
      return;
    }
    if (typeof req.body?.subscribed === 'boolean') {
      record.subscribed = req.body.subscribed;
    }
    await saveStore();
    res.json({ ok: true, subscriber: record });
  });

  app.delete('/api/admin/subscribers/:email', requireAdmin, async (req, res) => {
    const email = decodeURIComponent(req.params.email || '').trim().toLowerCase();
    const before = store.subscribers.length;
    store.subscribers = store.subscribers.filter((s) => s.email !== email);
    if (store.subscribers.length === before) {
      res.status(404).json({ error: 'Cliente não encontrado.' });
      return;
    }
    await saveStore();
    res.json({ ok: true });
  });

  // Send single test email to admin or chosen address
  app.post('/api/admin/send-test', jsonParser, requireAdmin, async (req, res) => {
    const slotId = req.body?.slotId as DailySlotId;
    const targetEmail = typeof req.body?.testEmail === 'string' ? req.body.testEmail.trim().toLowerCase() : '';
    if (!EMAIL_REGEX.test(targetEmail)) {
      res.status(400).json({ error: 'Informe um e-mail válido para o teste.' });
      return;
    }
    const campaign = store.campaigns.find((c) => c.id === slotId) || store.campaigns[0];
    const log = await dispatchCampaign(
      campaign,
      [{ email: targetEmail, name: 'Teste Central 3D' }],
      'test',
      resolveAppBaseUrl(req)
    );
    res.json({ ok: log.status === 'sent', log });
  });

  // Trigger immediate dispatch of one of the 3 daily notifications to all active subscribers
  app.post('/api/admin/send-now', jsonParser, requireAdmin, async (req, res) => {
    const slotId = req.body?.slotId as DailySlotId;
    const campaign = store.campaigns.find((c) => c.id === slotId);
    if (!campaign) {
      res.status(404).json({ error: 'Campanha não encontrada.' });
      return;
    }
    const activeRecipients = store.subscribers
      .filter((s) => s.subscribed)
      .map((s) => ({ email: s.email, name: s.name }));

    const log = await enqueueCampaign(campaign, activeRecipients, 'manual', resolveAppBaseUrl(req));
    const ok = log.status === 'queued';
    if (ok) {
      await refreshStore();
      const fresh = store.campaigns.find((c) => c.id === slotId);
      if (fresh) fresh.lastSentDate = getSaoPauloClock().dateStr;
      await saveStore();
    }
    const queue = ok ? await processQueue(35_000) : summarizeQueue(await loadQueue());
    await refreshStore();
    res.json({ ok, log: store.logs.find((l) => l.id === log.id) || log, campaign, queue });
  });

  // ---------------------------------------------------------------------------
  // Disparo personalizado: escolhe produtos/plataformas/aceleradores e a lista de clientes
  // ---------------------------------------------------------------------------
  const parseRecipientsText = (text: string): Array<{ email: string; name: string }> => {
    const out: Array<{ email: string; name: string }> = [];
    const seen = new Set<string>();
    for (const line of text.split(/\r?\n/).slice(0, MAX_BULK_LINES)) {
      // Uma linha pode ter vários e-mails (separados por vírgula/;) ou "Nome, email" vindo de CSV
      const emails = line.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi) || [];
      for (const rawEmail of emails) {
        const email = rawEmail.toLowerCase();
        if (seen.has(email) || !EMAIL_REGEX.test(email) || email.length > 160) continue;
        seen.add(email);
        let name = '';
        if (emails.length === 1) {
          const angle = /^\s*"?([^"<,;|]+?)"?\s*<[^>]+>/.exec(line);
          name = angle
            ? angle[1]
            : line
                .replace(rawEmail, ' ')
                .split(/[,;|\t]/)
                .map((p) => p.replace(/["']/g, '').trim())
                .find((p) => p && !/^\+?[\d\s().-]{6,}$/.test(p) && !/^(nome|name|email|e-mail)$/i.test(p)) || '';
        }
        out.push({ email, name: name.trim().slice(0, 80) || 'Cliente Central 3D' });
      }
    }
    return out;
  };

  const sanitizeOfferItems = (rawItems: unknown): CampaignOfferItem[] | null => {
    if (!Array.isArray(rawItems) || rawItems.length === 0 || rawItems.length > 12) return null;
    const items: CampaignOfferItem[] = [];
    for (const rawItem of rawItems as Array<Record<string, unknown>>) {
      if (!rawItem || typeof rawItem.title !== 'string' || typeof rawItem.url !== 'string') continue;
      const cleanUrl = sanitizeHttpUrl(rawItem.url, '');
      if (!cleanUrl) return null;
      items.push({
        id: typeof rawItem.id === 'string' ? rawItem.id.slice(0, 60) : `item-${items.length}`,
        title: rawItem.title.trim().slice(0, 140),
        subtitle: typeof rawItem.subtitle === 'string' ? rawItem.subtitle.trim().slice(0, 260) : '',
        price: typeof rawItem.price === 'string' && rawItem.price.trim() ? rawItem.price.trim().slice(0, 30) : undefined,
        badge: typeof rawItem.badge === 'string' && rawItem.badge.trim() ? rawItem.badge.trim().slice(0, 30) : undefined,
        url: cleanUrl,
        ctaLabel:
          typeof rawItem.ctaLabel === 'string' && rawItem.ctaLabel.trim()
            ? rawItem.ctaLabel.trim().slice(0, 40)
            : 'Acessar Agora',
      });
    }
    return items.length > 0 ? items : null;
  };

  // Pré-visualiza quantos destinatários válidos existem num texto colado/CSV
  app.post('/api/admin/broadcast/parse', jsonParser, requireAdmin, async (req, res) => {
    const text = typeof req.body?.recipientsText === 'string' ? req.body.recipientsText : '';
    const parsed = parseRecipientsText(text);
    const unsubscribed = new Set(store.subscribers.filter((s) => !s.subscribed).map((s) => s.email));
    res.json({
      ok: true,
      validCount: parsed.length,
      blockedCount: parsed.filter((r) => unsubscribed.has(r.email)).length,
      sample: parsed.slice(0, 5),
    });
  });

  app.post('/api/admin/broadcast', jsonParser, requireAdmin, async (req, res) => {
    const body = req.body || {};
    const subject = typeof body.subject === 'string' ? body.subject.trim().slice(0, 180) : '';
    const headline = typeof body.headline === 'string' ? body.headline.trim().slice(0, 180) : '';
    const introText = typeof body.introText === 'string' ? body.introText.trim().slice(0, 800) : '';
    const categoryTag =
      typeof body.categoryTag === 'string' && body.categoryTag.trim()
        ? body.categoryTag.trim().slice(0, 60)
        : 'NOVIDADES CENTRAL 3D';
    const items = sanitizeOfferItems(body.items);
    const audience: 'all' | 'list' = body.audience === 'list' ? 'list' : 'all';
    const sendEmail = body.sendEmail !== false;
    const showInApp = body.showInApp !== false;
    const saveToList = body.saveToList === true;

    if (!subject || !headline || !introText) {
      res.status(400).json({ error: 'Preencha assunto, título e texto da mensagem.' });
      return;
    }
    if (!items) {
      res.status(400).json({ error: 'Escolha de 1 a 12 itens (produtos, plataformas ou aceleradores) com link válido.' });
      return;
    }
    if (!sendEmail && !showInApp) {
      res.status(400).json({ error: 'Escolha pelo menos um canal: e-mail ou notificação na plataforma.' });
      return;
    }

    const content: CampaignContent = {
      id: 'custom',
      slotLabel: 'Disparo Personalizado',
      categoryTag,
      subject,
      headline,
      introText,
      items,
    };

    let notice: BroadcastNotice | null = null;
    if (showInApp) {
      notice = {
        id: `notice-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
        createdAt: new Date().toISOString(),
        categoryTag,
        subject,
        headline,
        introText,
        items,
      };
      store.notices = [notice, ...store.notices].slice(0, MAX_NOTICES);
      await saveStore();
    }

    let log: EmailDispatchLog | null = null;
    if (sendEmail) {
      const unsubscribed = new Set(store.subscribers.filter((s) => !s.subscribed).map((s) => s.email));
      let recipients: Array<{ email: string; name: string }>;
      if (audience === 'list') {
        const parsed = parseRecipientsText(typeof body.recipientsText === 'string' ? body.recipientsText : '');
        // Quem cancelou a inscrição nunca recebe de novo, mesmo estando na lista colada
        recipients = parsed.filter((r) => !unsubscribed.has(r.email));
        if (saveToList) {
          for (const r of recipients) {
            const existing = store.subscribers.find((s) => s.email === r.email);
            if (existing) {
              if (r.name !== 'Cliente Central 3D') existing.name = r.name;
            } else {
              store.subscribers.unshift({
                email: r.email,
                name: r.name,
                source: 'import',
                subscribed: true,
                createdAt: new Date().toISOString(),
              });
            }
          }
          await saveStore();
        }
      } else {
        recipients = store.subscribers.filter((s) => s.subscribed).map((s) => ({ email: s.email, name: s.name }));
      }
      // Teste vai direto (não entra na fila nem conta no limite do dia)
      log =
        body.isTest === true && recipients.length <= 3
          ? await dispatchCampaign(content, recipients, 'test', resolveAppBaseUrl(req))
          : await enqueueCampaign(content, recipients, 'manual', resolveAppBaseUrl(req));
    }

    let queue: QueueStatus | null = null;
    if (log && log.status === 'queued') {
      queue = await processQueue(35_000);
      await refreshStore();
      const logId = log.id;
      log = store.logs.find((l) => l.id === logId) || log;
    }

    res.json({
      ok: !log || ['sent', 'partial', 'queued', 'sending'].includes(log.status),
      log,
      queue,
      notice,
      subscribers: store.subscribers,
      logs: store.logs,
      notices: store.notices,
    });
  });

  app.delete('/api/admin/notices/:id', requireAdmin, async (req, res) => {
    const before = store.notices.length;
    store.notices = store.notices.filter((n) => n.id !== req.params.id);
    if (store.notices.length === before) {
      res.status(404).json({ error: 'Aviso não encontrado.' });
      return;
    }
    await saveStore();
    res.json({ ok: true, notices: store.notices });
  });

  // Continua o envio da fila (o painel chama em sequência enquanto mostra o progresso)
  app.post('/api/admin/queue/process', requireAdmin, async (_req, res) => {
    const queue = await processQueue(40_000);
    await refreshStore();
    res.json({ ok: true, queue, logs: store.logs });
  });

  app.get('/api/admin/queue', requireAdmin, async (_req, res) => {
    res.json({ ok: true, queue: summarizeQueue(await loadQueue()) });
  });

  app.delete('/api/admin/queue/:id', requireAdmin, async (req, res) => {
    const lockToken = await acquireLock(QUEUE_LOCK_KEY, 15);
    if (!lockToken) {
      res.status(409).json({ error: 'A fila está enviando agora. Tente de novo em alguns segundos.' });
      return;
    }
    try {
      const queue = await loadQueue();
      const job = queue.jobs.find((j) => j.id === req.params.id);
      if (!job) {
        res.status(404).json({ error: 'Envio não encontrado na fila.' });
        return;
      }
      queue.jobs = queue.jobs.filter((j) => j.id !== job.id);
      await writeJson(QUEUE_KEY, queue);
      job.lastError = `Cancelado: ${job.recipients.length - job.cursor} e-mail(s) não enviados.`;
      await updateQueueLog(job, 'canceled');
      res.json({ ok: true, queue: summarizeQueue(queue) });
    } finally {
      await releaseLock(QUEUE_LOCK_KEY, lockToken);
    }
  });

  // Público: avisos exibidos no sino de notificações da área de membros
  app.get('/api/notices', async (_req, res) => {
    // Cache de 3 min por instância + CDN: evita ler o banco a cada membro conectado
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=120, stale-while-revalidate=300');
    if (noticesCache && Date.now() - noticesCache.at < 3 * 60 * 1000) {
      res.json({ notices: noticesCache.notices });
      return;
    }
    try {
      let notices = await readJson<unknown[]>(NOTICES_KEY);
      if (!notices) {
        // Primeira vez: cria a chave pequena a partir do banco completo
        await refreshStore();
        notices = store.notices.slice(0, 15);
        await writeJson(NOTICES_KEY, notices).catch(() => undefined);
      }
      noticesCache = { at: Date.now(), notices };
      res.json({ notices });
    } catch {
      res.json({ notices: noticesCache?.notices || [] });
    }
  });

  // ---------------------------------------------------------------------------
  // Disparos automáticos (3x ao dia, horário de Brasília)
  // ---------------------------------------------------------------------------
  let schedulerBusy = false;
  const runScheduledCheck = async (maxLateMinutes: number): Promise<string[]> => {
    const dispatched: string[] = [];
    if (schedulerBusy || !store.automationEnabled) return dispatched;
    const cfg = getConfiguredProvider();
    if (cfg.provider === 'none') return dispatched;

    const activeRecipients = store.subscribers
      .filter((s) => s.subscribed)
      .map((s) => ({ email: s.email, name: s.name }));
    if (activeRecipients.length === 0) return dispatched;

    schedulerBusy = true;
    try {
      const clock = getSaoPauloClock();
      for (const campaign of store.campaigns) {
        if (!campaign.enabled) continue;
        if (campaign.lastSentDate === clock.dateStr) continue;

        const targetMinutes = parseMinutes(campaign.time);
        if (clock.minutes >= targetMinutes && clock.minutes <= targetMinutes + maxLateMinutes) {
          campaign.lastSentDate = clock.dateStr;
          await saveStore();
          await enqueueCampaign(campaign, activeRecipients, 'auto', resolveAppBaseUrl());
          dispatched.push(campaign.id);
        }
      }
    } finally {
      schedulerBusy = false;
    }
    return dispatched;
  };

  // Chamado pelo Vercel Cron (ver vercel.json). A Vercel envia "Authorization: Bearer <CRON_SECRET>".
  app.get('/api/cron/dispatch', async (req, res) => {
    const cronSecret = (process.env.CRON_SECRET || '').trim();
    const auth = String(req.headers.authorization || '');
    if (!cronSecret || !timingSafeCompareStrings(auth, `Bearer ${cronSecret}`)) {
      res.status(401).json({ error: 'Não autorizado.' });
      return;
    }
    // O Cron pode atrasar: coloca na fila qualquer turno do dia que ainda não saiu,
    // depois envia o que couber (inclusive o que sobrou do limite diário de ontem)
    const dispatched = await runScheduledCheck(24 * 60);
    const queue = await processQueue(45_000);
    res.json({ ok: true, dispatched, queue });
  });

  if (options.enableIntervalScheduler) {
    const tick = () => {
      // Janela de 180 min após o horário para um servidor que reiniciou tarde não reenviar turnos antigos
      refreshStore()
        .then(() => runScheduledCheck(180))
        .then(() => processQueue(40_000))
        .catch((err) => console.error('Scheduler error:', err));
    };
    const bootTimer = setTimeout(tick, 8_000);
    if (typeof bootTimer.unref === 'function') bootTimer.unref();
    const timer = setInterval(tick, 60_000);
    if (typeof timer.unref === 'function') timer.unref();
  }
}
