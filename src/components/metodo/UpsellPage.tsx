import React, { useEffect, useState } from 'react';
import {
  Check, ShieldCheck, Zap, Infinity as InfinityIcon, Calculator, Type, FileText, MessageSquare, Lightbulb, ListChecks, ArrowRight, X as XIcon, AlertTriangle, Clock,
  Rocket, Store, ShoppingBag, Search, Camera, Package, TrendingUp, Lock, CheckCircle2,
} from 'lucide-react';
import { ALL_LESSONS, MODULES, type Module } from './content';
import { StoreScene } from './Scenes';
import { MotionVideo, vslScenes } from './MotionVideo';
import { DIGITAL_PRODUCTS } from '../../data/digitalProducts';

/** Tempo da oferta, contado a partir da primeira visita a esta página (no aparelho). */
const OFFER_MINUTES = 15;
const START_KEY = 'metodo-upsell-start';

const ICONS: Record<Module['icon'], typeof Rocket> = { rocket: Rocket, shield: ShieldCheck, store: Store, bag: ShoppingBag, search: Search, calc: Calculator, camera: Camera, box: Package, trend: TrendingUp };

const TOOLS = [
  { icon: Calculator, title: 'Calculadora de preço', text: 'Lucro real no Mercado Livre e na Shopee, com as taxas e o preço ideal para a sua margem.' },
  { icon: Type, title: 'Gerador de títulos', text: 'Títulos com as palavras que o cliente digita na busca.' },
  { icon: FileText, title: 'Gerador de descrição', text: 'Descrição completa, pronta para colar no anúncio.' },
  { icon: MessageSquare, title: 'Respostas prontas', text: 'Atenda rápido e proteja sua reputação.' },
  { icon: Lightbulb, title: '60 ideias de produtos', text: 'Por onde começar, separado por nicho.' },
  { icon: ListChecks, title: 'Checklist de lançamento', text: 'Nada fica para trás antes de publicar.' },
];

const PAINS = [
  'A impressora fica parada boa parte da semana',
  'Você publica um anúncio e ele simplesmente não aparece',
  'Vende, mas no fim do mês não sabe se teve lucro',
  'Não sabe que peça imprimir para vender',
  'Tem medo de vender e tomar reclamação ou multa',
  'Vê gente vendendo peça 3D todo dia e não entende como',
];

const FAQ: Array<[string, string]> = [
  ['Isso é diferente do que eu acabei de comprar?', 'Sim. O que você comprou continua igual e o acesso chega no seu e-mail. O Método é um curso completo à parte, focado em vender no Mercado Livre e na Shopee.'],
  ['Preciso de CNPJ ou experiência?', 'Não. O método começa do zero, com CPF, e mostra quando vale abrir o MEI. Serve para qualquer impressora 3D FDM.'],
  ['Como recebo o acesso?', 'Logo depois do pagamento aprovado, o link chega no seu e-mail. Funciona no celular e no computador, e o acesso é vitalício.'],
  ['E se eu não gostar?', 'Você tem 7 dias de garantia. Pede o reembolso pela plataforma de pagamento e recebe 100% do valor.'],
];

function useCountdown() {
  const [left, setLeft] = useState(() => {
    let start = Date.now();
    try {
      const saved = Number(localStorage.getItem(START_KEY));
      if (saved && saved <= Date.now()) start = saved;
      else localStorage.setItem(START_KEY, String(start));
    } catch {
      /* sem armazenamento: conta a partir de agora */
    }
    return Math.max(0, start + OFFER_MINUTES * 60000 - Date.now());
  });
  useEffect(() => {
    if (left <= 0) return;
    const id = window.setInterval(() => setLeft((l) => Math.max(0, l - 1000)), 1000);
    return () => window.clearInterval(id);
  }, [left <= 0]); // eslint-disable-line react-hooks/exhaustive-deps
  const m = Math.floor(left / 60000);
  const s = Math.floor((left % 60000) / 1000);
  return { left, mm: String(m).padStart(2, '0'), ss: String(s).padStart(2, '0') };
}

