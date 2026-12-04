import React, { useState, useEffect, useCallback } from 'react';
import {
  Mail,
  Send,
  Clock,
  Users,
  Lock,
  CheckCircle2,
  AlertTriangle,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  Power,
  Sparkles,
  Upload,
  History,
  X,
  Save,
  RefreshCw,
} from 'lucide-react';
import {
  OWNER_ADMIN_EMAIL,
  type DailyCampaignConfig,
  type DailySlotId,
} from '../data/dailyNotifications';

interface SubscriberItem {
  email: string;
  name: string;
  source: 'login' | 'manual' | 'import';
  subscribed: boolean;
  createdAt: string;
  lastNotifiedAt?: string;
}

interface DispatchLogItem {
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

interface AdminOverviewData {
  automationEnabled: boolean;
  provider: {
    provider: 'resend' | 'smtp' | 'none';
    from: string;
    label: string;
  };
  serverClockBrasilia: string;
  subscribers: SubscriberItem[];
  campaigns: DailyCampaignConfig[];
  logs: DispatchLogItem[];
}

interface AuthStatus {
  configured: boolean;
  envLocked: boolean;
  hasClaimedPasscode: boolean;
  authenticated: boolean;
}

interface EmailAutomationPanelProps {
  defaultEmail?: string;
}

export const EmailAutomationPanel: React.FC<EmailAutomationPanelProps> = ({ defaultEmail }) => {
  const isOwnerEmail = (defaultEmail || '').trim().toLowerCase() === OWNER_ADMIN_EMAIL;
  // Admin token is kept strictly in React memory (never persisted in localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null);
  const [authStatusLoading, setAuthStatusLoading] = useState(true);
  const [authStatusError, setAuthStatusError] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [activeSubTab, setActiveSubTab] = useState<'campaigns' | 'subscribers' | 'logs'>('campaigns');
  const [editingSlot, setEditingSlot] = useState<DailyCampaignConfig | null>(null);
  const [previewCampaign, setPreviewCampaign] = useState<DailyCampaignConfig | null>(null);

  const [testEmail, setTestEmail] = useState(defaultEmail || '');
  const [sendingSlotId, setSendingSlotId] = useState<string | null>(null);
  const [confirmBlastSlot, setConfirmBlastSlot] = useState<DailyCampaignConfig | null>(null);

  const [newSubName, setNewSubName] = useState('');
  const [newSubEmail, setNewSubEmail] = useState('');
  const [bulkImportText, setBulkImportText] = useState('');
  const [showBulkImport, setShowBulkImport] = useState(false);

  const showToast = useCallback((type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    globalThis.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 5000);
  }, []);

  const fetchAuthStatus = useCallback(async (attempt = 0) => {
    setAuthStatusLoading(true);
    setAuthStatusError(false);
    try {
      const res = await fetch('/api/admin/auth/status');
      if (res.ok) {
        const data = (await res.json()) as AuthStatus;
        setAuthStatus(data);
        setAuthStatusLoading(false);
        return;
      }
    } catch {
      // handled below with retry
    }
    if (attempt < 2) {
      globalThis.setTimeout(() => {
        void fetchAuthStatus(attempt + 1);
      }, 900);
      return;
    }
    setAuthStatusError(true);
    setAuthStatusLoading(false);
  }, []);

  useEffect(() => {
    void fetchAuthStatus(0);
  }, [fetchAuthStatus]);

  const fetchOverview = useCallback(
    async (tokenToUse: string) => {
      setLoadingOverview(true);
      try {
        const res = await fetch('/api/admin/overview', {
          headers: { Authorization: `Bearer ${tokenToUse}` },
        });
        if (res.status === 401) {
          setAdminToken(null);
          setOverview(null);
          return;
        }
        if (res.ok) {
          const data = (await res.json()) as AdminOverviewData;
          setOverview(data);
        }
      } finally {
        setLoadingOverview(false);
      }
    },
    []
  );

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    let currentStatus = authStatus;
    if (!currentStatus) {
      try {
        const statusRes = await fetch('/api/admin/auth/status');
        if (statusRes.ok) {
          currentStatus = (await statusRes.json()) as AuthStatus;
          setAuthStatus(currentStatus);
          setAuthStatusError(false);
        }
      } catch {
        // handled below
      }
    }

