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
  'getWebhookInfo',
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
const NO_CHAT_METHODS = new Set(['getMe', 'getUpdates', 'getWebhookInfo']);

function safeEqual(a: string, b: string): boolean {
  const da = crypto.createHash('sha256').update(a).digest();
  const db = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(da, db);
}


const PUBLIC_URL = 'https://plataforma3-d.vercel.app';
const WEBHOOK_PATH = '/api/telegram/webhook';

/** Segredo do webhook derivado da chave da ponte: não precisa de outra variável na Vercel. */
function webhookSecret(bridgeKey: string): string {
  return crypto.createHmac('sha256', bridgeKey).update('telegram-webhook').digest('hex');
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

async function callTelegram(token: string, method: string, body: Record<string, unknown>) {
  const tg = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20_000),
  });
  return tg.json().catch(() => ({ ok: false }));
}

/** Produtos que vendemos: aparecem nas boas-vindas, cada um com o link de acesso. */
export const PRODUCTS = [
  { emoji: '🔳', name: 'Prime QR', desc: 'placas de QR Code 3D para vender aos comércios', price: 'R$ 37', url: 'https://appdigitalhub.com.br/c/6D43966B' },
  { emoji: '💰', name: 'Gestão Financeira 3D', desc: 'seu lucro real, preço certo e estoque de filamento', price: 'R$ 47', url: 'https://appdigitalhub.com.br/c/BED2B572' },
  { emoji: '🚀', name: '4 Plataformas Exclusivas', desc: 'ModelaAI, PrintMaster, Vitrine 3D PRO e Gestão Financeira', price: 'R$ 57', url: 'https://appdigitalhub.com.br/c/B0D884D2' },
];
const STORE_URL = `${PUBLIC_URL}/?aba=loja`;

/** Mensagem de boas-vindas com o nome (clicável) de quem entrou e o acesso aos produtos. */
export function welcomeMessage(userId: number, firstName: string): string {
  const name = escapeHtml((firstName || 'maker').trim().slice(0, 64)) || 'maker';
  return [
    `👋 Olá, <a href="tg://user?id=${userId}">${name}</a>! Seja muito bem-vindo(a) ao <b>Central 3D Prime</b> 💚`,
    '',
    'Aqui você recebe em primeira mão modelos novos, lançamentos e ofertas exclusivas para membros 🆕🚀',
    '',
    `🛍️ <b>${name}, estes são os produtos que preparamos para você:</b>`,
    '',
    ...PRODUCTS.flatMap((p) => [
      `${p.emoji} <b>${p.name}</b> (${p.price}): ${p.desc}`,
      `👉 <a href="${p.url}">Clique aqui e acesse agora</a>`,
      '',
    ]),
    `🏪 <a href="${STORE_URL}"><b>Ver todos os produtos na nossa loja</b></a>`,
    '',
    '🔔 Ative as notificações do grupo e confira as mensagens fixadas no topo.',
  ].join('\n');
}

export function welcomeKeyboard() {
  return {
    inline_keyboard: [
      ...PRODUCTS.map((p) => [{ text: `${p.emoji} ${p.name} • ${p.price}`, url: p.url }]),
      [{ text: '🏪 Ver todos os produtos', url: STORE_URL }],
    ],
  };
}

export function registerTelegramBridge(app: express.Express) {
  const jsonParser = express.json({ limit: '1mb' });

  // Avisos que o Telegram manda para cá (ex.: alguém entrou no grupo).
  app.post(WEBHOOK_PATH, jsonParser, async (req, res) => {
    const token = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
    const bridgeKey = (process.env.TELEGRAM_BRIDGE_KEY || '').trim();
    const sent = String(req.get('x-telegram-bot-api-secret-token') || '');
    if (!token || !bridgeKey || !sent || !safeEqual(sent, webhookSecret(bridgeKey))) {
      res.status(401).end();
      return;
    }
    try {
      const update = req.body || {};
      const cm = update.chat_member;
      const joined =
        cm &&
        ['left', 'kicked'].includes(cm.old_chat_member?.status) &&
        ['member', 'restricted'].includes(cm.new_chat_member?.status) &&
        cm.new_chat_member?.user &&
        !cm.new_chat_member.user.is_bot &&
        ['group', 'supergroup'].includes(cm.chat?.type);
      if (joined) {
        const user = cm.new_chat_member.user;
        await callTelegram(token, 'sendMessage', {
          chat_id: cm.chat.id,
          text: welcomeMessage(user.id, user.first_name),
          parse_mode: 'HTML',
          disable_web_page_preview: true,
          reply_markup: welcomeKeyboard(),
        });
      }
    } catch {
      // Nunca devolve erro ao Telegram: ele tentaria reenviar o mesmo aviso.
    }
    res.status(200).json({ ok: true });
  });

  // Liga o webhook acima (chamado uma vez, pela ponte, com a chave X-Bridge-Key).
  app.post('/api/telegram/setup-webhook', jsonParser, async (req, res) => {
    const token = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
    const bridgeKey = (process.env.TELEGRAM_BRIDGE_KEY || '').trim();
    const sent = String(req.get('x-bridge-key') || '').trim();
    if (!token || !bridgeKey || !sent || !safeEqual(sent, bridgeKey)) {
      res.status(401).json({ ok: false, error: 'Chave inválida.' });
      return;
    }
    const data = await callTelegram(token, 'setWebhook', {
      url: `${PUBLIC_URL}${WEBHOOK_PATH}`,
      secret_token: webhookSecret(bridgeKey),
      allowed_updates: ['chat_member'],
      drop_pending_updates: true,
    });
    res.json(data);
  });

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
