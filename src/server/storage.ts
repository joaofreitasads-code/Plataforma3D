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

// ---------------------------------------------------------------------------
// Trava simples para que só uma execução processe a fila de envio por vez
// ---------------------------------------------------------------------------
const memoryLocks = new Map<string, number>();

export async function acquireLock(key: string, ttlSeconds: number): Promise<string | null> {
  const token = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const cfg = getRedisConfig();
  if (cfg) {
    const result = await redisCommand(cfg, ['SET', key, token, 'NX', 'EX', ttlSeconds]);
    return result === 'OK' ? token : null;
  }
  const now = Date.now();
  const expires = memoryLocks.get(key);
  if (expires && expires > now) return null;
  memoryLocks.set(key, now + ttlSeconds * 1000);
  return token;
}

export async function releaseLock(key: string, token: string): Promise<void> {
  const cfg = getRedisConfig();
  if (cfg) {
    // Só apaga se a trava ainda for desta execução
    await redisCommand(cfg, [
      'EVAL',
      "if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) else return 0 end",
      1,
      key,
      token,
    ]).catch(() => undefined);
    return;
  }
  memoryLocks.delete(key);
}

// ---------------------------------------------------------------------------
// Lista "caixa de entrada" atômica: novos disparos entram aqui sem disputar a fila
// ---------------------------------------------------------------------------
export async function pushToList(key: string, value: unknown): Promise<void> {
  const cfg = getRedisConfig();
  if (cfg) {
    await redisCommand(cfg, ['RPUSH', key, JSON.stringify(value)]);
    return;
  }
  const current = (await readJson<unknown[]>(key)) || [];
  current.push(value);
  await writeJson(key, current);
}

export async function popAllFromList<T>(key: string): Promise<T[]> {
  const cfg = getRedisConfig();
  if (cfg) {
    const out: T[] = [];
    for (;;) {
      const batch = await redisCommand(cfg, ['LPOP', key, 50]);
      if (!Array.isArray(batch) || batch.length === 0) break;
      for (const item of batch) out.push(JSON.parse(String(item)) as T);
      if (batch.length < 50) break;
    }
    return out;
  }
  const current = (await readJson<T[]>(key)) || [];
  if (current.length > 0) await writeJson(key, []);
  return current;
}

// ---------------------------------------------------------------------------
// Hash (campo -> JSON): usado pelas inscrições de notificação no celular
// ---------------------------------------------------------------------------
export async function hashSet(key: string, field: string, value: unknown): Promise<void> {
  const cfg = getRedisConfig();
  if (cfg) {
    await redisCommand(cfg, ['HSET', key, field, JSON.stringify(value)]);
    return;
  }
  const current = (await readJson<Record<string, unknown>>(key)) || {};
  current[field] = value;
  await writeJson(key, current);
}

export async function hashDelete(key: string, fields: string[]): Promise<void> {
  if (fields.length === 0) return;
  const cfg = getRedisConfig();
  if (cfg) {
    await redisCommand(cfg, ['HDEL', key, ...fields]);
    return;
  }
  const current = (await readJson<Record<string, unknown>>(key)) || {};
  for (const f of fields) delete current[f];
  await writeJson(key, current);
}

export async function hashGetAll<T>(key: string): Promise<Record<string, T>> {
  const cfg = getRedisConfig();
  if (cfg) {
    const raw = await redisCommand(cfg, ['HGETALL', key]);
    const out: Record<string, T> = {};
    if (Array.isArray(raw)) {
      for (let i = 0; i + 1 < raw.length; i += 2) {
        try {
          out[String(raw[i])] = JSON.parse(String(raw[i + 1])) as T;
        } catch {
          // ignora registro corrompido
        }
      }
    }
    return out;
  }
  return (await readJson<Record<string, T>>(key)) || {};
}
