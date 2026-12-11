import { useCallback, useEffect, useState } from 'react';

export interface BroadcastNoticeItem {
  id: string;
  title: string;
  subtitle: string;
  price?: string;
  badge?: string;
  url: string;
  ctaLabel: string;
}

export interface BroadcastNotice {
  id: string;
  createdAt: string;
  categoryTag: string;
  subject: string;
  headline: string;
  introText: string;
  items: BroadcastNoticeItem[];
}

const SEEN_KEY = 'central3d_notices_seen_v1';

function readSeen(): Set<string> {
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

/** Avisos enviados pelo painel "Disparo Personalizado" (aparecem no sino de notificações). */
export function useBroadcastNotices() {
  const [notices, setNotices] = useState<BroadcastNotice[]>([]);
  const [seen, setSeen] = useState<Set<string>>(readSeen);

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      fetch('/api/notices')
        .then((r) => (r.ok ? r.json() : { notices: [] }))
        .then((d: { notices?: BroadcastNotice[] }) => {
          if (!cancelled && Array.isArray(d.notices)) setNotices(d.notices);
        })
        .catch(() => {});
    void load();
    // Atualiza a cada 5 minutos enquanto a área de membros estiver aberta
    const timer = globalThis.setInterval(load, 15 * 60 * 1000);
    return () => {
      cancelled = true;
      globalThis.clearInterval(timer);
    };
  }, []);

  const unseenCount = notices.filter((n) => !seen.has(n.id)).length;

  const markAllSeen = useCallback(() => {
    setSeen(() => {
      const next = new Set(notices.map((n) => n.id));
      try {
        localStorage.setItem(SEEN_KEY, JSON.stringify(Array.from(next)));
      } catch {
        // ignore
      }
      return next;
    });
  }, [notices]);

  return { notices, unseenCount, markAllSeen };
}
