import crypto from 'crypto';
import express from 'express';

/**
 * Ponte para o robô do Telegram da Central 3D Prime.
 *
 * O token do robô fica só na Vercel (TELEGRAM_BOT_TOKEN). Quem chama esta rota
 * precisa mandar o cabeçalho "X-Bridge-Key" com o valor de TELEGRAM_BRIDGE_KEY.
 * TELEGRAM_CHAT_ID (opcional) é o grupo/canal usado quando a chamada não informa chat_id.
 *
 *   POST /api/telegram/sendMessage  { "text": "...", "parse_mode": "HTML" }
 *   POST /api/telegram/sendVideo    { "video": "https://...mp4", "caption": "..." }
 *   POST /api/telegram/getUpdates   {}   -> mostra os chats onde o robô está (para achar o chat_id)
 */

const ALLOWED_METHODS = new Set([
  'getMe',
  'getUpdates',
  'getChat',
  'sendMessage',
  'sendPhoto',
  'sendVideo',
  'sendDocument',
  'sendMediaGroup',
  'pinChatMessage',
  'unpinChatMessage',
  'editMessageText',
  'editMessageCaption',
  'deleteMessage',
]);

// Métodos que não pertencem a um chat específico
const NO_CHAT_METHODS = new Set(['getMe', 'getUpdates']);

function safeEqual(a: string, b: string): boolean {
  const da = crypto.createHash('sha256').update(a).digest();
  const db = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(da, db);
}

export function registerTelegramBridge(app: express.Express) {
  const jsonParser = express.json({ limit: '1mb' });

  app.post('/api/telegram/:method', jsonParser, async (req, res) => {
    const token = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
    const bridgeKey = (process.env.TELEGRAM_BRIDGE_KEY || '').trim();
    if (!token || !bridgeKey) {
      res.status(503).json({ ok: false, error: 'Ponte do Telegram não configurada na Vercel.' });
      return;
    }

    const sent = String(req.get('x-bridge-key') || '').trim();
    if (!sent || !safeEqual(sent, bridgeKey)) {
      res.status(401).json({ ok: false, error: 'Chave inválida.' });
      return;
    }

    const method = String(req.params.method || '');
    if (!ALLOWED_METHODS.has(method)) {
      res.status(400).json({ ok: false, error: 'Método não permitido.' });
      return;
    }

    const body: Record<string, unknown> =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? { ...req.body } : {};
    if (!NO_CHAT_METHODS.has(method) && body.chat_id === undefined) {
      const defaultChat = (process.env.TELEGRAM_CHAT_ID || '').trim();
      if (!defaultChat) {
        res.status(400).json({ ok: false, error: 'Informe chat_id ou configure TELEGRAM_CHAT_ID.' });
        return;
      }
      body.chat_id = defaultChat;
    }

    try {
      const tg = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(50_000),
      });
      const data = await tg.json().catch(() => ({ ok: false, description: 'Resposta inválida do Telegram.' }));
      res.status(tg.ok ? 200 : 502).json(data);
    } catch {
      res.status(502).json({ ok: false, error: 'Falha ao falar com o Telegram.' });
    }
  });
}
