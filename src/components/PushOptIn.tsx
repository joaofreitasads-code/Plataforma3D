import React, { useCallback, useEffect, useState } from 'react';
import { Bell, BellRing, Share, X, CheckCircle2, Loader2 } from 'lucide-react';

/**
 * Card "Ative as notificações da Nossa Loja Exclusiva para Membros".
 * - Android / Chrome / computador: pede permissão e inscreve o aparelho.
 * - iPhone: notificação só funciona com o app instalado na Tela de Início (iOS 16.4+),
 *   então mostra o passo a passo de instalação.
 */

const DISMISS_KEY = 'central3d_push_dismiss_until';
const ENDPOINT_KEY = 'central3d_push_endpoint';

type PushState = 'loading' | 'unsupported' | 'ios-install' | 'default' | 'subscribed' | 'denied';

function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const b64 = (base64 + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(b64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function isIos(): boolean {
  const ua = navigator.userAgent || '';
  return /iphone|ipad|ipod/i.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
}

function isStandalone(): boolean {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function pushSupported(): boolean {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

/** Endpoint da inscrição deste aparelho (usado pelo painel para "Enviar teste para mim"). */
export function getThisDeviceEndpoint(): string {
  try {
    return localStorage.getItem(ENDPOINT_KEY) || '';
  } catch {
    return '';
  }
}

async function getRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null;
  const existing = await navigator.serviceWorker.getRegistration();
  if (existing) return existing;
  return Promise.race([
    navigator.serviceWorker.ready,
    new Promise<null>((resolve) => setTimeout(() => resolve(null), 8000)),
  ]);
}

export async function subscribeThisDevice(user?: { email?: string; name?: string }): Promise<string> {
  const reg = await getRegistration();
  if (!reg) throw new Error('O app ainda está carregando. Tente de novo em alguns segundos.');
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    const res = await fetch('/api/push/key');
    const data = (await res.json()) as { publicKey?: string; error?: string };
    if (!res.ok || !data.publicKey) throw new Error(data.error || 'Servidor de notificações indisponível.');
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(data.publicKey) as BufferSource,
    });
  }
  const json = sub.toJSON();
  const save = await fetch('/api/push/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ subscription: json, email: user?.email, name: user?.name }),
  });
  if (!save.ok) throw new Error('Não foi possível salvar a inscrição.');
  try {
    localStorage.setItem(ENDPOINT_KEY, sub.endpoint);
  } catch {
    // ignore
  }
  return sub.endpoint;
}

interface PushOptInProps {
  user?: { email?: string; name?: string };
  /** "card" aparece no topo da área de membros e pode ser dispensado; "settings" fica fixo nas Configurações */
  variant?: 'card' | 'settings';
}