const UpsellPage: React.FC = () => {
  const product = DIGITAL_PRODUCTS.find((p) => p.id === 'metodo');
  const url = product?.checkoutUrl || '';
  const price = product?.price || 'R$ 197';
  const { left, mm, ss } = useCountdown();
  const expired = left <= 0;
  const [declined, setDeclined] = useState(false);
  const [showBar, setShowBar] = useState(false);

  useEffect(() => {
    document.title = 'Oferta exclusiva - Método Mercado Livre e Shopee 3D';
    document.body.style.background = '#ffffff';
    const on = () => setShowBar(window.scrollY > 900);
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  const Timer: React.FC<{ dark?: boolean }> = ({ dark }) => (
    <span className="inline-flex items-center gap-1 tabular-nums">
      {[mm, ss].map((v, i) => (
        <React.Fragment key={i}>
          {i === 1 && <span className={dark ? 'text-rose-300' : 'text-rose-500'}>:</span>}
          <span className={`min-w-[2.1em] text-center rounded-md px-1 py-0.5 font-extrabold ${dark ? 'bg-white/15 text-white' : 'bg-rose-500 text-white'}`}>{v}</span>
        </React.Fragment>
      ))}
    </span>
  );

  const Cta: React.FC<{ className?: string; label?: string }> = ({ className = '', label = 'SIM! QUERO VENDER TODOS OS DIAS' }) =>
    expired ? (
      <ExpiredBox />
    ) : (
      <div className={`w-full max-w-xl mx-auto ${className}`}>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="up-pulse group flex flex-col items-center justify-center w-full rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 text-white px-6 py-4 shadow-[0_20px_44px_-14px_rgba(16,185,129,0.9)] hover:brightness-105 transition"
        >
          <span className="flex items-center gap-2 text-[17px] sm:text-[20px] font-extrabold tracking-tight">
            {label} <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </span>
          <span className="text-[12.5px] font-semibold text-emerald-50/90 mt-0.5">Pagamento único de {price} • acesso imediato</span>
        </a>
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 mt-3 text-[12px] font-semibold text-slate-500">
          <span className="flex items-center gap-1"><Lock className="w-3.5 h-3.5" /> Compra segura</span>
          <span className="flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5" /> 7 dias de garantia</span>
          <span className="flex items-center gap-1"><InfinityIcon className="w-3.5 h-3.5" /> Acesso vitalício</span>
        </div>
      </div>
    );

  const ExpiredBox: React.FC = () => (
    <div className="w-full max-w-xl mx-auto rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center">
      <Clock className="w-8 h-8 text-slate-400 mx-auto" />
      <div className="text-[18px] font-extrabold text-slate-700 mt-2">Esta oferta expirou</div>
      <p className="text-[14px] text-slate-500 mt-1">O tempo desta página acabou. Você ainda pode conhecer o método na página oficial.</p>
      <a href="/metodo-ml-shopee" className="inline-flex mt-4 h-11 px-6 rounded-full bg-slate-900 text-white text-[14px] font-bold items-center gap-2">
        Ver a página do método <ArrowRight className="w-4 h-4" />
      </a>
    </div>
  );

  const Decline: React.FC = () =>
    declined ? (
      <div className="max-w-xl mx-auto mt-6 rounded-2xl bg-slate-100 p-5 text-center text-[14px] text-slate-600">
        <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto mb-1.5" />
        Tudo certo! O acesso da sua compra chega no seu e-mail. Pode fechar esta página.
      </div>
    ) : (
      <button type="button" onClick={() => setDeclined(true)} className="block mx-auto mt-6 text-[13px] text-slate-400 underline underline-offset-4 hover:text-slate-600 max-w-md text-center">
        Não, obrigado. Prefiro continuar tentando sozinho, sem saber se estou tendo lucro.
      </button>
    );

  if (window.location.hash === '#render') {
    return (
      <div className="fixed inset-0 bg-[#0b1222]">
        <MotionVideo scenes={vslScenes(price)} bare autoPlay onEnd={() => ((window as unknown as { __mvDone: boolean }).__mvDone = true)} />
      </div>
    );
  }

  return (
    <div className="up-root bg-white text-slate-900 pb-24" style={{ fontFamily: 'SPSans, system-ui, sans-serif' }}>
      <style>{`
@font-face{font-family:SPSans;src:url(/fonts/Poppins-Regular.woff2) format('woff2');font-weight:400;font-display:swap}
@font-face{font-family:SPSans;src:url(/fonts/Poppins-SemiBold.woff2) format('woff2');font-weight:500 600;font-display:swap}
@font-face{font-family:SPSans;src:url(/fonts/Poppins-Bold.ttf) format('truetype');font-weight:700 900;font-display:swap}
.up-root{-webkit-font-smoothing:antialiased}
@keyframes upPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.025)}}.up-pulse{animation:upPulse 2.2s ease-in-out infinite}
@keyframes upBlink{0%,100%{opacity:1}50%{opacity:.35}}.up-blink{animation:upBlink 1.2s ease-in-out infinite}
`}</style>

      {/* barra de urgência */}
      <div className="sticky top-0 z-40 bg-gradient-to-r from-rose-600 via-red-600 to-orange-600 text-white">
        <div className="max-w-5xl mx-auto px-3 py-2.5 flex items-center justify-center gap-2.5 text-[12.5px] sm:text-[14px] font-bold text-center">
          {expired ? (
            <span>Esta oferta expirou.</span>
          ) : (
            <>
              <AlertTriangle className="w-4 h-4 shrink-0 up-blink" />
              <span><span className="hidden sm:inline">Oferta exclusiva desta página. </span>Esta oferta some em</span>
              <Timer dark />
            </>
          )}
        </div>
      </div>

      {/* etapas */}
      <div className="bg-[#0b1222] pt-5">
        <div className="max-w-xl mx-auto px-4 flex items-center justify-between text-[11px] sm:text-[12px] font-bold">
          {[
            ['Pedido confirmado', 'done'],
            ['Oferta única', 'now'],
            ['Seu acesso', 'next'],
          ].map(([t, st], i) => (
            <React.Fragment key={t}>
              {i > 0 && <span className={`flex-1 h-0.5 mx-2 ${st === 'next' ? 'bg-white/15' : 'bg-emerald-400'}`} />}
              <span className={`flex items-center gap-1.5 ${st === 'done' ? 'text-emerald-300' : st === 'now' ? 'text-amber-300' : 'text-slate-500'}`}>
                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${st === 'done' ? 'bg-emerald-400 text-slate-900' : st === 'now' ? 'bg-amber-400 text-slate-900' : 'bg-white/10 text-slate-400'}`}>
                  {st === 'done' ? <Check className="w-3 h-3" /> : i + 1}
                </span>
                {t}
              </span>
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* hero */}
      <section className="relative overflow-hidden bg-[#0b1222] text-white">
        <div className="absolute -top-40 -right-40 w-[520px] h-[520px] rounded-full bg-orange-500/25 blur-3xl" />
        <div className="absolute -bottom-48 -left-40 w-[480px] h-[480px] rounded-full bg-rose-500/15 blur-3xl" />
        <div className="relative max-w-3xl mx-auto px-4 pt-8 pb-12 sm:pt-12 sm:pb-16 text-center">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-400 text-slate-900 text-[12px] sm:text-[13px] font-extrabold uppercase tracking-wide">
            Espere! Não feche esta página
          </span>
          <h1 className="text-[30px] sm:text-[48px] font-extrabold tracking-tight leading-[1.07] mt-5">
            Você já tem a impressora 3D. Agora falta o que faz ela{' '}
            <span className="bg-gradient-to-r from-amber-200 via-amber-300 to-orange-400 bg-clip-text text-transparent">colocar dinheiro no seu bolso</span>.
          </h1>
          <p className="text-[16px] sm:text-[18px] text-slate-300 mt-4 max-w-2xl mx-auto">
            Seu pedido está confirmado. Antes de ir, liberamos para você, <b className="text-white">só nesta página e só por {OFFER_MINUTES} minutos</b>, o passo a passo completo para vender suas peças 3D todos os dias no Mercado Livre e na Shopee.
          </p>
          <div className="mt-7 rounded-[22px] overflow-hidden ring-1 ring-white/10 shadow-2xl text-left">
            <MotionVideo scenes={vslScenes(price)} title="Assista antes de decidir (1 min e meio)" poster={<StoreScene className="absolute inset-0 w-full h-full opacity-30" />} />
          </div>
        </div>
      </section>

      {/* oferta 1 */}
      <section className="px-4 py-10 sm:py-12 bg-gradient-to-b from-amber-50 to-white border-b border-amber-100">
        <div className="max-w-xl mx-auto text-center">
          <div className="text-[13px] font-extrabold text-orange-600 uppercase tracking-[0.14em]">Método Mercado Livre e Shopee 3D</div>
          <div className="mt-2 text-[15px] text-slate-500">Acesso vitalício a tudo por</div>
          <div className="text-[54px] sm:text-[64px] font-extrabold tracking-tight leading-none text-slate-900 mt-1">{price}</div>
          <div className="text-[13.5px] text-slate-500 mt-1.5 mb-6">pagamento único, sem mensalidade</div>
          <Cta />
          <Decline />
        </div>
      </section>

      {/* dores */}
      <section className="max-w-3xl mx-auto px-4 py-14 sm:py-16">
        <h2 className="text-[26px] sm:text-[36px] font-extrabold tracking-tight leading-tight text-center">Seja sincero com você mesmo…</h2>
        <p className="text-slate-500 mt-2 text-[16px] text-center">Quantas dessas frases descrevem você hoje?</p>
        <div className="mt-8 grid sm:grid-cols-2 gap-3">
          {PAINS.map((t) => (
            <div key={t} className="flex items-start gap-3 rounded-2xl bg-rose-50/70 border border-rose-100 p-4">
              <span className="w-7 h-7 rounded-full bg-rose-500 text-white flex items-center justify-center shrink-0">
                <XIcon className="w-4 h-4" />
              </span>
              <span className="text-[15px] font-semibold text-slate-700 leading-snug">{t}</span>
            </div>
          ))}
        </div>
        <p className="mt-8 text-[17px] sm:text-[19px] text-center text-slate-700 leading-relaxed">
          Se você marcou <b>pelo menos uma</b>, o problema não é a sua impressora e nem a sua peça.{' '}
          <b className="text-slate-900">O que falta é método.</b>
        </p>
      </section>

      {/* custo de não saber */}
      <section className="bg-[#0b1222] text-white py-14 sm:py-16 px-4">
        <div className="max-w-3xl mx-auto">
          <div className="text-center">
            <span className="text-[12px] font-extrabold tracking-[0.18em] text-rose-300 uppercase">O erro que quase todo iniciante comete</span>
            <h2 className="text-[26px] sm:text-[36px] font-extrabold tracking-tight leading-tight mt-2">Você pode estar pagando para trabalhar e nem saber</h2>
          </div>
          <div className="mt-8 rounded-[24px] bg-white/[0.06] border border-white/10 p-5 sm:p-7">
            <div className="text-[14px] text-slate-300">Exemplo real com as taxas da Shopee (dezembro de 2026):</div>
            <div className="mt-4 space-y-2.5 text-[15px] sm:text-[16px]">
              {[
                ['Chaveiro vendido por', 'R$ 19,90', ''],
                ['Comissão de 20%', '- R$ 3,98', 'text-rose-300'],
                ['Taxa fixa por item', '- R$ 4,50', 'text-rose-300'],
              ].map(([a, b, c]) => (
                <div key={a} className="flex justify-between gap-4 border-b border-white/10 pb-2.5">
                  <span className="text-slate-300">{a}</span>
                  <span className={`font-extrabold tabular-nums whitespace-nowrap ${c}`}>{b}</span>
                </div>
              ))}
              <div className="flex justify-between gap-4 pt-1">
                <span className="font-bold">Sobra para você (antes do filamento, embalagem e energia)</span>
                <span className="font-extrabold text-amber-300 tabular-nums whitespace-nowrap">R$ 11,42</span>
              </div>
            </div>
            <div className="mt-5 rounded-2xl bg-rose-500/15 border border-rose-400/30 p-4 text-[15px] text-rose-100 leading-relaxed">
              <b className="text-white">42,6% do preço vai embora só em taxa.</b> Quem não coloca isso na conta vende, trabalha, embala… e no fim do mês descobre que não ganhou nada.
            </div>
          </div>
          <p className="mt-8 text-center text-[16px] sm:text-[17px] text-slate-300 leading-relaxed">
            No método você aprende a precificar certo em cada plataforma e recebe a <b className="text-white">calculadora pronta</b>, que faz essa conta por você em segundos. Um único preço corrigido já pode pagar o curso.
          </p>
        </div>
      </section>

      {/* o que recebe */}
      <section className="bg-[#f4f6fa] py-14 sm:py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="text-center">
            <span className="text-[12px] font-extrabold tracking-[0.18em] text-orange-500 uppercase">Tudo o que você recebe hoje</span>
            <h2 className="text-[26px] sm:text-[36px] font-extrabold tracking-tight leading-tight mt-2">
              {MODULES.length} módulos, {ALL_LESSONS.length} videoaulas e 6 ferramentas
            </h2>
          </div>
          <div className="mt-8 grid sm:grid-cols-2 gap-3">
            {MODULES.map((m) => {
              const Icon = ICONS[m.icon];
              return (
                <div key={m.id} className="rounded-2xl bg-white border border-slate-200/70 p-4 flex gap-3.5 items-center">
                  <span className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 text-white" style={{ background: `linear-gradient(135deg, ${m.color}, ${m.color}bb)` }}>
                    <Icon className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11px] font-extrabold uppercase tracking-wider" style={{ color: m.color }}>
                      Módulo {m.n}
                    </div>
                    <div className="text-[15px] font-extrabold leading-tight">{m.title}</div>
                    <div className="text-[12.5px] text-slate-500 leading-snug mt-0.5">{m.promise}</div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-8 rounded-[24px] bg-white border border-slate-200/70 p-5 sm:p-7">
            <div className="text-[18px] font-extrabold text-center">+ 6 ferramentas prontas para usar</div>
            <div className="mt-5 grid sm:grid-cols-2 gap-4">
              {TOOLS.map((t) => (
                <div key={t.title} className="flex gap-3">
                  <span className="w-9 h-9 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                    <t.icon className="w-[18px] h-[18px]" />
                  </span>
                  <div>
                    <div className="text-[14.5px] font-extrabold">{t.title}</div>
                    <div className="text-[13px] text-slate-500 leading-snug">{t.text}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-[13.5px] font-bold text-slate-600">
            <span className="flex items-center gap-1.5"><Zap className="w-4 h-4 text-amber-500" /> Acesso imediato</span>
            <span className="flex items-center gap-1.5"><InfinityIcon className="w-4 h-4 text-amber-500" /> Vitalício, com atualizações</span>
            <span className="flex items-center gap-1.5"><Check className="w-4 h-4 text-amber-500" /> Celular e computador</span>
          </div>
        </div>
      </section>

      {/* faça as contas */}
      <section className="max-w-3xl mx-auto px-4 py-14 sm:py-16 text-center">
        <h2 className="text-[26px] sm:text-[36px] font-extrabold tracking-tight leading-tight">Faça as contas com calma</h2>
        <div className="mt-8 grid grid-cols-3 gap-2 sm:gap-4 items-center">
          {[
            ['3', 'vendas por dia'],
            ['R$ 12', 'de lucro em cada'],
            ['R$ 1.080', 'por mês'],
          ].map(([n, l], i) => (
            <div key={l} className={`rounded-2xl p-3 sm:p-5 ${i === 2 ? 'bg-emerald-500 text-white' : 'bg-slate-100'}`}>
              <div className="text-[22px] sm:text-[34px] font-extrabold leading-none">{n}</div>
              <div className={`text-[11.5px] sm:text-[13px] font-semibold mt-1.5 ${i === 2 ? 'text-emerald-50' : 'text-slate-500'}`}>{l}</div>
            </div>
          ))}
        </div>
        <p className="mt-6 text-[16px] sm:text-[17px] text-slate-600 leading-relaxed">
          Com a impressora que <b className="text-slate-900">você já tem</b>. Perto disso, {price} uma única vez é o investimento mais barato que você vai fazer na sua impressão 3D.
        </p>
        <p className="mt-3 text-[12px] text-slate-400">Exemplo ilustrativo para mostrar a conta. Não é promessa de ganho: o resultado depende do seu produto, dedicação e mercado.</p>
      </section>

      {/* por que agora */}
      <section className="px-4 pb-14 sm:pb-16">
        <div className="max-w-3xl mx-auto rounded-[26px] bg-gradient-to-br from-rose-600 to-orange-600 text-white p-6 sm:p-9 text-center">
          <Clock className="w-9 h-9 mx-auto opacity-90" />
          <h2 className="text-[24px] sm:text-[32px] font-extrabold tracking-tight leading-tight mt-3">Por que só nesta página?</h2>
          <p className="text-[15.5px] sm:text-[17px] text-white/90 mt-3 leading-relaxed">
            Esta oferta é para quem acabou de comprar na Central 3D e aparece <b className="text-white">uma única vez</b>. Quando o contador zerar, ela sai do ar e esta página não mostra mais o botão de compra.
          </p>
          {!expired && (
            <div className="mt-5 inline-flex items-center gap-2 text-[15px] font-bold">
              Tempo restante: <Timer dark />
            </div>
          )}
        </div>
      </section>

      {/* garantia */}
      <section className="max-w-3xl mx-auto px-4 pb-14 sm:pb-16">
        <div className="rounded-[26px] border-2 border-emerald-200 bg-emerald-50 p-6 sm:p-8 grid sm:grid-cols-[auto_1fr] gap-5 items-center text-center sm:text-left">
          <span className="w-20 h-20 rounded-full bg-emerald-500 text-white flex flex-col items-center justify-center mx-auto shadow-lg">
            <ShieldCheck className="w-8 h-8" />
            <span className="text-[10px] font-extrabold mt-0.5">7 DIAS</span>
          </span>
          <div>
            <div className="text-[20px] font-extrabold text-emerald-900">Risco zero para você</div>
            <p className="text-[15px] text-emerald-900/80 mt-1.5 leading-relaxed">
              Entre, assista às aulas e use as ferramentas. Se em até 7 dias achar que não é para você, pede o reembolso pela plataforma de pagamento e recebe <b>100% do valor</b>. Sem perguntas.
            </p>
          </div>
        </div>
      </section>

      {/* faq */}
      <section className="max-w-3xl mx-auto px-4 pb-14">
        <h2 className="text-[24px] sm:text-[30px] font-extrabold tracking-tight text-center">Perguntas rápidas</h2>
        <div className="mt-6 space-y-3">
          {FAQ.map(([q, a]) => (
            <div key={q} className="rounded-2xl border border-slate-200 p-5">
              <div className="text-[15.5px] font-extrabold">{q}</div>
              <p className="text-[14px] text-slate-600 mt-1.5 leading-relaxed">{a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* oferta final */}
      <section className="px-4 pb-14">
        <div className="max-w-xl mx-auto text-center rounded-[28px] bg-[#0b1222] text-white p-6 sm:p-9 relative overflow-hidden">
          <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-orange-500/25 blur-3xl" />
          <div className="relative">
            <h2 className="text-[24px] sm:text-[30px] font-extrabold tracking-tight leading-tight">A decisão é agora</h2>
            <p className="text-[15px] text-slate-300 mt-2">Daqui a alguns minutos esta oportunidade não estará mais aqui.</p>
            <div className="text-[52px] font-extrabold tracking-tight leading-none mt-5 text-amber-300">{price}</div>
            <div className="text-[13px] text-slate-400 mt-1 mb-6">pagamento único • acesso vitalício</div>
            <Cta label="QUERO O MÉTODO AGORA" />
          </div>
        </div>
        <Decline />
      </section>

      <footer className="border-t border-slate-100 py-8 px-4 text-center text-[11.5px] text-slate-400 max-w-3xl mx-auto leading-relaxed">
        Central 3D • Método Mercado Livre e Shopee 3D. Mercado Livre e Shopee são marcas de seus respectivos donos; este curso é independente e não tem ligação com essas empresas. Os resultados variam de pessoa para pessoa e não há garantia de ganhos.
      </footer>

      {/* barra fixa no celular */}
      {!expired && (
        <div className={`fixed inset-x-0 bottom-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 px-3 py-2.5 transition-transform ${showBar ? 'translate-y-0' : 'translate-y-full'}`}>
          <div className="max-w-xl mx-auto flex items-center gap-3">
            <div className="leading-tight">
              <div className="text-[18px] font-extrabold">{price}</div>
              <div className="text-[11px] text-rose-600 font-bold flex items-center gap-1">
                <Clock className="w-3 h-3" /> {mm}:{ss}
              </div>
            </div>
            <a href={url} target="_blank" rel="noopener noreferrer" className="flex-1 h-12 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 text-white font-extrabold text-[15px] flex items-center justify-center gap-1.5">
              Quero o método <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
};

export default UpsellPage;
