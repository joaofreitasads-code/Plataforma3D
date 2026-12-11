import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_SETTINGS, EMPTY_STATE, newSpool, type FilamentState, type Spool, type UsageLog } from './data';

export const STORAGE_KEY = 'prime-filament-v1';

const num = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const str = (v: unknown, d = '') => (typeof v === 'string' ? v : d);

/** Aceita dados salvos ou importados e corrige o que estiver faltando. */
export function normalize(raw: unknown): FilamentState | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (!Array.isArray(r.spools)) return null;
  const spools: Spool[] = r.spools
    .filter((s): s is Record<string, unknown> => !!s && typeof s === 'object')
    .map((s) => {
      const base = newSpool();
      const weightTotal = Math.max(1, num(s.weightTotal, 1000));
      return {
        ...base,
        id: str(s.id, base.id) || base.id,
        brand: str(s.brand),
        material: str(s.material, 'PLA') || 'PLA',
        colorName: str(s.colorName, 'Sem nome'),
        colorHex: /^#[0-9a-fA-F]{6}$/.test(str(s.colorHex)) ? str(s.colorHex) : '#94a3b8',
        finish: (['normal', 'silk', 'matte', 'transparente', 'glitter'].includes(str(s.finish)) ? s.finish : 'normal') as Spool['finish'],
        weightTotal,
        remaining: Math.max(0, num(s.remaining, weightTotal)),
        tare: Math.max(0, num(s.tare, 200)),
        price: Math.max(0, num(s.price)),
        purchaseDate: str(s.purchaseDate),
        store: str(s.store),
        location: str(s.location),
        opened: !!s.opened,
        openedDate: str(s.openedDate),
        diameter: num(s.diameter, 1.75),
        notes: str(s.notes),
        createdAt: str(s.createdAt, base.createdAt),
      };
    });
  const ids = new Set(spools.map((s) => s.id));
  const logs: UsageLog[] = (Array.isArray(r.logs) ? r.logs : [])
    .filter((l): l is Record<string, unknown> => !!l && typeof l === 'object')
    .map((l) => ({
      id: str(l.id) || Math.random().toString(36).slice(2),
      spoolId: str(l.spoolId),
      grams: num(l.grams),
      cost: num(l.cost),
      job: str(l.job),
      kind: (['impressao', 'falha', 'ajuste'].includes(str(l.kind)) ? l.kind : 'impressao') as UsageLog['kind'],
      date: str(l.date, new Date().toISOString()),
    }))
    .filter((l) => ids.has(l.spoolId) || l.spoolId === '');
  const shopping = (Array.isArray(r.shopping) ? r.shopping : [])
    .filter((x): x is Record<string, unknown> => !!x && typeof x === 'object')
    .map((x) => ({ id: str(x.id) || Math.random().toString(36).slice(2), text: str(x.text), done: !!x.done }))
    .filter((x) => x.text);
  const st = (r.settings && typeof r.settings === 'object' ? r.settings : {}) as Record<string, unknown>;
  return {
    version: 1,
    spools,
    logs,
    shopping,
    settings: {
      lowThreshold: Math.max(0, num(st.lowThreshold, DEFAULT_SETTINGS.lowThreshold)),
      workshop: str(st.workshop),
      lastBackup: str(st.lastBackup),
    },
  };
}

function load(): FilamentState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return normalize(JSON.parse(raw)) || EMPTY_STATE;
  } catch {
    /* sem acesso ao armazenamento */
  }
  return EMPTY_STATE;
}

/** Estado do app salvo no próprio aparelho, com "desfazer" da última ação. */
export function useFilamentStore() {
  const [state, setState] = useState<FilamentState>(load);
  const [toast, setToast] = useState<{ msg: string; undo: boolean; key: number } | null>(null);
  const prev = useRef<FilamentState | null>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* armazenamento cheio ou bloqueado */
    }
  }, [state]);

  const notify = useCallback((msg: string, undo = false) => {
    window.clearTimeout(timer.current);
    setToast({ msg, undo, key: Date.now() });
    timer.current = window.setTimeout(() => setToast(null), undo ? 6000 : 3000);
  }, []);

  const commit = useCallback(
    (fn: (s: FilamentState) => FilamentState, msg?: string, undoable = true) => {
      setState((s) => {
        prev.current = undoable ? s : null;
        return fn(s);
      });
      if (msg) notify(msg, undoable);
    },
    [notify],
  );

  const undo = useCallback(() => {
    if (prev.current) {
      const p = prev.current;
      prev.current = null;
      setState(p);
      notify('Ação desfeita');
    }
  }, [notify]);

  return { state, commit, undo, toast, notify, closeToast: () => setToast(null) };
}