export const PushOptIn: React.FC<PushOptInProps> = ({ user, variant = 'card' }) => {
  const [state, setState] = useState<PushState>('loading');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [justActivated, setJustActivated] = useState(false);
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return Number(localStorage.getItem(DISMISS_KEY) || 0) > Date.now();
    } catch {
      return false;
    }
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (isIos() && !isStandalone()) {
        setState('ios-install');
        return;
      }
      if (!pushSupported()) {
        setState('unsupported');
        return;
      }
      if (Notification.permission === 'denied') {
        setState('denied');
        return;
      }
      if (Notification.permission === 'granted') {
        try {
          // Mantém a inscrição sempre atualizada no servidor
          await subscribeThisDevice(user);
          if (!cancelled) setState('subscribed');
        } catch {
          if (!cancelled) setState('default');
        }
        return;
      }
      setState('default');
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activate = useCallback(async () => {
    setBusy(true);
    setError('');
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        setState(perm === 'denied' ? 'denied' : 'default');
        return;
      }
      await subscribeThisDevice(user);
      setJustActivated(true);
      setState('subscribed');
    } catch (err) {
      setError((err as Error).message || 'Não foi possível ativar.');
    } finally {
      setBusy(false);
    }
  }, [user]);

  const dismiss = useCallback(() => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now() + 5 * 24 * 60 * 60 * 1000));
    } catch {
      // ignore
    }
    setDismissed(true);
  }, []);

  if (state === 'loading') return null;

  if (variant === 'card') {
    if (dismissed || (state === 'subscribed' && !justActivated) || state === 'unsupported' || state === 'denied') return null;
  }

  const wrap =
    variant === 'card'
      ? 'relative overflow-hidden rounded-2xl border border-[#ff7a1a]/40 bg-gradient-to-r from-[#2a1406] via-[#1a1009] to-panel p-4 sm:p-5 shadow-[0_10px_30px_-12px_rgba(255,110,0,.55)]'
      : 'rounded-2xl border border-edge bg-panel p-4 sm:p-5';

  return (
    <div className={wrap}>
      {variant === 'card' && (
        <button
          type="button"
          onClick={dismiss}
          aria-label="Agora não"
          className="absolute top-2.5 right-2.5 p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      )}
      <div className="flex items-start gap-3 sm:gap-4 pr-6">
        <div className="shrink-0 w-11 h-11 rounded-xl bg-neon flex items-center justify-center shadow-[0_0_24px_rgba(255,106,0,.6)]">
          {state === 'subscribed' ? <BellRing className="w-5 h-5 text-white" /> : <Bell className="w-5 h-5 text-white" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-black text-white leading-tight">
            {state === 'subscribed' ? 'Notificações ativadas neste aparelho' : 'Receba as novidades da Nossa Loja Exclusiva para Membros no celular'}
          </p>
          <p className="mt-1 text-xs sm:text-[13px] text-neutral-300 leading-snug">
            {state === 'subscribed'
              ? 'Você vai receber um aviso sempre que sair modelo novo, coleção nova ou oferta na Nossa Loja Exclusiva para Membros.'
              : 'Lançamentos de modelos, coleções novas e ofertas da Nossa Loja Exclusiva para Membros chegam direto na tela do seu celular.'}
          </p>

          {state === 'default' && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={activate}
                disabled={busy}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-neon hover:bg-[#ff7d1f] disabled:opacity-60 text-black text-sm font-black cursor-pointer shadow-[0_8px_20px_-8px_rgba(255,106,0,.9)]"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <BellRing className="w-4 h-4" />}
                Ativar notificações
              </button>
              {variant === 'card' && (
                <button type="button" onClick={dismiss} className="px-3 py-2.5 text-xs font-bold text-neutral-400 hover:text-white cursor-pointer">
                  Agora não
                </button>
              )}
            </div>
          )}

          {state === 'ios-install' && (
            <div className="mt-3 rounded-xl bg-black/30 border border-white/10 p-3 text-xs text-neutral-200 space-y-1.5">
              <p className="font-bold text-white">No iPhone, instale o app primeiro (leva 10 segundos):</p>
              <p>
                1. Abra este site no <b>Safari</b> e toque em <Share className="inline w-3.5 h-3.5 -mt-0.5" /> <b>Compartilhar</b>
              </p>
              <p>
                2. Toque em <b>Adicionar à Tela de Início</b>
              </p>
              <p>3. Abra a Central 3D pelo ícone novo e toque em <b>Ativar notificações</b></p>
            </div>
          )}

          {state === 'denied' && (
            <p className="mt-2 text-xs text-amber-300">
              As notificações estão bloqueadas neste navegador. Libere em Configurações do navegador → Notificações → Central 3D.
            </p>
          )}

          {state === 'unsupported' && (
            <p className="mt-2 text-xs text-neutral-400">Este navegador não aceita notificações. Use o Chrome no Android ou o app instalado no iPhone.</p>
          )}

          {state === 'subscribed' && variant === 'settings' && (
            <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400">
              <CheckCircle2 className="w-4 h-4" /> Tudo certo
            </p>
          )}

          {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
        </div>
      </div>
    </div>
  );
};

export default PushOptIn;
