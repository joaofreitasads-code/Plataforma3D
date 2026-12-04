import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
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
  status: 'sent' | 'partial' | 'not_configured' | 'no_recipients' | 'error';
  note?: string;
}

interface AdminCredentialHash {
  salt: string;
  hash: string;
  claimedAt: string;
}

interface EmailAutomationStore {
  automationEnabled: boolean;
  subscribers: SubscriberRecord[];
  campaigns: DailyCampaignConfig[];
  logs: EmailDispatchLog[];
  adminCredentialHash: AdminCredentialHash | null;
}

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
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
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(`unsub:${normalized}`).digest('base64url');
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
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(`unsub:${email}`).digest('base64url');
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
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(`admin:${payload}`).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(authHeader: string | undefined): boolean {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice('Bearer '.length).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(`admin:${payload}`).digest('base64url');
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
  campaign: DailyCampaignConfig,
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

export function registerEmailAutomation(app: Express, rootDir: string) {
  const dataDir = path.resolve(rootDir, 'data');
  const storePath = path.resolve(dataDir, 'email-automation.json');
  if (!storePath.startsWith(dataDir + path.sep)) {
    throw new Error('Invalid store path configuration');
  }

  const loadStore = (): EmailAutomationStore => {
    try {
      if (fs.existsSync(storePath)) {
        const raw = JSON.parse(fs.readFileSync(storePath, 'utf8')) as Partial<EmailAutomationStore>;
        return {
          automationEnabled: typeof raw.automationEnabled === 'boolean' ? raw.automationEnabled : true,
          subscribers: Array.isArray(raw.subscribers) ? raw.subscribers : [],
          campaigns:
            Array.isArray(raw.campaigns) && raw.campaigns.length === 3
              ? raw.campaigns
              : cloneDefaultCampaigns(),
          logs: Array.isArray(raw.logs) ? raw.logs.slice(0, 50) : [],
          adminCredentialHash: raw.adminCredentialHash || null,
        };
      }
    } catch {
      // fall back to fresh default store
    }
    return {
      automationEnabled: true,
      subscribers: [],
      campaigns: cloneDefaultCampaigns(),
      logs: [],
      adminCredentialHash: null,
    };
  };

  let store: EmailAutomationStore = loadStore();

  const saveStore = () => {
    try {
      fs.mkdirSync(dataDir, { recursive: true });
      const tmpPath = `${storePath}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
      fs.renameSync(tmpPath, storePath);
    } catch (err) {
      console.error('Failed to persist email automation store:', err);
    }
  };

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

  const dispatchCampaign = async (
    campaign: DailyCampaignConfig,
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
      saveStore();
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
        note: 'Configure RESEND_API_KEY ou SMTP_USER + SMTP_PASS nos Secrets para enviar e-mails reais.',
      };
      store.logs = [log, ...store.logs].slice(0, 50);
      saveStore();
      return log;
    }

    let sentCount = 0;
    let failedCount = 0;
    let lastError = '';

    for (const recipient of recipients) {
      try {
        const html = buildCampaignEmailHtml(campaign, recipient.name, recipient.email, baseAppUrl);
        if (cfg.provider === 'resend') {
          await sendViaResend(cfg.from, recipient.email, campaign.subject, html);
        } else {
          await sendViaSmtp(cfg.from, recipient.email, campaign.subject, html);
        }
        sentCount += 1;
        if (mode !== 'test') {
          const existing = store.subscribers.find((s) => s.email === recipient.email);
          if (existing) {
            existing.lastNotifiedAt = timestamp;
          }
        }
      } catch (err) {
        failedCount += 1;
        lastError = err instanceof Error ? err.message : 'Erro desconhecido';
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
    saveStore();
    return log;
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
  app.post('/api/subscribers/register', jsonParser, (req, res) => {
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
    if (existing) {
      existing.name = safeName;
      if (forceResubscribe) existing.subscribed = true;
    } else {
      store.subscribers.unshift({
        email: rawEmail,
        name: safeName,
        source: 'login',
        subscribed: true,
        createdAt: new Date().toISOString(),
      });
    }
    saveStore();
    res.json({ ok: true, subscribed: existing ? existing.subscribed : true });
  });

  // Public one-click unsubscribe from email footer
  app.get('/api/unsubscribe', (req, res) => {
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
      saveStore();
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
  app.get('/api/admin/auth/status', (req, res) => {
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const envLocked = Boolean(envPasscode);
    const hasClaimedPasscode = Boolean(store.adminCredentialHash);
    const configured = envLocked || hasClaimedPasscode;
    const authenticated = verifyAdminToken(req.headers.authorization);
    res.json({ configured, envLocked, hasClaimedPasscode, authenticated });
  });

  // First-run atomic Admin Passcode Claim (only available for owner email when ADMIN_PASSCODE env is unset and nothing claimed yet)
  app.post('/api/admin/auth/claim', jsonParser, (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`claim:${ip}`, 20, LOGIN_RATE_WINDOW_MS)) {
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
    saveStore();

    res.json({ ok: true, token: issueAdminToken(allowedEmail) });
  });

  // Admin Login
  app.post('/api/admin/auth/login', jsonParser, (req, res) => {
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
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const cfg = getConfiguredProvider();
    const clock = getSaoPauloClock();
    res.json({
      automationEnabled: store.automationEnabled,
      provider: cfg,
      serverClockBrasilia: `${clock.dateStr} ${clock.timeStr}`,
      subscribers: store.subscribers,
      campaigns: store.campaigns,
      logs: store.logs,
    });
  });

  // Toggle global daily automation
  app.put('/api/admin/automation', jsonParser, requireAdmin, (req, res) => {
    if (typeof req.body?.automationEnabled !== 'boolean') {
      res.status(400).json({ error: 'Parâmetro inválido.' });
      return;
    }
    store.automationEnabled = req.body.automationEnabled;
    saveStore();
    res.json({ ok: true, automationEnabled: store.automationEnabled });
  });

  // Update the 3 daily campaigns (time, enabled, subject, headline, introText, items)
  app.put('/api/admin/campaigns/:slotId', jsonParser, requireAdmin, (req, res) => {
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

    saveStore();
    res.json({ ok: true, campaign });
  });

  // Add or batch-import client emails
  app.post('/api/admin/subscribers', jsonParser, requireAdmin, (req, res) => {
    const entries: Array<{ email: string; name?: string }> = [];

    if (typeof req.body?.bulkText === 'string') {
      const lines = req.body.bulkText.split(/[\r\n,;]+/);
      for (const line of lines.slice(0, 1000)) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        // Support "email" or "Nome <email>" or "Nome | email"
        const angleMatch = /^(.+?)\s*<([^>]+)>$/.exec(trimmed);
        if (angleMatch) {
          entries.push({ name: angleMatch[1].trim(), email: angleMatch[2].trim().toLowerCase() });
        } else {
          const emailMatch = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.exec(trimmed);
          if (emailMatch) {
            const candidateEmail = emailMatch[0].toLowerCase();
            const leftoverName = trimmed.replace(emailMatch[0], '').replace(/[|:\-]/g, ' ').trim();
            entries.push({ email: candidateEmail, name: leftoverName || 'Cliente Central 3D' });
          }
        }
      }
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

    saveStore();
    res.json({
      ok: true,
      addedCount,
      updatedCount,
      invalidCount,
      subscribers: store.subscribers,
    });
  });

  // Toggle or remove subscriber
  app.patch('/api/admin/subscribers', jsonParser, requireAdmin, (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const record = store.subscribers.find((s) => s.email === email);
    if (!record) {
      res.status(404).json({ error: 'Cliente não encontrado.' });
      return;
    }
    if (typeof req.body?.subscribed === 'boolean') {
      record.subscribed = req.body.subscribed;
    }
    saveStore();
    res.json({ ok: true, subscriber: record });
  });

  app.delete('/api/admin/subscribers/:email', requireAdmin, (req, res) => {
    const email = decodeURIComponent(req.params.email || '').trim().toLowerCase();
    const before = store.subscribers.length;
    store.subscribers = store.subscribers.filter((s) => s.email !== email);
    if (store.subscribers.length === before) {
      res.status(404).json({ error: 'Cliente não encontrado.' });
      return;
    }
    saveStore();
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

    const log = await dispatchCampaign(campaign, activeRecipients, 'manual', resolveAppBaseUrl(req));
    if (log.status === 'sent' || log.status === 'partial') {
      campaign.lastSentDate = getSaoPauloClock().dateStr;
      saveStore();
    }
    res.json({ ok: log.status === 'sent' || log.status === 'partial', log, campaign });
  });

  // Automatic 3x/day scheduler (runs every 60s, checks America/Sao_Paulo clock)
  let schedulerBusy = false;
  const runScheduledCheck = async () => {
    if (schedulerBusy || !store.automationEnabled) return;
    const cfg = getConfiguredProvider();
    if (cfg.provider === 'none') return;

    const activeRecipients = store.subscribers
      .filter((s) => s.subscribed)
      .map((s) => ({ email: s.email, name: s.name }));
    if (activeRecipients.length === 0) return;

    schedulerBusy = true;
    try {
      const clock = getSaoPauloClock();
      for (const campaign of store.campaigns) {
        if (!campaign.enabled) continue;
        if (campaign.lastSentDate === clock.dateStr) continue;

        const targetMinutes = parseMinutes(campaign.time);
        // Dispatch inside a 180-minute window after scheduled time so late server boots don't replay past slots out of order
        if (clock.minutes >= targetMinutes && clock.minutes <= targetMinutes + 180) {
          campaign.lastSentDate = clock.dateStr;
          saveStore();
          await dispatchCampaign(campaign, activeRecipients, 'auto', resolveAppBaseUrl());
        }
      }
    } finally {
      schedulerBusy = false;
    }
  };

  const bootTimer = setTimeout(() => {
    void runScheduledCheck();
  }, 8_000);
  if (typeof bootTimer.unref === 'function') {
    bootTimer.unref();
  }

  const timer = setInterval(() => {
    void runScheduledCheck();
  }, 60_000);
  if (typeof timer.unref === 'function') {
    timer.unref();
  }
}
