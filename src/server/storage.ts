import fs from 'fs';
import path from 'path';

/**
 * Armazenamento simples de JSON por chave.
 *
 * - Na Vercel (funções serverless) o disco não é persistente, então usamos o
 *   Upstash Redis via REST (integração gratuita do Marketplace da Vercel).
 *   A integração cria KV_REST_API_URL / KV_REST_API_TOKEN (ou
 *   UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN).
 * - Rodando localmente (npm run dev) sem essas variáveis, salva em ./data/*.json.
 */

function getRedisConfig(): { url: string; token: string } | null {
  const url = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '').trim();
  const token = (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();
  if (url && token) return { url: url.replace(/\/+$/, ''), token };
  return null;
}

export function isPersistentStorageConfigured(): boolean {
  return Boolean(getRedisConfig()) || !process.env.VERCEL;
}

export function getStorageLabel(): string {
  if (getRedisConfig()) return 'Upstash Redis';
  if (process.env.VERCEL) return 'Não configurado (dados não ficam salvos na Vercel)';
  return 'Arquivo local (./data)';
}

async function redisCommand(cfg: { url: string; token: string }, command: unknown[]): Promise<unknown> {
  const res = await fetch(cfg.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(command),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Redis HTTP ${res.status}: ${body.slice(0, 160)}`);
  }
  const data = (await res.json()) as { result?: unknown; error?: string };
  if (data.error) throw new Error(`Redis: ${data.error}`);
  return data.result;
}

function localFilePath(key: string): string {
  const dataDir = path.resolve(process.cwd(), 'data');
  const safeKey = key.replace(/[^a-z0-9_-]/gi, '_');
  return path.join(dataDir, `${safeKey}.json`);
}

// Fallback em memória quando estiver na Vercel sem Redis (perde dados entre execuções)
const memoryStore = new Map<string, string>();

export async function readJson<T>(key: string): Promise<T | null> {
  const cfg = getRedisConfig();
  if (cfg) {
    const raw = await redisCommand(cfg, ['GET', key]);
    if (typeof raw !== 'string' || !raw) return null;
    return JSON.parse(raw) as T;
  }
  if (process.env.VERCEL) {
    const raw = memoryStore.get(key);
    return raw ? (JSON.parse(raw) as T) : null;
  }
  const file = localFilePath(key);
  if (!fs.existsSync(file)) return null;
  return JSON.parse(await fs.promises.readFile(file, 'utf8')) as T;
}

export async function writeJson(key: string, value: unknown): Promise<void> {
  const serialized = JSON.stringify(value);
  const cfg = getRedisConfig();
  if (cfg) {
    await redisCommand(cfg, ['SET', key, serialized]);
    return;
  }
  if (process.env.VERCEL) {
    memoryStore.set(key, serialized);
    return;
  }
  const file = localFilePath(key);
  await fs.promises.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  await fs.promises.writeFile(tmp, JSON.stringify(value, null, 2), 'utf8');
  await fs.promises.rename(tmp, file);
}
