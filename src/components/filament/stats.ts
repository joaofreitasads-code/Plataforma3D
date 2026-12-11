import { materialOf, pricePerGram, type FilamentState, type Spool, type UsageLog } from './data';

export type Status = 'acabou' | 'acabando' | 'ok';

export const statusOf = (s: Spool, threshold: number): Status => (s.remaining <= 0 ? 'acabou' : s.remaining <= threshold ? 'acabando' : 'ok');

const HUMID = ['PETG', 'TPU', 'Nylon', 'PC'];
export const daysSince = (iso: string) => (iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 86400000) : 0);

/** Dias aberto a partir dos quais vale secar antes de usar. */
export const dryLimit = (material: string) => (HUMID.includes(material) ? 14 : 45);
export const needsDrying = (s: Spool) => s.opened && s.remaining > 0 && !!s.openedDate && daysSince(s.openedDate) >= dryLimit(s.material);

export function summary(state: FilamentState) {
  const t = state.settings.lowThreshold;
  const spools = state.spools;
  const totalG = spools.reduce((a, s) => a + s.remaining, 0);
  const value = spools.reduce((a, s) => a + s.remaining * pricePerGram(s), 0);
  const low = spools.filter((s) => statusOf(s, t) !== 'ok');
  const opened = spools.filter((s) => s.opened && s.remaining > 0).length;
  const sealed = spools.filter((s) => !s.opened && s.remaining > 0).length;
  const dry = spools.filter(needsDrying);
  return { totalG, value, low, opened, sealed, dry, count: spools.length };
}

export const consumed = (l: UsageLog) => Math.max(0, l.grams);

/** Consumo diário dos últimos `days` dias. */
export function daily(logs: UsageLog[], days = 30) {
  const out: Array<{ key: string; label: string; ok: number; fail: number }> = [];
  const idx = new Map<string, number>();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const key = localKey(d);
    idx.set(key, out.length);
    out.push({ key, label: d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }), ok: 0, fail: 0 });
  }
  logs.forEach((l) => {
    const i = idx.get(localKey(new Date(l.date)));
    if (i === undefined) return;
    if (l.kind === 'falha') out[i].fail += consumed(l);
    else out[i].ok += consumed(l);
  });
  return out;
}

export const localKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const monthKey = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};
export const monthLabel = (key: string) => {
  const [y, m] = key.split('-').map(Number);
  const s = new Date(y, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export function periodTotals(logs: UsageLog[], fromDays: number) {
  const since = Date.now() - fromDays * 86400000;
  const ls = logs.filter((l) => new Date(l.date).getTime() >= since);
  const grams = ls.reduce((a, l) => a + consumed(l), 0);
  const cost = ls.reduce((a, l) => a + Math.max(0, l.cost), 0);
  const fail = ls.filter((l) => l.kind === 'falha').reduce((a, l) => a + consumed(l), 0);
  const prints = ls.filter((l) => l.kind === 'impressao').length;
  return { grams, cost, fail, prints, failPct: grams > 0 ? fail / grams : 0 };
}

export function byMaterial(spools: Spool[]) {
  const m = new Map<string, number>();
  spools.forEach((s) => m.set(s.material, (m.get(s.material) || 0) + s.remaining));
  return [...m.entries()]
    .filter(([, g]) => g > 0)
    .map(([id, g]) => ({ id, g, color: materialOf(id).color }))
    .sort((a, b) => b.g - a.g);
}

export const spoolLabel = (s: Spool) => `${s.material} ${s.colorName}${s.brand ? ` • ${s.brand}` : ''}`;

export function csvEscape(v: string | number) {
  const t = String(v);
  return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

export function toCsv(rows: Array<Array<string | number>>) {
  return '﻿' + rows.map((r) => r.map(csvEscape).join(';')).join('\n');
}