    if (!currentStatus) {
      setAuthError('Não foi possível conectar ao servidor agora. Clique em "Atualizar Status" e tente novamente.');
      return;
    }

    const trimmedPasscode = passcodeInput.trim();
    const isClaim = !currentStatus.configured;

    if (isClaim && trimmedPasscode.length < 6) {
      setAuthError(
        `Digite uma senha nova com pelo menos 6 caracteres (você digitou ${trimmedPasscode.length}).`
      );
      return;
    }
    if (!isClaim && trimmedPasscode.length === 0) {
      setAuthError('Digite sua senha de administrador.');
      return;
    }

    setAuthLoading(true);
    try {
      const endpoint = isClaim ? '/api/admin/auth/claim' : '/api/admin/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: defaultEmail || '', passcode: trimmedPasscode }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.token) {
        if (res.status === 409) {
          await fetchAuthStatus(0);
        }
        setAuthError(data.error || 'Falha na autenticação.');
        return;
      }
      setPasscodeInput('');
      setShowPasscode(false);
      setAdminToken(data.token);
      await fetchAuthStatus(0);
      await fetchOverview(data.token);
    } catch {
      setAuthError('Erro de conexão com o servidor.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleToggleAutomation = async () => {
    if (!adminToken || !overview) return;
    const nextVal = !overview.automationEnabled;
    const res = await fetch('/api/admin/automation', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ automationEnabled: nextVal }),
    });
    if (res.ok) {
      setOverview({ ...overview, automationEnabled: nextVal });
      showToast('ok', nextVal ? 'Envios automáticos diários (3x/dia) ativados!' : 'Envios automáticos pausados.');
    }
  };

  const handleSaveCampaign = async (campaign: DailyCampaignConfig) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/campaigns/${campaign.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(campaign),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast('err', data.error || 'Não foi possível salvar a campanha.');
      return;
    }
    setEditingSlot(null);
    await fetchOverview(adminToken);
    showToast('ok', 'Notificação diária atualizada!');
  };

  const handleToggleSlotEnabled = async (campaign: DailyCampaignConfig) => {
    await handleSaveCampaign({ ...campaign, enabled: !campaign.enabled });
  };

  const handleSendTest = async (slotId: DailySlotId) => {
    if (!adminToken) return;
    if (!testEmail.trim()) {
      showToast('err', 'Digite um e-mail para receber o teste.');
      return;
    }
    setSendingSlotId(`test-${slotId}`);
    try {
      const res = await fetch('/api/admin/send-test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ slotId, testEmail: testEmail.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.ok) {
        showToast('ok', `E-mail de teste enviado para ${testEmail.trim()}!`);
      } else {
        showToast('err', data.log?.note || data.error || 'Configure o provedor de e-mail para enviar.');
      }
      await fetchOverview(adminToken);
    } finally {
      setSendingSlotId(null);
    }
  };

  const handleSendNowToAll = async (campaign: DailyCampaignConfig) => {
    if (!adminToken) return;
    setConfirmBlastSlot(null);
    setSendingSlotId(`all-${campaign.id}`);
    try {
      const res = await fetch('/api/admin/send-now', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ slotId: campaign.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.ok) {
        showToast('ok', `Enviado para ${data.log?.sentCount || 0} cliente(s)!`);
      } else {
        showToast('err', data.log?.note || data.error || 'Não foi possível disparar agora.');
      }
      await fetchOverview(adminToken);
    } finally {
      setSendingSlotId(null);
    }
  };

  const handleAddSubscriber = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !newSubEmail.trim()) return;
    const res = await fetch('/api/admin/subscribers', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ name: newSubName.trim() || 'Cliente Central 3D', email: newSubEmail.trim() }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setNewSubName('');
      setNewSubEmail('');
      await fetchOverview(adminToken);
      showToast('ok', 'Cliente adicionado à lista de disparos!');
    } else {
      showToast('err', data.error || 'E-mail inválido.');
    }
  };

  const handleBulkImport = async () => {
    if (!adminToken || !bulkImportText.trim()) return;
    const res = await fetch('/api/admin/subscribers', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ bulkText: bulkImportText }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setBulkImportText('');
      setShowBulkImport(false);
      await fetchOverview(adminToken);
      showToast(
        'ok',
        `Importação concluída: ${data.addedCount || 0} novo(s), ${data.updatedCount || 0} atualizado(s).`
      );
    } else {
      showToast('err', data.error || 'Falha ao importar lista.');
    }
  };

  const handleToggleSub = async (sub: SubscriberItem) => {
    if (!adminToken) return;
    const res = await fetch('/api/admin/subscribers', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ email: sub.email, subscribed: !sub.subscribed }),
    });
    if (res.ok) await fetchOverview(adminToken);
  };

  const handleDeleteSub = async (email: string) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/subscribers/${encodeURIComponent(email)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) await fetchOverview(adminToken);
  };

  if (!isOwnerEmail) {
    return null;
  }

  if (!adminToken) {
    const isClaimMode = authStatus ? !authStatus.configured : false;
    const trimmedLen = passcodeInput.trim().length;

    return (
      <div className="bg-[#13151a] border border-[#262933] rounded-3xl p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#ff5500]/15 border border-[#ff5500]/40 flex items-center justify-center text-[#ff5500] shrink-0">
            <Mail className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm sm:text-base font-black uppercase text-white">
                Disparos Automáticos de E-mail (3x por Dia)
              </h3>
              <span className="px-2 py-0.5 rounded-md bg-[#ff5500]/20 text-[#ff7733] text-[10px] font-black uppercase">
                ÁREA ADMIN
              </span>
            </div>
            <p className="text-xs text-neutral-400 leading-relaxed">
              {authStatus === null
                ? authStatusError
                  ? 'Não foi possível verificar o status do painel com o servidor.'
                  : 'Verificando status de acesso do proprietário...'
                : isClaimMode
                ? 'Primeiro acesso: ainda não há senha cadastrada. Invente e digite qualquer senha nova sua (mínimo 6 caracteres) para proteger e abrir o painel.'
                : 'Digite a senha de administrador que você criou anteriormente (ou configurada em ADMIN_PASSCODE) para abrir o painel.'}
            </p>
          </div>
        </div>

        {authStatus === null ? (
          <div className="flex items-center gap-3 pt-1">
            {authStatusLoading ? (
              <span className="text-xs text-neutral-400">Conectando ao servidor...</span>
            ) : (
              <button
                type="button"
                onClick={() => void fetchAuthStatus(0)}
                className="px-4 py-2 rounded-xl bg-[#ff5500] hover:bg-[#ff661a] text-white text-xs font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Atualizar Status</span>
              </button>
            )}
          </div>
        ) : (
          <form onSubmit={handleAuthSubmit} className="space-y-2 pt-1">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Lock className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPasscode ? 'text' : 'password'}
                  value={passcodeInput}
                  onChange={(e) => {
                    setPasscodeInput(e.target.value);
                    if (authError) setAuthError('');
                  }}
                  autoComplete={isClaimMode ? 'new-password' : 'current-password'}
                  placeholder={isClaimMode ? 'Crie qualquer senha nova (mín. 6 caracteres)' : 'Sua senha de administrador'}
                  className="w-full bg-[#0c0e13] border border-[#242836] focus:border-[#ff5500] rounded-xl pl-10 pr-10 py-2.5 text-xs text-white outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPasscode((v) => !v)}
                  title={showPasscode ? 'Ocultar senha' : 'Mostrar senha'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white cursor-pointer"
                >
                  {showPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <button
                type="submit"
                disabled={authLoading}
                className="px-5 py-2.5 rounded-xl bg-[#ff5500] hover:bg-[#ff661a] disabled:opacity-50 text-white text-xs font-black uppercase tracking-wider cursor-pointer transition shrink-0"
              >
                {authLoading ? 'Salvando...' : isClaimMode ? 'Criar Senha e Entrar' : 'Acessar Painel'}
              </button>
            </div>

            {isClaimMode && (
              <p className="text-[11px] text-neutral-400">
                Use letras, números ou símbolos (mínimo 6 caracteres • digitado: {trimmedLen}/6).
              </p>
            )}
          </form>
        )}

        {authError && (
          <p className="text-xs font-bold text-rose-400">{authError}</p>
        )}
      </div>
    );
  }

  const activeSubscribersCount = overview?.subscribers.filter((s) => s.subscribed).length || 0;

  return (
    <div className="bg-[#13151a] border border-[#262933] rounded-3xl p-5 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#202430] pb-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#ff5500] to-[#e63300] flex items-center justify-center text-white shadow-lg shadow-[#ff5500]/25 shrink-0">
            <Mail className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-black uppercase text-white">
                Automação de E-mails • 3 Notificações por Dia
              </h3>
              <span
                className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${
                  overview?.automationEnabled
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                    : 'bg-neutral-800 text-neutral-400'
                }`}
              >
                {overview?.automationEnabled ? 'ATIVO 3X/DIA' : 'PAUSADO'}
              </span>
            </div>
            <p className="text-xs text-neutral-400 mt-0.5">
              Mostra diariamente nossos Produtos à Venda, Plataformas Exclusivas e Aceleradores de Resultados • Horário Brasília: {overview?.serverClockBrasilia || '--'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={handleToggleAutomation}
            className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 border transition cursor-pointer ${
              overview?.automationEnabled
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
                : 'bg-[#1a1e2b] border-[#2a3042] text-neutral-300 hover:text-white'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>{overview?.automationEnabled ? 'Automático Ligado' : 'Ligar Automático'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setAdminToken(null);
              setOverview(null);
            }}
            className="px-3 py-2 rounded-xl bg-[#181b25] hover:bg-[#222736] text-xs font-bold text-neutral-300 border border-[#262b3b] cursor-pointer"
          >
            Bloquear
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-3.5 rounded-2xl text-xs font-bold flex items-center gap-2 border ${
            feedback.type === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/35 text-rose-300'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Provider Status Alert */}
      {overview?.provider.provider === 'none' ? (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/35 text-xs text-amber-200 space-y-2">
          <div className="flex items-center gap-2 font-black uppercase text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Falta conectar seu provedor de envio (Gmail SMTP ou Resend)</span>
          </div>
          <p className="text-neutral-300 leading-relaxed">
            Para que os e-mails reais cheguem na caixa de entrada dos clientes todos os dias às 09:00, 14:00 e 19:30, adicione em <strong className="text-white">Settings → Secrets</strong> no AI Studio:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1 font-mono text-[11px]">
            <div className="p-2.5 rounded-xl bg-[#0d0f14] border border-[#252a38]">
              <strong className="text-[#ff7733] block mb-1">Opção 1 — Seu Gmail (Recomendado):</strong>
              <span className="text-neutral-300 block">SMTP_USER = seuemail@gmail.com</span>
              <span className="text-neutral-300 block">SMTP_PASS = Senha de App do Google</span>
            </div>
            <div className="p-2.5 rounded-xl bg-[#0d0f14] border border-[#252a38]">
              <strong className="text-[#ff7733] block mb-1">Opção 2 — API Resend:</strong>
              <span className="text-neutral-300 block">RESEND_API_KEY = re_...</span>
              <span className="text-neutral-300 block">EMAIL_FROM = Central 3D &lt;contato@seudominio.com&gt;</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-emerald-300 font-bold">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Provedor conectado: {overview?.provider.label} ({overview?.provider.from})</span>
          </div>
          <span className="text-neutral-300 font-semibold">{activeSubscribersCount} cliente(s) ativo(s)</span>
        </div>
      )}

      {/* Sub-navigation */}
      <div className="flex items-center gap-2 border-b border-[#202430] pb-3 flex-wrap">
        <button
          type="button"
          onClick={() => setActiveSubTab('campaigns')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition ${
            activeSubTab === 'campaigns'
              ? 'bg-[#ff5500] text-white'
              : 'bg-[#181b25] text-neutral-300 hover:text-white'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>3 Disparos Diários</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('subscribers')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition ${
            activeSubTab === 'subscribers'
              ? 'bg-[#ff5500] text-white'
              : 'bg-[#181b25] text-neutral-300 hover:text-white'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Clientes ({activeSubscribersCount})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('logs')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition ${
            activeSubTab === 'logs'
              ? 'bg-[#ff5500] text-white'
              : 'bg-[#181b25] text-neutral-300 hover:text-white'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          <span>Histórico ({overview?.logs.length || 0})</span>
        </button>
      </div>

      {/* TAB 1: 3 DAILY CAMPAIGNS */}
      {activeSubTab === 'campaigns' && overview && (
        <div className="space-y-4">
          {/* Quick Test Email Target */}
          <div className="p-3.5 rounded-2xl bg-[#0d0f14] border border-[#202430] flex flex-col sm:flex-row sm:items-center gap-2.5 justify-between">
            <span className="text-xs font-bold text-neutral-300">
              E-mail para receber testes antes de disparar:
            </span>
            <input
              type="email"
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
              placeholder="seuemail@gmail.com"
              className="sm:w-72 bg-[#141822] border border-[#262b3b] focus:border-[#ff5500] rounded-xl px-3 py-2 text-xs text-white outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4">
            {overview.campaigns.map((camp) => (
              <div
                key={camp.id}
                className="p-4 sm:p-5 rounded-2xl bg-[#161922] border border-[#242a3a] space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2.5 py-0.5 rounded-lg bg-[#ff5500] text-white text-[10px] font-black uppercase">
                        {camp.time} BRT
                      </span>
                      <span className="text-xs font-black text-white uppercase">
                        {camp.slotLabel}
                      </span>
                      {camp.lastSentDate && (
                        <span className="text-[10px] text-emerald-400 font-semibold">
                          • Último envio: {camp.lastSentDate}
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-bold text-neutral-200">{camp.subject}</p>
                    <p className="text-[11px] text-neutral-400">
                      {camp.items.length} oferta(s) incluída(s): {camp.items.map((i) => i.title).join(' • ')}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleSlotEnabled(camp)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-black uppercase cursor-pointer border shrink-0 self-start ${
                      camp.enabled
                        ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                        : 'bg-neutral-800 border-neutral-700 text-neutral-400'
                    }`}
                  >
                    {camp.enabled ? 'Ativado' : 'Pausado'}
                  </button>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#222838]">
                  <button
                    type="button"
                    onClick={() => setPreviewCampaign(camp)}
                    className="px-3 py-1.5 rounded-xl bg-[#1d2230] hover:bg-[#252b3d] text-neutral-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Pré-visualizar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditingSlot({ ...camp })}
                    className="px-3 py-1.5 rounded-xl bg-[#1d2230] hover:bg-[#252b3d] text-neutral-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>Editar Horário / Texto</span>
                  </button>

                  <button
                    type="button"
                    disabled={sendingSlotId !== null}
                    onClick={() => handleSendTest(camp.id)}
                    className="px-3 py-1.5 rounded-xl bg-[#252a38] hover:bg-[#2e3547] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#ff7733]" />
                    <span>{sendingSlotId === `test-${camp.id}` ? 'Enviando...' : 'Enviar Teste'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={sendingSlotId !== null}
                    onClick={() => setConfirmBlastSlot(camp)}
                    className="px-3.5 py-1.5 rounded-xl bg-[#ff5500] hover:bg-[#ff661a] text-white text-xs font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ml-auto"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{sendingSlotId === `all-${camp.id}` ? 'Disparando...' : 'Disparar Agora'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: SUBSCRIBERS LIST */}
      {activeSubTab === 'subscribers' && overview && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[#0d0f14] border border-[#202430] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-black uppercase text-white">Adicionar ou Importar Clientes</h4>
                <p className="text-[11px] text-neutral-400">
                  Todo cliente que faz login na Área de Membros entra automaticamente aqui. Você também pode adicionar ou colar sua lista de compradores:
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBulkImport(!showBulkImport)}
                className="px-3 py-1.5 rounded-xl bg-[#1a1f2c] hover:bg-[#242b3d] border border-[#2b3245] text-xs font-bold text-[#ff7733] flex items-center gap-1.5 cursor-pointer shrink-0 self-start"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{showBulkImport ? 'Fechar Importação' : 'Importar Lista em Lote'}</span>
              </button>
            </div>

            <form onSubmit={handleAddSubscriber} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={newSubName}
                onChange={(e) => setNewSubName(e.target.value)}
                placeholder="Nome do cliente"
                className="sm:w-44 bg-[#141822] border border-[#262b3b] focus:border-[#ff5500] rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
              <input
                type="email"
                value={newSubEmail}
                onChange={(e) => setNewSubEmail(e.target.value)}
                placeholder="email@cliente.com"
                required
                className="flex-1 bg-[#141822] border border-[#262b3b] focus:border-[#ff5500] rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#ff5500] hover:bg-[#ff661a] text-white text-xs font-black uppercase flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Adicionar</span>
              </button>
            </form>

            {showBulkImport && (
              <div className="space-y-2 pt-2 border-t border-[#1e2330]">
                <textarea
                  rows={4}
                  value={bulkImportText}
                  onChange={(e) => setBulkImportText(e.target.value)}
                  placeholder="Cole vários e-mails (um por linha ou separados por vírgula), ex:&#10;Maria Silva <maria@gmail.com>&#10;joao@hotmail.com"
                  className="w-full bg-[#141822] border border-[#262b3b] focus:border-[#ff5500] rounded-xl p-3 text-xs text-white outline-none"
                />
                <button
                  type="button"
                  onClick={handleBulkImport}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black uppercase cursor-pointer"
                >
                  Confirmar Importação
                </button>
              </div>
            )}
          </div>

          {overview.subscribers.length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-[#0d0f14] border border-[#202430] text-xs text-neutral-400">
              Nenhum cliente cadastrado ainda. Assim que um membro fizer login ou você importar sua lista, os e-mails aparecerão aqui.
            </div>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {overview.subscribers.map((sub) => (
                <div
                  key={sub.email}
                  className="p-3 rounded-xl bg-[#161922] border border-[#222736] flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <strong className="text-white truncate">{sub.name}</strong>
                      <span className="px-1.5 py-0.5 rounded bg-[#212636] text-neutral-400 text-[9px] uppercase font-bold">
                        {sub.source}
                      </span>
                    </div>
                    <span className="text-neutral-400 block truncate">{sub.email}</span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleSub(sub)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase cursor-pointer ${
                        sub.subscribed
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-neutral-800 text-neutral-400'
                      }`}
                    >
                      {sub.subscribed ? 'Ativo' : 'Pausado'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSub(sub.email)}
                      title="Remover cliente"
                      className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: LOGS */}
      {activeSubTab === 'logs' && overview && (
        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
          {overview.logs.length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-[#0d0f14] border border-[#202430] text-xs text-neutral-400">
              Nenhum disparo registrado ainda.
            </div>
          ) : (
            overview.logs.map((log) => (
              <div
                key={log.id}
                className="p-3.5 rounded-xl bg-[#161922] border border-[#222736] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded bg-[#232838] text-neutral-200 text-[10px] font-black uppercase">
                      {log.mode}
                    </span>
                    <strong className="text-white">{log.slotLabel}</strong>
                  </div>
                  <p className="text-neutral-400 text-[11px]">{log.subject}</p>
                  {log.note && <p className="text-amber-300 text-[11px]">{log.note}</p>}
                </div>

                <div className="text-left sm:text-right shrink-0">
                  <span
                    className={`inline-block px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                      log.status === 'sent'
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : log.status === 'not_configured'
                        ? 'bg-amber-500/15 text-amber-300'
                        : 'bg-rose-500/15 text-rose-300'
                    }`}
                  >
                    {log.sentCount}/{log.totalRecipients} enviados
                  </span>
                  <span className="block text-[10px] text-neutral-500 mt-0.5">
                    {new Date(log.timestamp).toLocaleString('pt-BR')}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {loadingOverview && !overview && (
        <p className="text-xs text-neutral-400">Carregando dados do painel...</p>
      )}

      {/* MODAL: EDIT CAMPAIGN */}
      {editingSlot && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-[#12151e] border border-[#262b3b] rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-black uppercase text-white">Editar {editingSlot.slotLabel}</h4>
              <button
                type="button"
                onClick={() => setEditingSlot(null)}
                className="p-1.5 rounded-lg text-neutral-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-neutral-400 font-bold mb-1">Horário diário (Brasília HH:MM)</label>
                <input
                  type="time"
                  value={editingSlot.time}
                  onChange={(e) => setEditingSlot({ ...editingSlot, time: e.target.value })}
                  className="bg-[#0b0d13] border border-[#252b3b] rounded-xl px-3 py-2 text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-neutral-400 font-bold mb-1">Assunto do E-mail</label>
                <input
                  type="text"
                  value={editingSlot.subject}
                  onChange={(e) => setEditingSlot({ ...editingSlot, subject: e.target.value })}
                  className="w-full bg-[#0b0d13] border border-[#252b3b] rounded-xl px-3 py-2 text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-neutral-400 font-bold mb-1">Título Principal no E-mail</label>
                <input
                  type="text"
                  value={editingSlot.headline}
                  onChange={(e) => setEditingSlot({ ...editingSlot, headline: e.target.value })}
                  className="w-full bg-[#0b0d13] border border-[#252b3b] rounded-xl px-3 py-2 text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-neutral-400 font-bold mb-1">Texto de Introdução</label>
                <textarea
                  rows={3}
                  value={editingSlot.introText}
                  onChange={(e) => setEditingSlot({ ...editingSlot, introText: e.target.value })}
                  className="w-full bg-[#0b0d13] border border-[#252b3b] rounded-xl px-3 py-2 text-white outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingSlot(null)}
                className="px-4 py-2 rounded-xl bg-[#1b202d] text-xs font-bold text-neutral-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => handleSaveCampaign(editingSlot)}
                className="px-4 py-2 rounded-xl bg-[#ff5500] hover:bg-[#ff661a] text-white text-xs font-black uppercase flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Salvar Alterações</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: SAFE JSX PREVIEW OF EMAIL */}
      {previewCampaign && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="w-full max-w-lg max-h-[88vh] overflow-y-auto bg-[#0e1118] border border-[#262b3b] rounded-3xl shadow-2xl">
            <div className="p-4 border-b border-[#1c202e] flex items-center justify-between bg-[#141824] sticky top-0">
              <div>
                <span className="text-[10px] font-black uppercase text-[#ff7733] block">
                  Pré-visualização do E-mail
                </span>
                <strong className="text-xs text-white">{previewCampaign.subject}</strong>
              </div>
              <button
                type="button"
                onClick={() => setPreviewCampaign(null)}
                className="p-1.5 rounded-lg bg-[#1d2230] text-neutral-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              <div className="space-y-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-[#ff7733]">
                  CENTRAL 3D • {previewCampaign.categoryTag}
                </span>
                <h4 className="text-lg font-black text-white leading-snug">
                  {previewCampaign.headline}
                </h4>
              </div>

              <p className="text-xs text-neutral-300 leading-relaxed">
                Olá, <strong className="text-white">Cliente</strong>! {previewCampaign.introText}
              </p>

              <div className="space-y-3">
                {previewCampaign.items.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl bg-[#141824] border border-[#242a3b] space-y-2"
                  >
                    {item.badge && (
                      <span className="inline-block px-2 py-0.5 rounded bg-[#ff5500] text-white text-[10px] font-black uppercase">
                        {item.badge}
                      </span>
                    )}
                    <h5 className="text-sm font-black text-white">{item.title}</h5>
                    <p className="text-xs text-neutral-400">{item.subtitle}</p>
                    <div className="flex items-center justify-between pt-1">
                      {item.price ? (
                        <span className="text-sm font-black text-[#ff7733]">{item.price}</span>
                      ) : (
                        <span />
                      )}
                      <span className="px-3 py-1.5 rounded-lg bg-[#ff5500] text-white text-[11px] font-black uppercase">
                        {item.ctaLabel} →
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: EXPLICIT CONFIRMATION BEFORE BLASTING ALL CLIENTS */}
      {confirmBlastSlot && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-[#12151e] border border-[#ff5500]/50 rounded-3xl p-6 space-y-4">
            <h4 className="text-base font-black text-white uppercase">
              Confirmar Envio para Todos os Clientes?
            </h4>
            <p className="text-xs text-neutral-300 leading-relaxed">
              Você está prestes a enviar o e-mail <strong className="text-white">"{confirmBlastSlot.subject}"</strong> para <strong className="text-[#ff7733]">{activeSubscribersCount} cliente(s)</strong> ativo(s). Deseja continuar?
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmBlastSlot(null)}
                className="px-4 py-2 rounded-xl bg-[#1b202d] text-xs font-bold text-neutral-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => handleSendNowToAll(confirmBlastSlot)}
                className="px-4 py-2 rounded-xl bg-[#ff5500] hover:bg-[#ff661a] text-white text-xs font-black uppercase cursor-pointer"
              >
                Confirmar Envio
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
