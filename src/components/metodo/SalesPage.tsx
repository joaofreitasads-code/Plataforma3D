import React, { useEffect, useState } from 'react';
import {
  Check, ChevronDown, ShieldCheck, Zap, Infinity as InfinityIcon, Smartphone, Calculator, Type, FileText, MessageSquare, Lightbulb, ListChecks, Star, ArrowRight, Lock, X as XIcon,
  Rocket, Store, ShoppingBag, Search, Camera, Package, TrendingUp,
} from 'lucide-react';
import { ALL_LESSONS, MODULES, TOTAL_MINUTES, type Module } from './content';
import { StoreScene } from './Scenes';
import { VideoEmbed } from './Video';
import { MotionVideo, vslScenes } from './MotionVideo';
import { DIGITAL_PRODUCTS } from '../../data/digitalProducts';

/** Link do vídeo de vendas (YouTube, Vimeo, Drive ou .mp4). Vazio = mostra a ilustração. */
export const SALES_VIDEO = '';

const ICONS: Record<Module['icon'], typeof Rocket> = { rocket: Rocket, shield: ShieldCheck, store: Store, bag: ShoppingBag, search: Search, calc: Calculator, camera: Camera, box: Package, trend: TrendingUp };

const FAQ: Array<[string, string]> = [
  ['Preciso ter CNPJ para começar?', 'Não. Dá para começar com CPF nas duas plataformas. No módulo 1 você aprende quando vale a pena abrir o MEI e como emitir nota fiscal.'],
  ['Serve para quem ainda não vendeu nada?', 'Sim. O método começa do zero: criar as contas, escolher os primeiros produtos e publicar os primeiros anúncios, passo a passo.'],
  ['Preciso de uma impressora específica?', 'Não. Qualquer impressora 3D FDM funciona. O método ensina a escolher produtos que combinam com o que a sua impressora faz bem.'],
  ['Como recebo o acesso?', 'Logo depois do pagamento aprovado, o link de acesso chega no seu e-mail. É só abrir no celular ou no computador e salvar nos favoritos.'],
  ['O acesso expira?', 'Não. O pagamento é único e o acesso é vitalício, incluindo as atualizações do conteúdo.'],
  ['E se eu não gostar?', 'Você tem 7 dias de garantia. Se não gostar por qualquer motivo, pede o reembolso pela plataforma de pagamento e recebe 100% do valor.'],
];

const TOOLS = [
  { icon: Calculator, title: 'Calculadora de preço', text: 'Lucro real no Mercado Livre (Clássico e Premium) e na Shopee, com as taxas atualizadas e o preço ideal para a sua margem.', color: '#06b6d4' },
  { icon: Type, title: 'Gerador de títulos', text: 'Títulos com as palavras que o cliente digita, já no limite de caracteres de cada plataforma.', color: '#ec4899' },
  { icon: FileText, title: 'Gerador de descrição', text: 'Descrição completa e organizada em 1 minuto, pronta para colar no anúncio.', color: '#8b5cf6' },
  { icon: MessageSquare, title: 'Respostas prontas', text: 'Mensagens para perguntas, pedidos, atrasos e problemas. Atenda rápido e proteja sua reputação.', color: '#10b981' },
  { icon: Lightbulb, title: '60 ideias de produtos', text: 'Produtos que vendem bem em 3D, separados por nicho, para você começar a pesquisa.', color: '#f59e0b' },
  { icon: ListChecks, title: 'Checklist de lançamento', text: 'Tudo o que precisa estar pronto antes e depois de publicar, com o seu progresso salvo.', color: '#ef4444' },
];

