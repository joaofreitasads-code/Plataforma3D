import {
  GoogleGenAI,
  ThinkingLevel,
  Type,
  type Content,
  type FunctionDeclaration,
  type GenerateContentConfig,
  type GenerateContentParameters,
  type Part,
} from '@google/genai';
import type { Express, Request } from 'express';
import express from 'express';
import { ALL_MODELS, SECTIONS, type ModelItem } from '../data/modelsData.ts';
import {
  DEFAULT_DAILY_CAMPAIGNS,
  type CampaignOfferItem,
  type DailyCampaignConfig,
  type DailySlotId,
} from '../data/dailyNotifications.ts';
import { readJson } from './storage.ts';
import { verifyAdminToken } from './emailService.ts';

/**
 * Assistente de IA da Central 3D (Google Gemini).
 *
 * Variáveis de ambiente:
 *   GEMINI_API_KEY  (obrigatória) – chave do Google AI Studio
 *   GEMINI_MODEL    (opcional)    – padrão "gemini-flash-lite-latest" (rápido e com cota grátis maior)
 */

const MAX_HISTORY_MESSAGES = 16;
const MAX_MESSAGE_CHARS = 1500;
const MAX_TOOL_ROUNDS = 4;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 30;

type OfferKind = 'produtos' | 'plataformas' | 'aceleradores';
const SLOT_BY_KIND: Record<OfferKind, DailySlotId> = {
  produtos: 'morning',
  plataformas: 'afternoon',
  aceleradores: 'night',
};

function getApiKey(): string {
  return (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
}

function getModelName(): string {
  return (process.env.GEMINI_MODEL || '').trim() || 'gemini-flash-lite-latest';
}

// A função da Vercel tem até 60s: cada chamada ao Google tem limite de 20s e não repete sozinha
const CALL_TIMEOUT_MS = 20_000;
const CHAT_DEADLINE_MS = 42_000;

let cachedClient: GoogleGenAI | null = null;
function getClient(): GoogleGenAI {
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey: getApiKey(),
      httpOptions: { timeout: CALL_TIMEOUT_MS, retryOptions: { attempts: 1 } },
    });
  }
  return cachedClient;
}

// Pensamento mínimo deixa a resposta muito mais rápida. Se o modelo escolhido não aceitar
// esse ajuste, a chamada é refeita sem ele (e não tenta de novo nas próximas).
let thinkingConfigSupported = true;
async function generate(params: GenerateContentParameters) {
  const ai = getClient();
  if (thinkingConfigSupported) {
    try {
      return await ai.models.generateContent({
        ...params,
        config: { ...(params.config as GenerateContentConfig), thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL } },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!/thinking/i.test(msg)) throw err;
      thinkingConfigSupported = false;
    }
  }
  return ai.models.generateContent(params);
}

const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function allowRequest(key: string): boolean {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || entry.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_MAX_REQUESTS) return false;
  entry.count += 1;
  return true;
}

function clientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) return fwd.split(',')[0].trim();
  return req.ip || 'unknown';
}

// ---------------------------------------------------------------------------
// Busca no catálogo
// ---------------------------------------------------------------------------
function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

const STOPWORDS = new Set([
  'de', 'da', 'do', 'das', 'dos', 'e', 'o', 'a', 'os', 'as', 'um', 'uma', 'para', 'pra', 'com', 'em', 'no', 'na',
  'modelo', 'modelos', 'stl', 'arquivo', 'arquivos', '3d', 'quero', 'tem', 'algum', 'alguma',
]);

const sectionTitleById = new Map(SECTIONS.map((s) => [s.id, s.title]));

interface IndexedModel {
  model: ModelItem;
  title: string;
  meta: string;
}

const CATALOG_INDEX: IndexedModel[] = ALL_MODELS.map((model) => ({
  model,
  title: normalize(model.title),
  meta: normalize(
    [model.category, sectionTitleById.get(model.sectionId) || '', model.badge || '', model.description || ''].join(' ')
  ),
}));