const SalesPage: React.FC = () => {
  const product = DIGITAL_PRODUCTS.find((p) => p.id === 'metodo');
  const url = product?.checkoutUrl || '';
  const price = product?.price || 'R$ 197';
  const [faq, setFaq] = useState<number | null>(0);
  const hours = `${Math.floor(TOTAL_MINUTES / 60)}h${String(TOTAL_MINUTES % 60).padStart(2, '0')}`;

  useEffect(() => {
    document.title = 'Método Mercado Livre e Shopee 3D - Venda suas peças impressas em 3D';
    document.body.style.background = '#ffffff';
  }, []);

  const Cta: React.FC<{ big?: boolean; className?: string }> = ({ big, className = '' }) =>
    url ? (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-300 via-amber-400 to-orange-500 text-slate-900 font-extrabold shadow-[0_18px_40px_-14px_rgba(249,115,22,0.85)] hover:brightness-105 hover:-translate-y-0.5 transition ${big ? 'h-16 px-10 text-[17px]' : 'px-7 text-[15px] py-3.5'} ${className}`}
      >
        Quero o método por {price} <ArrowRight className="w-5 h-5" />
      </a>
    ) : (
      <span className={`inline-flex items-center justify-center gap-2 rounded-full bg-slate-200 text-slate-600 font-extrabold ${big ? 'h-16 px-10 text-[16px]' : 'px-7 py-3.5 text-[14px]'} ${className}`}>
        <Lock className="w-4 h-4" /> Inscrições abrem em breve
      </span>
    );

  if (window.location.hash === '#render') {
    return (
      <div className="fixed inset-0 bg-[#0b1222]">
        <MotionVideo scenes={vslScenes(price)} bare autoPlay onEnd={() => ((window as unknown as { __mvDone: boolean }).__mvDone = true)} />
      </div>
    );
  }

  return (
    <div className="sp-root bg-white text-slate-900" style={{ fontFamily: 'SPSans, system-ui, sans-serif' }}>
      <style>{`
@font-face{font-family:SPSans;src:url(/fonts/Poppins-Regular.woff2) format('woff2');font-weight:400;font-display:swap}
@font-face{font-family:SPSans;src:url(/fonts/Poppins-SemiBold.woff2) format('woff2');font-weight:500 600;font-display:swap}
@font-face{font-family:SPSans;src:url(/fonts/Poppins-Bold.ttf) format('truetype');font-weight:700 900;font-display:swap}
.sp-root{-webkit-font-smoothing:antialiased}
@keyframes spFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}.sp-float{animation:spFloat 6s ease-in-out infinite}
`}</style>

      {/* topo */}
      <header className="sticky top-0 z-40 bg-[#0b1222]/90 backdrop-blur border-b border-white/5">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-white">
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-300 to-orange-500 flex items-center justify-center">
              <ShoppingBag className="w-5 h-5 text-slate-900" />
            </span>
            <span className="text-[14px] sm:text-[15px] font-extrabold">Método ML & Shopee 3D</span>
          </div>
          {url && (
            <a href={url} target="_blank" rel="noopener noreferrer" className="hidden sm:inline-flex h-10 px-5 rounded-full bg-amber-400 text-slate-900 text-[13px] font-extrabold items-center hover:bg-amber-300">
              Garantir minha vaga
            </a>
          )}
        </div>
      </header>

      {/* hero */}
      <section className="relative overflow-hidden bg-[#0b1222] text-white">
        <div className="absolute -top-40 -right-40 w-[560px] h-[560px] rounded-full bg-orange-500/25 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-[520px] h-[520px] rounded-full bg-amber-400/15 blur-3xl" />
        <div className="relative max-w-6xl mx-auto px-4 pt-12 pb-16 sm:pt-16 sm:pb-24 grid lg:grid-cols-[1.05fr_1fr] gap-10 items-center">
          <div className="space-y-6 text-center lg:text-left">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/10 text-[12px] font-bold text-amber-200">
              <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" /> Para quem tem impressora 3D e quer vender de verdade
            </span>
            <h1 className="text-[34px] sm:text-[52px] font-extrabold tracking-tight leading-[1.04]">
              Transforme sua impressora 3D numa loja que{' '}
              <span className="bg-gradient-to-r from-amber-200 via-amber-300 to-orange-400 bg-clip-text text-transparent">vende todos os dias</span> no Mercado Livre e na Shopee
            </h1>
            <p className="text-[16px] sm:text-[18px] text-slate-300 max-w-xl mx-auto lg:mx-0">
              O passo a passo completo para montar sua loja, escolher os produtos certos, calcular o preço com todas as taxas e criar anúncios que aparecem na busca e vendem.
            </p>
            <div className="flex flex-col sm:flex-row items-center gap-4 justify-center lg:justify-start">
              <Cta big />
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-2 justify-center lg:justify-start text-[12.5px] text-slate-300 font-semibold">
              <span className="flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-amber-300" /> Acesso imediato
              </span>
              <span className="flex items-center gap-1.5">
                <InfinityIcon className="w-4 h-4 text-amber-300" /> Acesso vitalício
              </span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-amber-300" /> 7 dias de garantia
              </span>
            </div>
          </div>
          <div>
            {SALES_VIDEO ? (
              <VideoEmbed url={SALES_VIDEO} title="Conheça o método" />
            ) : (
              <MotionVideo scenes={vslScenes(price)} title="Assista: conheça o método" poster={<StoreScene className="absolute inset-0 w-full h-full opacity-30" />} />
            )}
          </div>
        </div>
      </section>

      {/* números */}
      <section className="border-b border-slate-100">
        <div className="max-w-5xl mx-auto px-4 py-8 grid grid-cols-2 sm:grid-cols-4 gap-6 text-center">
          {[
            [String(MODULES.length), 'módulos'],
            [String(ALL_LESSONS.length), 'aulas práticas'],
            ['6', 'ferramentas prontas'],
            [hours, 'de conteúdo direto ao ponto'],
          ].map(([n, l]) => (
            <div key={l}>
              <div className="text-[30px] sm:text-[36px] font-extrabold text-slate-900 leading-none">{n}</div>
              <div className="text-[12.5px] text-slate-500 font-semibold mt-1.5">{l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* dores */}
      <section className="max-w-6xl mx-auto px-4 py-16 sm:py-20">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-[28px] sm:text-[38px] font-extrabold tracking-tight leading-tight">Você imprime peças lindas… mas elas não vendem?</h2>
          <p className="text-slate-500 mt-3 text-[16px]">Se você se identifica com alguma dessas situações, este método foi feito para você.</p>
        </div>
        <div className="mt-10 grid md:grid-cols-3 gap-5">
          {[
            ['Anúncios que ninguém vê', 'Você publica, mas o anúncio não aparece na busca e as visitas não chegam.'],
            ['Vende e não sobra nada', 'Entre comissão, frete, custo fixo e filamento, o lucro some e você nem percebe.'],
            ['Não sabe o que vender', 'Fica imprimindo o que acha bonito, e não o que as pessoas estão procurando.'],
          ].map(([t, d]) => (
            <div key={t} className="rounded-[26px] bg-rose-50/60 border border-rose-100 p-6">
              <span className="w-10 h-10 rounded-full bg-rose-100 text-rose-500 flex items-center justify-center">
                <XIcon className="w-5 h-5" />
              </span>
              <div className="text-[17px] font-extrabold mt-4">{t}</div>
              <p className="text-[14px] text-slate-600 mt-1.5 leading-relaxed">{d}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 rounded-[26px] bg-emerald-50 border border-emerald-100 p-6 sm:p-8 grid sm:grid-cols-[auto_1fr] gap-5 items-center">
          <span className="w-14 h-14 rounded-2xl bg-emerald-500 text-white flex items-center justify-center mx-auto">
            <Check className="w-7 h-7" />
          </span>
          <p className="text-[16px] sm:text-[17px] text-emerald-900 leading-relaxed text-center sm:text-left">
            <b>A boa notícia:</b> vender impressão 3D nos marketplaces não é sorte. É um método: <b>produto certo + preço certo + anúncio certo + operação no prazo</b>. É exatamente isso que você vai aprender.
          </p>
        </div>
      </section>

      {/* módulos */}
      <section className="bg-[#f4f6fa] py-16 sm:py-20">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center max-w-2xl mx-auto">
            <span className="text-[12px] font-extrabold tracking-[0.18em] text-orange-500 uppercase">O conteúdo</span>
            <h2 className="text-[28px] sm:text-[38px] font-extrabold tracking-tight leading-tight mt-2">Tudo o que você vai aprender</h2>
          </div>
          <div className="mt-10 grid md:grid-cols-2 gap-4">
            {MODULES.map((m) => {
              const Icon = ICONS[m.icon];
              return (
                <div key={m.id} className="rounded-[24px] bg-white border border-slate-200/70 p-5 flex gap-4">
                  <span className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 text-white" style={{ background: `linear-gradient(135deg, ${m.color}, ${m.color}bb)` }}>
                    <Icon className="w-6 h-6" />
                  </span>
                  <div>
                    <div className="text-[11px] font-extrabold text-slate-400 tracking-wider">MÓDULO {m.n}</div>
                    <div className="text-[17px] font-extrabold leading-tight">{m.title}</div>
                    <p className="text-[13.5px] text-slate-500 mt-1">{m.promise}</p>
                    <ul className="mt-2.5 space-y-1">
                      {m.lessons.map((l) => (
                        <li key={l.id} className="text-[13px] text-slate-700 flex gap-2">
                          <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" /> {l.title}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ferramentas */}
      <section className="max-w-6xl mx-auto px-4 py-16 sm:py-20">
        <div className="text-center max-w-2xl mx-auto">
          <span className="text-[12px] font-extrabold tracking-[0.18em] text-orange-500 uppercase">Incluso</span>
          <h2 className="text-[28px] sm:text-[38px] font-extrabold tracking-tight leading-tight mt-2">6 ferramentas para fazer em minutos o que levaria horas</h2>
        </div>
        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {TOOLS.map((t) => (
            <div key={t.title} className="rounded-[26px] border border-slate-200/80 p-6 hover:shadow-[0_24px_50px_-30px_rgba(15,23,42,0.4)] transition">
              <span className="w-12 h-12 rounded-2xl flex items-center justify-center text-white" style={{ background: t.color }}>
                <t.icon className="w-5 h-5" />
              </span>
              <div className="text-[17px] font-extrabold mt-4">{t.title}</div>
              <p className="text-[14px] text-slate-500 mt-1.5 leading-relaxed">{t.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 rounded-[26px] bg-[#0b1222] text-white p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-5">
          <Smartphone className="w-10 h-10 text-amber-300 shrink-0" />
          <p className="text-[15px] text-slate-300 text-center sm:text-left">
            Funciona no <b className="text-white">celular e no computador</b>. Seu progresso e seu checklist ficam salvos, e você estuda no seu ritmo.
          </p>
        </div>
      </section>

      {/* oferta */}
      <section id="oferta" className="relative overflow-hidden bg-[#0b1222] py-16 sm:py-24">
        <div className="absolute inset-x-0 top-0 h-full bg-[radial-gradient(ellipse_at_top,_rgba(251,146,60,0.25),_transparent_60%)]" />
        <div className="relative max-w-xl mx-auto px-4">
          <div className="rounded-[32px] bg-white p-7 sm:p-10 text-center shadow-[0_40px_80px_-30px_rgba(0,0,0,0.6)]">
            <span className="inline-block px-3 py-1 rounded-full bg-orange-50 text-orange-600 text-[12px] font-extrabold">Acesso completo</span>
            <h2 className="text-[26px] sm:text-[32px] font-extrabold tracking-tight mt-3 leading-tight">Método Mercado Livre e Shopee 3D</h2>
            <ul className="mt-6 space-y-2.5 text-left">
              {[
                `${MODULES.length} módulos e ${ALL_LESSONS.length} aulas passo a passo`,
                'Calculadora de preço com as taxas do ML e da Shopee',
                'Gerador de títulos e de descrições',
                'Respostas prontas para clientes',
                '60 ideias de produtos que vendem',
                'Checklist de lançamento interativo',
                'Acesso vitalício e atualizações',
              ].map((t) => (
                <li key={t} className="flex gap-3 text-[14.5px] text-slate-700">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
            <div className="mt-8">
              <div className="text-[13px] text-slate-500 font-semibold">Acesso vitalício por apenas</div>
              <div className="flex items-start justify-center gap-1.5 mt-1">
                <span className="text-[20px] font-extrabold mt-3">12x de R$</span>
                <span className="text-[56px] sm:text-[64px] font-extrabold tracking-tight leading-none">16,41</span>
              </div>
              <div className="text-[13.5px] text-slate-500 mt-2">
                sem juros • ou <b className="text-slate-900">{price}</b> à vista
              </div>
            </div>
            <div className="mt-7">
              <Cta big className="w-full" />
            </div>
            <div className="mt-4 flex items-center justify-center gap-4 text-[12px] text-slate-400 font-semibold">
              <span className="flex items-center gap-1">
                <Lock className="w-3.5 h-3.5" /> Compra segura
              </span>
              <span className="flex items-center gap-1">
                <Zap className="w-3.5 h-3.5" /> Acesso imediato
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* garantia */}
      <section className="max-w-4xl mx-auto px-4 py-16 sm:py-20">
        <div className="rounded-[30px] border-2 border-dashed border-amber-300 bg-amber-50/50 p-7 sm:p-10 grid sm:grid-cols-[auto_1fr] gap-7 items-center">
          <div className="w-28 h-28 mx-auto rounded-full bg-gradient-to-br from-amber-300 to-orange-500 flex flex-col items-center justify-center text-slate-900 shadow-[0_20px_40px_-18px_rgba(249,115,22,0.9)]">
            <span className="text-[38px] font-extrabold leading-none">7</span>
            <span className="text-[11px] font-extrabold uppercase">dias</span>
          </div>
          <div className="text-center sm:text-left">
            <h2 className="text-[24px] sm:text-[28px] font-extrabold leading-tight">Garantia incondicional de 7 dias</h2>
            <p className="text-[15px] text-slate-600 mt-2 leading-relaxed">
              Entre, assista às aulas e use as ferramentas. Se em até 7 dias você achar que não é para você, é só pedir o reembolso pela plataforma de pagamento e devolvemos 100% do valor. Sem perguntas.
            </p>
          </div>
        </div>
      </section>

      {/* faq */}
      <section className="bg-[#f4f6fa] py-16 sm:py-20">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-[28px] sm:text-[36px] font-extrabold tracking-tight text-center">Perguntas frequentes</h2>
          <div className="mt-8 space-y-3">
            {FAQ.map(([q, a], i) => (
              <div key={q} className="rounded-[20px] bg-white border border-slate-200/80 overflow-hidden">
                <button type="button" onClick={() => setFaq(faq === i ? null : i)} className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left" aria-expanded={faq === i}>
                  <span className="text-[15px] font-bold">{q}</span>
                  <ChevronDown className={`w-5 h-5 text-slate-400 shrink-0 transition ${faq === i ? 'rotate-180' : ''}`} />
                </button>
                {faq === i && <p className="px-5 pb-5 -mt-1 text-[14.5px] text-slate-600 leading-relaxed">{a}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* final */}
      <section className="max-w-4xl mx-auto px-4 py-16 sm:py-20 text-center">
        <h2 className="text-[28px] sm:text-[40px] font-extrabold tracking-tight leading-tight">Sua impressora pode estar vendendo enquanto você dorme.</h2>
        <p className="text-slate-500 text-[16px] mt-3">Comece hoje. O primeiro anúncio bem feito já pode estar no ar esta semana.</p>
        <div className="mt-8">
          <Cta big />
        </div>
      </section>

      <footer className="border-t border-slate-100 py-8 px-4 text-center text-[11.5px] text-slate-400 space-y-1.5">
        <p>Central 3D • Método Mercado Livre e Shopee 3D</p>
        <p className="max-w-2xl mx-auto">
          Mercado Livre e Shopee são marcas registradas de seus respectivos donos. Este curso é independente e não tem vínculo com essas empresas. Os resultados dependem da dedicação de cada aluno e
          não são garantidos.
        </p>
      </footer>
    </div>
  );
};

export default SalesPage;