function searchCatalog(query: string, limit: number): ModelItem[] {
  const tokens = normalize(query)
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
  if (tokens.length === 0) return [];

  const scored: Array<{ model: ModelItem; score: number }> = [];
  for (const entry of CATALOG_INDEX) {
    let score = 0;
    let matched = 0;
    for (const token of tokens) {
      const stem = token.length > 4 ? token.replace(/(s|es)$/, '') : token;
      if (entry.title.includes(stem)) {
        score += 3;
        matched += 1;
      } else if (entry.meta.includes(stem)) {
        score += 1;
        matched += 1;
      }
    }
    if (matched === 0) continue;
    if (matched === tokens.length) score += 2;
    if (entry.model.isHot) score += 0.5;
    scored.push({ model: entry.model, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.model);
}

function summarizeModel(m: ModelItem) {
  return {
    id: m.id,
    titulo: m.title,
    categoria: m.category,
    tamanhoArquivo: m.fileSize,
    filamentoGramas: m.filamentGrams ?? m.weightGrams,
    tempoImpressaoHoras: m.printTimeHours,
    precoSugeridoVenda: m.suggestedPrice,
    preenchimento: m.infill,
    suportes: m.supports,
    multicor: m.amsSupport,
    usoComercial: m.commercialPermitted,
  };
}

let offersCache: { at: number; campaigns: DailyCampaignConfig[] } | null = null;

async function loadOffers(): Promise<Record<OfferKind, CampaignOfferItem[]>> {
  let campaigns: DailyCampaignConfig[] = DEFAULT_DAILY_CAMPAIGNS;
  if (offersCache && Date.now() - offersCache.at < 10 * 60 * 1000) {
    campaigns = offersCache.campaigns;
  } else try {
    const stored = await readJson<{ campaigns?: DailyCampaignConfig[] }>('email-automation');
    if (stored?.campaigns && stored.campaigns.length === 3) campaigns = stored.campaigns;
    offersCache = { at: Date.now(), campaigns };
  } catch {
    // usa as ofertas padrão
  }
  const pick = (kind: OfferKind) => campaigns.find((c) => c.id === SLOT_BY_KIND[kind])?.items || [];
  return { produtos: pick('produtos'), plataformas: pick('plataformas'), aceleradores: pick('aceleradores') };
}

// ---------------------------------------------------------------------------
// Ferramentas que a IA pode chamar
// ---------------------------------------------------------------------------
const TOOLS: FunctionDeclaration[] = [
  {
    name: 'buscar_modelos',
    description:
      'Busca modelos 3D (STL/3MF) no acervo da Central 3D por nome, personagem, tema ou categoria. Use sempre que o membro pedir um modelo, ideia de produto ou nicho.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        consulta: { type: Type.STRING, description: 'Palavras-chave, ex: "pikachu", "caneca flamengo", "dragon ball goku".' },
        limite: { type: Type.INTEGER, description: 'Quantidade máxima de resultados (1 a 8). Padrão 6.' },
      },
      required: ['consulta'],
    },
  },
  {
    name: 'listar_secoes',
    description: 'Lista as seções/categorias do acervo com a quantidade de modelos de cada uma.',
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: 'listar_ofertas',
    description:
      'Lista os produtos à venda, as plataformas exclusivas e os aceleradores de resultado da Central 3D, com preço e link. Use quando o membro quiser vender mais, precificar, criar anúncios, ganhar tempo, ou perguntar o que existe além do acervo.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        tipo: {
          type: Type.STRING,
          enum: ['produtos', 'plataformas', 'aceleradores', 'todos'],
          description: 'Qual grupo de ofertas listar.',
        },
      },
      required: ['tipo'],
    },
  },
];

const SYSTEM_PROMPT = `Você é o "Assistente 3D", a inteligência artificial da Central 3D, uma área de membros VIP com milhares de arquivos STL/3MF prontos para impressão 3D.

Seu papel:
- Ajudar o membro a encontrar modelos no acervo (use a ferramenta buscar_modelos; nunca invente modelos, nomes de arquivos ou links).
- Tirar dúvidas de impressão 3D: fatiamento (Bambu Studio, OrcaSlicer, Cura, PrusaSlicer), filamentos (PLA, PETG, TPU, ABS, Silk), suportes, preenchimento, temperatura, mesa, empenamento, stringing, impressoras FDM e resina.
- Ajudar a vender: precificação (filamento + energia + tempo + margem), nichos que mais vendem, ideias de kits, datas comemorativas e anúncios.
- Quando fizer sentido para o objetivo do membro, apresente as ofertas da Central 3D (produtos, plataformas exclusivas e aceleradores de resultado) usando listar_ofertas. Seja honesto: só recomende o que realmente ajuda no que ele pediu, no máximo 2 ofertas por resposta, e diga que são itens à parte do plano.

Como responder:
- Português do Brasil, tom amigável e direto, respostas curtas (até ~8 linhas, listas quando ajudar).
- Use **negrito** para destacar e listas com "-". Não use tabelas nem títulos com #.
- Quando mostrar modelos encontrados, cite só os nomes; o sistema exibe automaticamente os cards com foto e botão de download logo abaixo da sua resposta.
- Se a busca não encontrar nada, diga isso e sugira termos parecidos ou a seção mais próxima.
- Não prometa resultados financeiros garantidos.`;

interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

async function runChat(history: ChatTurn[], memberName: string) {
  const startedAt = Date.now();
  const contents: Content[] = history.map((turn) => ({
    role: turn.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: turn.text }],
  }));

  const foundModels = new Map<string, ModelItem>();
  const foundOffers = new Map<string, CampaignOfferItem & { kind: OfferKind }>();

  const systemInstruction = memberName
    ? `${SYSTEM_PROMPT}\n\nO membro se chama ${memberName}. Use o primeiro nome de vez em quando.`
    : SYSTEM_PROMPT;

  for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
    // Perto do limite de tempo: pede a resposta final sem novas buscas
    const allowTools = round < MAX_TOOL_ROUNDS && Date.now() - startedAt < CHAT_DEADLINE_MS - CALL_TIMEOUT_MS;
    const response = await generate({
      model: getModelName(),
      contents,
      config: {
        systemInstruction,
        temperature: 0.6,
        maxOutputTokens: 1024,
        tools: allowTools ? [{ functionDeclarations: TOOLS }] : undefined,
      },
    });

    const calls = response.functionCalls || [];
    if (calls.length === 0) {
      return {
        reply: (response.text || '').trim() || 'Não consegui gerar uma resposta agora. Pode reformular a pergunta?',
        models: Array.from(foundModels.values()).slice(0, 6),
        offers: Array.from(foundOffers.values()).slice(0, 3),
      };
    }

    const modelContent = response.candidates?.[0]?.content;
    if (modelContent) contents.push(modelContent);

    const responseParts: Part[] = [];
    for (const call of calls) {
      const args = (call.args || {}) as Record<string, unknown>;
      let result: unknown;
      if (call.name === 'buscar_modelos') {
        const limit = Math.min(8, Math.max(1, Number(args.limite) || 6));
        const models = searchCatalog(String(args.consulta || ''), limit);
        models.forEach((m) => foundModels.set(m.id, m));
        result = { total: models.length, modelos: models.map(summarizeModel) };
      } else if (call.name === 'listar_secoes') {
        result = SECTIONS.map((s) => ({ secao: s.title, modelos: s.count }));
      } else if (call.name === 'listar_ofertas') {
        const offers = await loadOffers();
        const kinds: OfferKind[] =
          args.tipo === 'produtos' || args.tipo === 'plataformas' || args.tipo === 'aceleradores'
            ? [args.tipo]
            : ['produtos', 'plataformas', 'aceleradores'];
        result = kinds.map((kind) => ({
          tipo: kind,
          itens: offers[kind].map((o) => ({ id: o.id, titulo: o.title, descricao: o.subtitle, preco: o.price })),
        }));
        // Guarda para exibir os botões das ofertas que a IA citar na resposta
        kinds.forEach((kind) => offers[kind].forEach((o) => foundOffers.set(o.id, { ...o, kind })));
      } else {
        result = { erro: 'Ferramenta desconhecida.' };
      }
      responseParts.push({ functionResponse: { id: call.id, name: call.name, response: { result } } });
    }
    contents.push({ role: 'user', parts: responseParts });
  }

  return { reply: 'Não consegui concluir a resposta. Tente perguntar de outro jeito.', models: [], offers: [] };
}

/** Mantém só as ofertas cujo título a IA realmente citou na resposta. */
function filterMentionedOffers<T extends { title: string }>(reply: string, offers: T[]): T[] {
  const normReply = normalize(reply);
  return offers.filter((o) => {
    const words = normalize(o.title)
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 3);
    if (words.length === 0) return false;
    const hits = words.filter((w) => normReply.includes(w)).length;
    return hits / words.length >= 0.6;
  });
}

export function registerAiAssistant(app: Express) {
  const jsonParser = express.json({ limit: '64kb' });

  app.get('/api/ai/status', (_req, res) => {
    res.json({ enabled: Boolean(getApiKey()), model: getModelName() });
  });

  app.post('/api/ai/chat', jsonParser, async (req, res) => {
    if (!getApiKey()) {
      res.status(503).json({ error: 'A IA ainda não foi ativada (falta GEMINI_API_KEY na Vercel).' });
      return;
    }
    if (!allowRequest(`chat:${clientIp(req)}`)) {
      res.status(429).json({ error: 'Muitas perguntas em pouco tempo. Aguarde alguns minutos.' });
      return;
    }

    const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const history: ChatTurn[] = rawMessages
      .filter(
        (m: unknown): m is ChatTurn =>
          !!m &&
          typeof (m as ChatTurn).text === 'string' &&
          ((m as ChatTurn).role === 'user' || (m as ChatTurn).role === 'assistant')
      )
      .slice(-MAX_HISTORY_MESSAGES)
      .map((m: ChatTurn) => ({ role: m.role, text: m.text.slice(0, MAX_MESSAGE_CHARS) }));

    // A conversa precisa começar com o usuário e terminar com uma pergunta dele
    while (history.length > 0 && history[0].role !== 'user') history.shift();
    if (history.length === 0 || history[history.length - 1].role !== 'user') {
      res.status(400).json({ error: 'Envie uma pergunta.' });
      return;
    }

    const memberName =
      typeof req.body?.memberName === 'string' ? req.body.memberName.trim().split(/\s+/)[0].slice(0, 40) : '';

    try {
      const result = await runChat(history, memberName);
      res.json({
        reply: result.reply,
        models: result.models,
        offers: filterMentionedOffers(result.reply, result.offers),
      });
    } catch (err) {
      console.error('AI chat error:', err);
      res.status(502).json({ error: 'A IA está indisponível no momento. Tente novamente em instantes.' });
    }
  });

  // Gera assunto, título e texto de um disparo a partir dos itens escolhidos (somente admin)
  app.post('/api/admin/ai/compose', jsonParser, async (req, res) => {
    if (!verifyAdminToken(req.headers.authorization)) {
      res.status(401).json({ error: 'Sessão administrativa expirada ou inválida.' });
      return;
    }
    if (!getApiKey()) {
      res.status(503).json({ error: 'Configure GEMINI_API_KEY na Vercel para usar a IA.' });
      return;
    }

    const items = Array.isArray(req.body?.items) ? req.body.items.slice(0, 12) : [];
    if (items.length === 0) {
      res.status(400).json({ error: 'Escolha pelo menos um item para a IA escrever a mensagem.' });
      return;
    }
    const itemsText = items
      .map(
        (i: Record<string, unknown>) =>
          `- ${String(i.title || '').slice(0, 140)}${i.price ? ` (${String(i.price).slice(0, 30)})` : ''}: ${String(
            i.subtitle || ''
          ).slice(0, 260)}`
      )
      .join('\n');
    const extra = typeof req.body?.instructions === 'string' ? req.body.instructions.slice(0, 500) : '';

    try {
      const response = await generate({
        model: getModelName(),
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Escreva uma notificação (e-mail + aviso na plataforma) para os clientes da Central 3D, uma área de membros de arquivos STL para impressão 3D, apresentando estes itens:\n${itemsText}\n\n${
                  extra ? `Orientação do dono: ${extra}\n\n` : ''
                }Regras: português do Brasil, tom animado mas honesto, sem promessas de ganho garantido, sem inventar preços ou prazos que não estejam acima. Assunto com até 70 caracteres e no máximo 1 emoji. Título com até 90 caracteres. Texto de introdução com 2 a 4 frases (até 400 caracteres). Etiqueta de categoria curta em MAIÚSCULAS (ex: "NOVIDADES VIP").`,
              },
            ],
          },
        ],
        config: {
          temperature: 0.8,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              subject: { type: Type.STRING },
              headline: { type: Type.STRING },
              introText: { type: Type.STRING },
              categoryTag: { type: Type.STRING },
            },
            required: ['subject', 'headline', 'introText', 'categoryTag'],
          },
        },
      });
      const parsed = JSON.parse(response.text || '{}') as Record<string, string>;
      res.json({
        subject: String(parsed.subject || '').slice(0, 180),
        headline: String(parsed.headline || '').slice(0, 180),
        introText: String(parsed.introText || '').slice(0, 800),
        categoryTag: String(parsed.categoryTag || '').slice(0, 60),
      });
    } catch (err) {
      console.error('AI compose error:', err);
      res.status(502).json({ error: 'A IA não conseguiu escrever agora. Tente novamente.' });
    }
  });
}
