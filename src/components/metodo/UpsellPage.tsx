import React, { useEffect, useState } from "react";
import {
  Check,
  ShieldCheck,
  Zap,
  Infinity as InfinityIcon,
  ArrowRight,
  X as XIcon,
  AlertTriangle,
  Clock,
  Play,
  Lock,
  CheckCircle2,
  Sparkles,
  ChevronDown,
  Rocket,
  Store,
  ShoppingBag,
  Search,
  Camera,
  Package,
  TrendingUp,
  Calculator,
  PlayCircle,
  Smartphone,
  BadgeCheck,
} from "lucide-react";
import { ALL_LESSONS, MODULES, type Module } from "./content";
import { MotionVideo, vslScenes } from "./MotionVideo";
import { DIGITAL_PRODUCTS } from "../../data/digitalProducts";
import {
  FX_CSS,
  Reveal,
  WordReveal,
  useScrollProgress,
  Tilt,
  LoopVideo,
  CountUp,
  GlowFrame,
  Laptop,
  Phone,
} from "./UpsellFx";

/** Tempo da oferta, contado a partir da primeira visita a esta página (no aparelho). */
const OFFER_MINUTES = 15;
const START_KEY = "metodo-upsell-start";
const A = "/upsell";
/** Parcelamento mostrado na página. */
const INSTALLMENTS = 12;
const INSTALLMENT_VALUE = "19,78";

/* Downsell "última chance" (/metodo-ultima-chance) */
const DOWNSELL_MINUTES = 10;
const DOWNSELL_KEY = "metodo-downsell-start";
const DOWNSELL_PRICE = "R$ 97";
/** Link de checkout do Método por R$ 97. Vazio = botão aguardando o link. */
const DOWNSELL_CHECKOUT = "https://appdigitalhub.com.br/c/78916A54";
/** Parcelamento do downsell, ex.: "12x de R$ 9,74". Vazio = não mostra parcelas. */
const DOWNSELL_INSTALLMENTS = "";
const DOWNSELL_URL = "/metodo-ultima-chance";

const ICONS: Record<Module["icon"], typeof Rocket> = {
  rocket: Rocket,
  shield: ShieldCheck,
  store: Store,
  bag: ShoppingBag,
  search: Search,
  calc: Calculator,
  camera: Camera,
  box: Package,
  trend: TrendingUp,
};

const PAINS = [
  "A impressora fica parada boa parte da semana",
  "Você publica um anúncio e ele simplesmente não aparece",
  "Vende, mas no fim do mês não sabe se teve lucro",
  "Não sabe que peça imprimir para vender",
  "Tem medo de vender e tomar reclamação ou multa",
  "Vê gente vendendo peça 3D todo dia e não entende como",
];

const BENEFITS = [
  {
    n: "01",
    clip: "produto",
    color: "#8b5cf6",
    title: "Saiba exatamente o que imprimir para vender",
    text: "Pare de imprimir o que você acha bonito. Use a própria busca das plataformas para descobrir, em 15 minutos, o que as pessoas já estão procurando e comprando.",
    bullets: [
      "Pesquisa de demanda passo a passo",
      "Como validar antes de gastar filamento",
      "60 ideias de produtos para começar",
    ],
  },
  {
    n: "02",
    clip: "preco",
    color: "#10b981",
    title: "Preço com lucro de verdade, em cada venda",
    text: "Comissão, taxa fixa, frete, filamento, energia e embalagem: tudo na conta. Você vê o lucro real no Mercado Livre e na Shopee antes de publicar.",
    bullets: [
      "Calculadora com as taxas das duas plataformas",
      "Preço ideal para a margem que você quer",
      "Estratégias de preço que vendem",
    ],
  },
  {
    n: "03",
    clip: "anuncio",
    color: "#ec4899",
    title: "Anúncios que aparecem na busca e convencem",
    text: "O título com as palavras que o cliente digita, fotos profissionais feitas com o celular e uma descrição que tira as dúvidas antes da pergunta.",
    bullets: [
      "Fórmula do título que aparece",
      "Gerador de títulos e de descrições",
      "Fotos que vendem, sem estúdio",
    ],
  },
  {
    n: "04",
    clip: "operacao",
    color: "#06b6d4",
    title: "Uma operação leve, no prazo e sem dor de cabeça",
    text: "Produção em lote, estoque mínimo, embalagem que protege e atendimento rápido. Reputação verde e cliente voltando para comprar de novo.",
    bullets: [
      "Rotina de produção e envio",
      "Respostas prontas para clientes",
      "Checklist completo de lançamento",
    ],
  },
];

const SHOTS = [
  ["app-calc", "Calculadora de preço", "Lucro real no ML e na Shopee"],
  ["app-titulos", "Gerador de títulos", "Títulos que aparecem na busca"],
  ["app-checklist", "Checklist de lançamento", "Nada fica para trás"],
  ["app-ideias", "60 ideias de produtos", "Por onde começar"],
  ["app-respostas", "Respostas prontas", "Atendimento em segundos"],
  ["app-aula", "Videoaulas + material", "24 aulas passo a passo"],
];

const FAQ: Array<[string, string]> = [
  [
    "Isso é diferente do que eu acabei de comprar?",
    "Sim. O que você comprou continua igual e o acesso chega no seu e-mail. O Método é um curso completo à parte, focado em vender no Mercado Livre e na Shopee.",
  ],
  [
    "Preciso de CNPJ ou experiência?",
    "Não. O método começa do zero, com CPF, e mostra quando vale abrir o MEI. Serve para qualquer impressora 3D FDM.",
  ],
  [
    "Como recebo o acesso?",
    "Logo depois do pagamento aprovado, o link chega no seu e-mail. Funciona no celular e no computador, e o acesso é vitalício.",
  ],
  [
    "E se eu não gostar?",
    "Você tem 7 dias de garantia. Pede o reembolso pela plataforma de pagamento e recebe 100% do valor.",
  ],
];

function useCountdown(enabled: boolean, key: string, minutes: number) {
  const [left, setLeft] = useState(() => {
    if (!enabled) return 0;
    let start = Date.now();
    try {
      const saved = Number(localStorage.getItem(key));
      if (saved && saved <= Date.now()) start = saved;
      else localStorage.setItem(key, String(start));
    } catch {
      /* sem armazenamento: conta a partir de agora */
    }
    return Math.max(0, start + minutes * 60000 - Date.now());
  });
  useEffect(() => {
    if (left <= 0) return;
    const id = window.setInterval(
      () => setLeft((l) => Math.max(0, l - 1000)),
      1000,
    );
    return () => window.clearInterval(id);
  }, [left <= 0]); // eslint-disable-line react-hooks/exhaustive-deps
  const m = Math.floor(left / 60000);
  const s = Math.floor((left % 60000) / 1000);
  return {
    left,
    mm: String(m).padStart(2, "0"),
    ss: String(s).padStart(2, "0"),
  };
}

const Eyebrow: React.FC<{ children: React.ReactNode; color?: string }> = ({
  children,
  color = "text-amber-300",
}) => (
  <div
    className={`inline-flex items-center gap-2 text-[11.5px] sm:text-[12px] font-extrabold tracking-[0.22em] uppercase ${color}`}
  >
    <span className="w-6 h-px bg-current opacity-60" />
    {children}
    <span className="w-6 h-px bg-current opacity-60" />
  </div>
);

/**
 * Página do Método. mode 'upsell' (/metodo-oferta): logo depois de uma compra, com contador.
 * mode 'sales' (/metodo-ml-shopee): a mesma página, sem contador nem avisos de pedido.
 * mode 'downsell' (/metodo-ultima-chance): última chance com R$ 100 de desconto por 10 minutos;
 * quando o contador zera, o preço volta ao normal na mesma página.
 */
const UpsellPage: React.FC<{ mode?: "upsell" | "sales" | "downsell" }> = ({
  mode = "upsell",
}) => {
  const upsell = mode === "upsell";
  const down = mode === "downsell";
  const timed = upsell || down;
  const product = DIGITAL_PRODUCTS.find((p) => p.id === "metodo");
  const fullPrice = product?.price || "R$ 197";
  const { left, mm, ss } = useCountdown(
    timed,
    down ? DOWNSELL_KEY : START_KEY,
    down ? DOWNSELL_MINUTES : OFFER_MINUTES,
  );
  const expired = left <= 0;
  /** Contador rodando: mostra a urgência. Depois que zera, a compra continua na mesma página. */
  const urgent = timed && !expired;
  /** Desconto de última chance valendo. */
  const deal = down && !expired;
  const url = deal ? DOWNSELL_CHECKOUT : product?.checkoutUrl || "";
  const price = deal ? DOWNSELL_PRICE : fullPrice;
  const inst = deal
    ? DOWNSELL_INSTALLMENTS
    : `${INSTALLMENTS}x de R$ ${INSTALLMENT_VALUE}`;
  const ctaSub = deal
    ? `De ${fullPrice} por apenas ${price}${inst ? ` ou ${inst}` : " à vista"}`
    : `${inst} no cartão ou ${price} à vista`;
  const [declined, setDeclined] = useState(false);
  const [showBar, setShowBar] = useState(false);
  const [vsl, setVsl] = useState(false);
  const [faq, setFaq] = useState<number | null>(0);
  const [lapRef, lap] = useScrollProgress<HTMLDivElement>();

  useEffect(() => {
    document.title = down
      ? "Última chance - Método Mercado Livre e Shopee 3D por R$ 97"
      : upsell
        ? "Oferta exclusiva - Método Mercado Livre e Shopee 3D"
        : "Método Mercado Livre e Shopee 3D - Venda suas peças impressas em 3D";
    document.body.style.background = "#05070d";
    const on = () => setShowBar(window.scrollY > 900);
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  if (window.location.hash === "#render") {
    return (
      <div className="fixed inset-0 bg-[#0b1222]">
        <MotionVideo
          scenes={vslScenes(price)}
          bare
          autoPlay
          onEnd={() =>
            ((window as unknown as { __mvDone: boolean }).__mvDone = true)
          }
        />
      </div>
    );
  }

  const Timer: React.FC<{ big?: boolean }> = ({ big }) => (
    <span className="inline-flex items-center gap-1 tabular-nums">
      {[mm, ss].map((v, i) => (
        <React.Fragment key={i}>
          {i === 1 && (
            <span
              className={`font-extrabold ${big ? "text-[34px] text-white/60" : "text-white/70"}`}
            >
              :
            </span>
          )}
          <span
            className={`text-center font-extrabold rounded-lg ${
              big
                ? "min-w-[72px] text-[44px] leading-none py-3 bg-gradient-to-b from-white/15 to-white/5 ring-1 ring-white/15 shadow-[inset_0_-14px_20px_-14px_rgba(0,0,0,.6)]"
                : "min-w-[2.1em] px-1 py-0.5 bg-white/15"
            }`}
          >
            {v}
          </span>
        </React.Fragment>
      ))}
    </span>
  );

  const Cta: React.FC<{ label?: string; className?: string }> = ({
    label = "SIM! QUERO VENDER TODOS OS DIAS",
    className = "",
  }) => (
    <div className={`w-full max-w-xl mx-auto ${className}`}>
      {!url ? (
        <div className="flex flex-col items-center justify-center w-full rounded-2xl bg-white/10 ring-1 ring-white/15 text-white/80 px-6 py-4">
          <span className="flex items-center gap-2 text-[16px] font-extrabold">
            <Lock className="w-4 h-4" /> Link de pagamento em configuração
          </span>
          <span className="text-[12.5px] text-white/60 mt-0.5">{ctaSub}</span>
        </div>
      ) : (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="fx-pulse fx-shine group flex flex-col items-center justify-center w-full rounded-2xl bg-gradient-to-b from-emerald-400 via-emerald-500 to-emerald-700 text-white px-6 py-4 ring-1 ring-emerald-300/50"
        >
          <span className="relative flex items-center gap-2 text-[17px] sm:text-[21px] font-extrabold tracking-tight text-center">
            {label}{" "}
            <ArrowRight className="w-5 h-5 shrink-0 group-hover:translate-x-1 transition-transform" />
          </span>
          <span className="relative text-[12.5px] font-semibold text-emerald-50/90 mt-0.5">
            {ctaSub}
          </span>
        </a>
      )}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 mt-3 text-[12px] font-semibold text-slate-400">
        <span className="flex items-center gap-1">
          <Lock className="w-3.5 h-3.5" /> Compra segura
        </span>
        <span className="flex items-center gap-1">
          <ShieldCheck className="w-3.5 h-3.5" /> 7 dias de garantia
        </span>
        <span className="flex items-center gap-1">
          <InfinityIcon className="w-3.5 h-3.5" /> Acesso vitalício
        </span>
      </div>
    </div>
  );

  const PriceBlock: React.FC<{ small?: boolean }> = ({ small }) =>
    deal ? (
      <div className="text-center">
        <div className="text-[14px] text-slate-400">
          De{" "}
          <s className="text-slate-300 decoration-rose-500 decoration-2">
            {fullPrice}
          </s>{" "}
          por apenas
        </div>
        <div className="flex items-start justify-center gap-1 mt-1 fx-glow-text">
          <span
            className={`font-extrabold text-amber-300 ${small ? "text-[22px] mt-3" : "text-[26px] sm:text-[30px] mt-4"}`}
          >
            R$
          </span>
          <span
            className={`font-extrabold leading-none tracking-tight bg-gradient-to-b from-white to-amber-200 bg-clip-text text-transparent ${small ? "text-[72px] sm:text-[86px]" : "text-[92px] sm:text-[116px]"}`}
          >
            {price.replace(/[^\d,]/g, "")}
          </span>
        </div>
        <div className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-rose-500 text-white text-[13px] font-extrabold shadow-[0_0_24px_rgba(244,63,94,.6)]">
          Você economiza R$ 100
        </div>
        <div className="text-[13.5px] text-slate-400 mt-2">
          {inst ? `ou ${inst} • ` : ""}pagamento único, acesso vitalício
        </div>
      </div>
    ) : (
      <div className="text-center">
        <div className="text-[14px] text-slate-400">
          Acesso vitalício a tudo por apenas
        </div>
        <div className="flex items-start justify-center gap-1.5 mt-1 fx-glow-text">
          <span
            className={`font-extrabold text-amber-300 ${small ? "text-[18px] sm:text-[24px] mt-3 sm:mt-4" : "text-[20px] sm:text-[26px] mt-4 sm:mt-6"}`}
          >
            {INSTALLMENTS}x de R$
          </span>
          <span
            className={`font-extrabold leading-none tracking-tight bg-gradient-to-b from-white to-amber-200 bg-clip-text text-transparent ${small ? "text-[60px] sm:text-[76px]" : "text-[78px] sm:text-[100px]"}`}
          >
            {INSTALLMENT_VALUE}
          </span>
        </div>
        <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 ring-1 ring-emerald-400/40 text-emerald-300 text-[13px] font-extrabold">
          <Check className="w-3.5 h-3.5" /> PARCELADO NO CARTÃO
        </div>
        <div className="text-[13.5px] text-slate-400 mt-2">
          ou <b className="text-white">{price}</b> à vista • pagamento único,
          sem mensalidade
        </div>
      </div>
    );

  const Decline: React.FC = () =>
    declined ? (
      <div className="max-w-xl mx-auto mt-6 rounded-2xl bg-white/5 ring-1 ring-white/10 p-5 text-center text-[14px] text-slate-300">
        <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto mb-1.5" />
        Tudo certo! O acesso da sua compra chega no seu e-mail. Pode fechar esta
        página.
      </div>
    ) : (
      <button
        type="button"
        onClick={() =>
          upsell ? window.location.assign(DOWNSELL_URL) : setDeclined(true)
        }
        className="block mx-auto mt-6 text-[13px] text-slate-500 underline underline-offset-4 hover:text-slate-300 max-w-md text-center"
      >
        {deal
          ? `Não, obrigado. Prefiro perder o desconto de R$ 100.`
          : "Não, obrigado. Prefiro continuar tentando sozinho, sem saber se estou tendo lucro."}
      </button>
    );

  const mods = MODULES.map((m) => m.title);

  return (
    <div
      className="up-root relative bg-[#05070d] text-white pb-24 overflow-x-clip"
      style={{ fontFamily: "SPSans, system-ui, sans-serif" }}
    >
      <style>{`
@font-face{font-family:SPSans;src:url(/fonts/Poppins-Regular.woff2) format('woff2');font-weight:400;font-display:swap}
@font-face{font-family:SPSans;src:url(/fonts/Poppins-SemiBold.woff2) format('woff2');font-weight:500 600;font-display:swap}
@font-face{font-family:SPSans;src:url(/fonts/Poppins-Bold.ttf) format('truetype');font-weight:700 900;font-display:swap}
.up-root{-webkit-font-smoothing:antialiased}
${FX_CSS}
`}</style>
      <div className="fx-grain" aria-hidden />

      {/* barra de urgência */}
      {timed && (
        <div className="sticky top-0 z-50 bg-gradient-to-r from-rose-600 via-red-600 to-orange-600 text-white shadow-[0_10px_30px_-10px_rgba(225,29,72,.7)]">
          <div className="max-w-5xl mx-auto px-3 py-2.5 flex items-center justify-center gap-2.5 text-[12.5px] sm:text-[14px] font-bold text-center">
            {expired ? (
              <span>
                {down
                  ? "O desconto acabou. Você ainda pode garantir pelo valor normal aqui embaixo."
                  : "O tempo acabou, mas você ainda pode garantir seu acesso aqui embaixo."}
              </span>
            ) : (
              <>
                <AlertTriangle className="w-4 h-4 shrink-0 fx-blink" />
                <span>
                  {down ? (
                    <>
                      <span className="hidden sm:inline">Última chance: </span>
                      R$ 100 de desconto acaba em
                    </>
                  ) : (
                    <>
                      <span className="hidden sm:inline">
                        Oferta exclusiva desta página.{" "}
                      </span>
                      Esta oferta some em
                    </>
                  )}
                </span>
                <Timer />
              </>
            )}
          </div>
        </div>
      )}

      {/* ============ HERO ============ */}
      <section className="relative isolate overflow-hidden">
        {/* fundo: o trailer desfocado + luzes */}
        <div className="absolute inset-0 -z-10">
          <LoopVideo
            src={`${A}/trailer.mp4`}
            poster={`${A}/trailer.webp`}
            eager
            className="absolute inset-0 w-full h-full object-cover scale-125 blur-[40px] opacity-50"
          />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(5,7,13,.2),#05070d_75%)]" />
          <div className="fx-beam absolute -top-1/3 left-[10%] w-[30%] h-[160%] bg-gradient-to-b from-amber-300/25 to-transparent blur-3xl origin-top" />
          <div
            className="fx-beam absolute -top-1/3 right-[8%] w-[24%] h-[160%] bg-gradient-to-b from-orange-500/25 to-transparent blur-3xl origin-top"
            style={{ animationDelay: "-4s" }}
          />
        </div>

        {/* etapas */}
        {timed && (
          <div className="max-w-xl mx-auto px-4 pt-5 flex items-center justify-between text-[11px] sm:text-[12px] font-bold">
            {[
              ["Pedido confirmado", "done"],
              [down ? "Última chance" : "Oferta única", "now"],
              ["Seu acesso", "next"],
            ].map(([t, st], i) => (
              <React.Fragment key={t}>
                {i > 0 && (
                  <span
                    className={`flex-1 h-0.5 mx-2 rounded ${st === "next" ? "bg-white/15" : "bg-emerald-400"}`}
                  />
                )}
                <span
                  className={`flex items-center gap-1.5 ${st === "done" ? "text-emerald-300" : st === "now" ? "text-amber-300" : "text-slate-500"}`}
                >
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${st === "done" ? "bg-emerald-400 text-slate-900" : st === "now" ? "bg-amber-400 text-slate-900 fx-blink" : "bg-white/10 text-slate-400"}`}
                  >
                    {st === "done" ? <Check className="w-3 h-3" /> : i + 1}
                  </span>
                  {t}
                </span>
              </React.Fragment>
            ))}
          </div>
        )}

        <div className="relative max-w-5xl mx-auto px-4 pt-9 sm:pt-14 pb-14 text-center">
          <Reveal v="scale">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-400 text-slate-900 text-[12px] sm:text-[13px] font-extrabold uppercase tracking-wide shadow-[0_0_40px_rgba(251,191,36,.5)]">
              <Sparkles className="w-3.5 h-3.5" />{" "}
              {deal
                ? "Última chance • R$ 100 de desconto"
                : timed
                  ? "Espere! Não feche esta página"
                  : "Para quem tem impressora 3D"}
            </span>
          </Reveal>
          <h1
            className="text-[31px] sm:text-[56px] lg:text-[64px] font-extrabold tracking-tight leading-[1.05] mt-6 max-w-4xl mx-auto"
            style={{ perspective: 600 }}
          >
            {deal ? (
              <>
                <WordReveal text="Espere! Última chance de ter o Método completo por" />
                <WordReveal
                  text="apenas R$ 97."
                  start={0.75}
                  className="bg-gradient-to-r from-amber-200 via-amber-300 to-orange-400 bg-clip-text text-transparent pb-1"
                />
              </>
            ) : (
              <>
                <WordReveal text="Você já tem a impressora 3D. Agora falta o que faz ela" />
                <WordReveal
                  text="colocar dinheiro no seu bolso."
                  start={0.95}
                  className="bg-gradient-to-r from-amber-200 via-amber-300 to-orange-400 bg-clip-text text-transparent pb-1"
                />
              </>
            )}
          </h1>
          <Reveal v="blur" d={1.2}>
            <p className="text-[16px] sm:text-[19px] text-slate-300 mt-5 max-w-2xl mx-auto leading-relaxed">
              {deal ? (
                <>
                  Talvez {fullPrice} não fosse o momento, e tudo bem. Antes de
                  você ir, liberamos o{" "}
                  <b className="text-white">
                    mesmo curso completo com R$ 100 de desconto
                  </b>
                  : as mesmas aulas, ferramentas e garantia, por{" "}
                  <b className="text-white">
                    {price}, só nos próximos {DOWNSELL_MINUTES} minutos
                  </b>
                  . Depois disso, o preço volta para {fullPrice}.
                </>
              ) : urgent ? (
                <>
                  Seu pedido está confirmado. Antes de ir, liberamos para você,{" "}
                  <b className="text-white">
                    só nesta página e só por {OFFER_MINUTES} minutos
                  </b>
                  , o passo a passo completo para vender suas peças 3D todos os
                  dias no Mercado Livre e na Shopee.
                </>
              ) : timed ? (
                <>
                  Seu pedido está confirmado. Antes de ir, conheça o passo a
                  passo completo para vender suas peças 3D todos os dias no
                  Mercado Livre e na Shopee.
                </>
              ) : (
                <>
                  O passo a passo completo para montar sua loja, escolher os
                  produtos certos, calcular o preço com todas as taxas e criar
                  anúncios que aparecem na busca e vendem todos os dias no
                  Mercado Livre e na Shopee.
                </>
              )}
            </p>
          </Reveal>

          {/* tela de cinema */}
          <Reveal v="scale" d={1.4} className="mt-9 sm:mt-12">
            <div className="relative mx-auto max-w-4xl">
              <div className="absolute -inset-10 bg-gradient-to-r from-amber-400/20 via-orange-500/25 to-rose-500/20 blur-3xl rounded-full" />
              <GlowFrame
                className="rounded-[24px] fx-reflect"
                inner="rounded-[22px]"
              >
                <div className="relative aspect-video">
                  {vsl ? (
                    <div className="absolute inset-0 text-left">
                      <MotionVideo
                        scenes={vslScenes(price)}
                        autoPlay
                        title="Método ML & Shopee 3D"
                      />
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setVsl(true)}
                      className="group absolute inset-0 w-full h-full"
                      aria-label="Assistir ao vídeo completo"
                    >
                      <LoopVideo
                        src={`${A}/trailer.mp4`}
                        poster={`${A}/trailer.webp`}
                        eager
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/20" />
                      <span className="absolute top-3 left-3 sm:top-4 sm:left-4 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-black/55 backdrop-blur text-[10.5px] sm:text-[11px] font-extrabold tracking-[0.2em]">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 fx-blink" />{" "}
                        TRAILER
                      </span>
                      <span className="absolute inset-0 flex flex-col items-center justify-end pb-5 sm:pb-8 gap-3">
                        <span className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-amber-400 text-slate-900 flex items-center justify-center shadow-[0_0_60px_rgba(251,191,36,.7)] group-hover:scale-110 transition-transform">
                          <span className="absolute inset-0 rounded-full bg-amber-400 animate-ping opacity-40" />
                          <Play
                            className="relative w-7 h-7 sm:w-9 sm:h-9 ml-1"
                            fill="currentColor"
                          />
                        </span>
                        <span className="text-[13.5px] sm:text-[16px] font-extrabold drop-shadow">
                          Assistir ao vídeo completo • 1:31
                        </span>
                      </span>
                    </button>
                  )}
                </div>
              </GlowFrame>
            </div>
          </Reveal>

          <Reveal d={0.2} className="mt-16 sm:mt-20">
            <Cta />
            {timed && <Decline />}
          </Reveal>
        </div>
      </section>

      {/* ============ FAIXAS DE MÓDULOS ============ */}
      <section className="relative py-6 overflow-hidden" aria-label="Módulos">
        <div className="-rotate-2 scale-105 space-y-3">
          {[false, true].map((rev) => (
            <div
              key={String(rev)}
              className={`py-3 ${rev ? "bg-white/[0.03]" : "bg-gradient-to-r from-amber-400 via-orange-400 to-amber-400 text-slate-900"}`}
            >
              <div className={`fx-marquee ${rev ? "rev" : ""}`}>
                {[...mods, ...mods].map((m, i) => (
                  <span
                    key={i}
                    className={`flex items-center gap-4 px-4 text-[14px] sm:text-[16px] font-extrabold whitespace-nowrap ${rev ? "text-white/70" : ""}`}
                  >
                    {m} <Sparkles className="w-4 h-4 opacity-70" />
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ============ POR DENTRO ============ */}
      <section className="relative px-4 pt-16 sm:pt-24 pb-16 sm:pb-24">
        <div className="max-w-5xl mx-auto text-center">
          <Reveal>
            <Eyebrow>Por dentro do método</Eyebrow>
          </Reveal>
          <Reveal d={0.1}>
            <h2 className="text-[28px] sm:text-[46px] font-extrabold tracking-tight leading-[1.08] mt-3">
              Uma área de membros{" "}
              <span className="bg-gradient-to-r from-amber-200 to-orange-400 bg-clip-text text-transparent">
                de outro nível
              </span>
            </h2>
          </Reveal>
          <Reveal d={0.2}>
            <p className="text-slate-400 mt-3 text-[16px] sm:text-[18px] max-w-2xl mx-auto">
              Videoaulas animadas, material de apoio, progresso salvo e
              ferramentas prontas. No celular e no computador.
            </p>
          </Reveal>
        </div>
        <div
          ref={lapRef}
          className="relative max-w-5xl mx-auto mt-12 sm:mt-16"
          style={{ perspective: 1600 }}
        >
          <div className="absolute inset-x-10 top-10 bottom-0 bg-gradient-to-r from-amber-500/25 via-orange-500/20 to-cyan-500/20 blur-[90px]" />
          <Laptop
            src={`${A}/app-home.webp`}
            alt="Área de membros do Método no computador"
            className="relative w-[88%] sm:w-[80%] mx-auto"
            style={{
              transform: `rotateX(${Math.max(0, 26 - lap * 60)}deg) scale(${Math.min(1, 0.86 + lap * 0.32)})`,
              transformOrigin: "50% 100%",
              transition: "transform .1s linear",
            }}
          />
          <Phone
            src={`${A}/app-m-aula.webp`}
            alt="Aula no celular"
            className="absolute -right-1 sm:right-2 bottom-[-10%] w-[27%] sm:w-[19%]"
            style={{
              transform: `translateY(${(0.5 - lap) * 40}px) rotate(6deg)`,
            }}
          />
          <div
            className="absolute -left-1 sm:left-2 top-[12%] space-y-3 w-[40%] sm:w-auto"
            style={{ transform: `translateY(${(0.5 - lap) * 80}px)` }}
          >
            {[
              [
                PlayCircle,
                `${ALL_LESSONS.length} videoaulas`,
                "text-amber-300",
              ],
              [Smartphone, "Celular e PC", "text-cyan-300"],
              [BadgeCheck, "Progresso salvo", "text-emerald-300"],
            ].map(([Icon, t, c], i) => {
              const I = Icon as typeof PlayCircle;
              return (
                <div
                  key={t as string}
                  className={`${i % 2 ? "fx-float2" : "fx-float"} flex items-center gap-2 rounded-xl bg-white/10 backdrop-blur-md ring-1 ring-white/20 px-2.5 py-2 sm:px-3.5 sm:py-2.5 shadow-xl w-max`}
                >
                  <I className={`w-4 h-4 sm:w-5 sm:h-5 ${c}`} />
                  <span className="text-[11px] sm:text-[13px] font-bold">
                    {t as string}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============ DORES ============ */}
      <section className="relative px-4 py-20 sm:py-28">
        <div className="absolute inset-0 -z-0 bg-[radial-gradient(ellipse_at_center,rgba(225,29,72,.12),transparent_65%)]" />
        <div className="relative max-w-4xl mx-auto">
          <Reveal className="text-center">
            <Eyebrow color="text-rose-300">Seja sincero com você mesmo</Eyebrow>
            <h2 className="text-[28px] sm:text-[44px] font-extrabold tracking-tight leading-tight mt-3">
              Quantas dessas frases descrevem você hoje?
            </h2>
          </Reveal>
          <div className="mt-10 grid sm:grid-cols-2 gap-3.5">
            {PAINS.map((t, i) => (
              <Reveal key={t} v={i % 2 ? "right" : "left"} d={0.08 * i}>
                <div className="flex items-start gap-3 rounded-2xl bg-gradient-to-br from-rose-500/[0.12] to-white/[0.02] ring-1 ring-rose-400/20 p-4 sm:p-5 hover:ring-rose-400/50 transition">
                  <span className="w-8 h-8 rounded-full bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(244,63,94,.6)]">
                    <XIcon className="w-4 h-4" />
                  </span>
                  <span className="text-[15px] sm:text-[16px] font-semibold text-slate-200 leading-snug">
                    {t}
                  </span>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal v="blur" className="mt-10 text-center">
            <p className="text-[19px] sm:text-[24px] text-slate-300 leading-relaxed">
              Se você marcou <b className="text-white">pelo menos uma</b>, o
              problema não é a sua impressora.
              <br />
              <span className="text-[26px] sm:text-[36px] font-extrabold text-white fx-glow-text">
                O que falta é método.
              </span>
            </p>
          </Reveal>
        </div>
      </section>

      {/* ============ BENEFÍCIOS EM VÍDEO ============ */}
      <section className="relative px-4 pb-10">
        <div className="max-w-6xl mx-auto">
          <Reveal className="text-center">
            <Eyebrow>O que muda na sua loja</Eyebrow>
            <h2 className="text-[28px] sm:text-[46px] font-extrabold tracking-tight leading-[1.08] mt-3">
              Do zero às vendas, em 4 movimentos
            </h2>
          </Reveal>
          <div className="mt-14 sm:mt-20 space-y-20 sm:space-y-28">
            {BENEFITS.map((b, i) => (
              <div
                key={b.n}
                className={`grid lg:grid-cols-2 gap-8 lg:gap-14 items-center ${i % 2 ? "lg:[&>*:first-child]:order-2" : ""}`}
              >
                <Reveal v={i % 2 ? "right" : "left"}>
                  <Tilt max={6}>
                    <div className="relative">
                      <div
                        className="absolute -inset-6 blur-3xl opacity-50 rounded-full"
                        style={{ background: b.color }}
                      />
                      <GlowFrame
                        className="rounded-[22px]"
                        inner="rounded-[20px]"
                        colors={`${b.color},#ffffff22,${b.color},#ffffff22,${b.color}`}
                      >
                        <div className="relative aspect-video">
                          <LoopVideo
                            src={`${A}/${b.clip}.mp4`}
                            poster={`${A}/${b.clip}.webp`}
                            className="absolute inset-0 w-full h-full object-cover"
                          />
                          <div className="fx-glare absolute inset-0 pointer-events-none" />
                        </div>
                      </GlowFrame>
                    </div>
                  </Tilt>
                </Reveal>
                <Reveal v="blur" d={0.15}>
                  <div
                    className="text-[64px] sm:text-[88px] font-extrabold leading-none bg-clip-text text-transparent"
                    style={{
                      backgroundImage: `linear-gradient(180deg, ${b.color}, transparent)`,
                    }}
                  >
                    {b.n}
                  </div>
                  <h3 className="text-[24px] sm:text-[34px] font-extrabold tracking-tight leading-tight -mt-4 sm:-mt-6">
                    {b.title}
                  </h3>
                  <p className="text-[15.5px] sm:text-[17px] text-slate-400 mt-3 leading-relaxed">
                    {b.text}
                  </p>
                  <ul className="mt-5 space-y-2.5">
                    {b.bullets.map((x) => (
                      <li
                        key={x}
                        className="flex items-center gap-2.5 text-[15px] font-semibold text-slate-200"
                      >
                        <span
                          className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                          style={{ background: `${b.color}33`, color: b.color }}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </span>
                        {x}
                      </li>
                    ))}
                  </ul>
                </Reveal>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ CHOQUE DE TAXAS ============ */}
      <section className="relative px-4 py-20 sm:py-28">
        <div className="max-w-4xl mx-auto">
          <Reveal className="text-center">
            <Eyebrow color="text-rose-300">
              O erro que quase todo iniciante comete
            </Eyebrow>
            <h2 className="text-[28px] sm:text-[44px] font-extrabold tracking-tight leading-tight mt-3">
              Você pode estar pagando para trabalhar e nem saber
            </h2>
          </Reveal>
          <Reveal v="scale" d={0.1} className="mt-10">
            <div className="relative rounded-[28px] bg-gradient-to-br from-white/[0.08] to-white/[0.02] ring-1 ring-white/10 p-5 sm:p-9 backdrop-blur overflow-hidden">
              <div className="absolute -top-24 -right-24 w-72 h-72 bg-rose-500/25 blur-3xl rounded-full" />
              <div className="relative text-[13px] sm:text-[14px] text-slate-400">
                Exemplo real com as taxas da Shopee (dezembro de 2026):
              </div>
              <div className="relative mt-5 space-y-3 text-[15px] sm:text-[18px]">
                {[
                  ["Chaveiro vendido por", 19.9, "", "text-white"],
                  ["Comissão de 20%", 3.98, "- ", "text-rose-400"],
                  ["Taxa fixa por item", 4.5, "- ", "text-rose-400"],
                ].map(([a, v, pre, c]) => (
                  <div
                    key={a as string}
                    className="flex justify-between gap-4 border-b border-white/10 pb-3"
                  >
                    <span className="text-slate-300">{a as string}</span>
                    <span className={`font-extrabold whitespace-nowrap ${c}`}>
                      <CountUp to={v as number} dec={2} prefix={`${pre}R$ `} />
                    </span>
                  </div>
                ))}
                <div className="flex justify-between items-end gap-4 pt-1">
                  <span className="font-bold text-[14px] sm:text-[17px]">
                    Sobra para você, antes do filamento, embalagem e energia
                  </span>
                  <span className="font-extrabold text-amber-300 text-[24px] sm:text-[34px] whitespace-nowrap fx-glow-text">
                    <CountUp to={11.42} dec={2} prefix="R$ " />
                  </span>
                </div>
              </div>
              <div className="relative mt-7 grid sm:grid-cols-[auto_1fr] gap-4 sm:gap-6 items-center rounded-2xl bg-rose-500/15 ring-1 ring-rose-400/30 p-5">
                <div className="text-[46px] sm:text-[56px] font-extrabold text-rose-400 leading-none text-center">
                  <CountUp to={42.6} dec={1} suffix="%" />
                </div>
                <p className="text-[15px] sm:text-[16px] text-rose-100 leading-relaxed text-center sm:text-left">
                  <b className="text-white">do preço vai embora só em taxa.</b>{" "}
                  Quem não coloca isso na conta vende, trabalha, embala… e no
                  fim do mês descobre que não ganhou nada.
                </p>
              </div>
            </div>
          </Reveal>
          <Reveal v="blur" className="mt-9 text-center">
            <p className="text-[16px] sm:text-[19px] text-slate-300 leading-relaxed max-w-2xl mx-auto">
              No método você aprende a precificar certo em cada plataforma e
              recebe a <b className="text-white">calculadora pronta</b>. Um
              único preço corrigido já pode pagar o curso.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ============ FERRAMENTAS (prints reais) ============ */}
      <section className="relative py-16 sm:py-24">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(251,191,36,.08),transparent_60%)]" />
        <div className="relative max-w-6xl mx-auto px-4 text-center">
          <Reveal>
            <Eyebrow>Ferramentas prontas</Eyebrow>
            <h2 className="text-[28px] sm:text-[46px] font-extrabold tracking-tight leading-[1.08] mt-3">
              O trabalho pesado já está feito para você
            </h2>
          </Reveal>
        </div>
        <div className="relative mt-10 sm:mt-14 flex sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 max-w-6xl mx-auto px-4 overflow-x-auto sm:overflow-visible snap-x snap-mandatory pb-4 [scrollbar-width:none]">
          {SHOTS.map(([img, t, d], i) => (
            <Reveal
              key={img}
              v="up"
              d={0.07 * i}
              className="snap-center shrink-0 w-[82%] sm:w-auto"
            >
              <Tilt max={7}>
                <div className="group relative rounded-[22px] bg-gradient-to-b from-white/[0.09] to-white/[0.02] ring-1 ring-white/10 p-2.5 hover:ring-amber-300/40 transition shadow-[0_30px_60px_-30px_rgba(0,0,0,.9)]">
                  <div className="relative overflow-hidden rounded-[15px] aspect-[16/10] bg-black">
                    <img
                      src={`${A}/${img}.webp`}
                      alt={t}
                      loading="lazy"
                      className="w-full h-full object-cover object-left-top group-hover:scale-[1.06] transition-transform duration-700"
                    />
                    <div className="fx-glare absolute inset-0 pointer-events-none" />
                  </div>
                  <div className="px-2 pt-3 pb-1.5 text-left">
                    <div className="text-[15.5px] font-extrabold">{t}</div>
                    <div className="text-[12.5px] text-slate-400">{d}</div>
                  </div>
                </div>
              </Tilt>
            </Reveal>
          ))}
        </div>
        <p className="sm:hidden text-center text-[12px] text-slate-500 mt-1">
          Arraste para o lado para ver mais →
        </p>
      </section>

      {/* ============ ANTES x DEPOIS ============ */}
      <section className="px-4 py-16 sm:py-24">
        <div className="max-w-5xl mx-auto">
          <Reveal className="text-center">
            <Eyebrow>A virada</Eyebrow>
            <h2 className="text-[28px] sm:text-[44px] font-extrabold tracking-tight leading-tight mt-3">
              Sem o método × com o método
            </h2>
          </Reveal>
          <div className="mt-10 grid md:grid-cols-2 gap-5">
            <Reveal v="left">
              <div className="h-full rounded-[26px] bg-white/[0.03] ring-1 ring-white/10 p-6 sm:p-8">
                <div className="text-[13px] font-extrabold tracking-[0.18em] uppercase text-slate-500">
                  Sem o método
                </div>
                <ul className="mt-5 space-y-3.5">
                  {[
                    "Imprime no achismo e torce para vender",
                    "Preço “no olho”, sem saber o lucro",
                    "Anúncio escondido na página 10",
                    "Perguntas sem resposta e reclamações",
                    "Impressora parada e dinheiro travado",
                  ].map((x) => (
                    <li
                      key={x}
                      className="flex gap-3 text-[15px] text-slate-400"
                    >
                      <XIcon className="w-5 h-5 text-rose-400/80 shrink-0 mt-0.5" />{" "}
                      {x}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
            <Reveal v="right" d={0.1}>
              <div className="relative h-full rounded-[26px] bg-gradient-to-br from-emerald-500/20 via-emerald-500/5 to-transparent ring-1 ring-emerald-400/40 p-6 sm:p-8 shadow-[0_0_80px_-30px_rgba(16,185,129,.7)]">
                <div className="text-[13px] font-extrabold tracking-[0.18em] uppercase text-emerald-300">
                  Com o método
                </div>
                <ul className="mt-5 space-y-3.5">
                  {[
                    "Produto escolhido pela demanda real",
                    "Preço calculado com todas as taxas",
                    "Título com as palavras que o cliente busca",
                    "Respostas prontas e reputação verde",
                    "Rotina de produção e vendas todos os dias",
                  ].map((x) => (
                    <li
                      key={x}
                      className="flex gap-3 text-[15px] text-white font-semibold"
                    >
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />{" "}
                      {x}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ============ FAÇA AS CONTAS ============ */}
      <section className="px-4 py-14 sm:py-20">
        <div className="max-w-4xl mx-auto text-center">
          <Reveal>
            <h2 className="text-[28px] sm:text-[44px] font-extrabold tracking-tight leading-tight">
              Faça as contas com calma
            </h2>
          </Reveal>
          <div className="mt-10 grid grid-cols-3 gap-2.5 sm:gap-5 items-stretch">
            {[
              [<CountUp key="a" to={3} />, "vendas por dia"],
              [<CountUp key="b" to={12} prefix="R$ " />, "de lucro em cada"],
              [<CountUp key="c" to={1080} prefix="R$ " dur={2.2} />, "por mês"],
            ].map(([n, l], i) => (
              <Reveal key={String(l)} v="scale" d={0.12 * i}>
                <div
                  className={`h-full rounded-2xl p-3 sm:p-6 ${i === 2 ? "bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-[0_20px_60px_-20px_rgba(16,185,129,.9)]" : "bg-white/[0.05] ring-1 ring-white/10"}`}
                >
                  <div className="text-[22px] sm:text-[44px] font-extrabold leading-none">
                    {n}
                  </div>
                  <div
                    className={`text-[11.5px] sm:text-[14px] font-semibold mt-2 ${i === 2 ? "text-emerald-50" : "text-slate-400"}`}
                  >
                    {l as string}
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal v="blur" className="mt-7">
            <p className="text-[16px] sm:text-[19px] text-slate-300 leading-relaxed">
              Com a impressora que <b className="text-white">você já tem</b>.
              Perto disso, {deal ? price : inst} é o investimento mais barato
              que você vai fazer na sua impressão 3D.
            </p>
            <p className="mt-3 text-[12px] text-slate-500">
              Exemplo ilustrativo para mostrar a conta. Não é promessa de ganho:
              o resultado depende do seu produto, dedicação e mercado.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ============ OFERTA ============ */}
      <section className="relative px-4 py-16 sm:py-24" id="oferta">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(251,191,36,.14),transparent_60%)]" />
        <Reveal v="scale" className="relative max-w-2xl mx-auto">
          <GlowFrame
            className="rounded-[32px] shadow-[0_40px_120px_-40px_rgba(251,191,36,.6)]"
            inner="rounded-[30px]"
          >
            <div className="relative p-6 sm:p-10 bg-gradient-to-b from-[#121624] to-[#07090f]">
              <div className="absolute -top-28 left-1/2 -translate-x-1/2 w-[120%] h-56 bg-amber-400/20 blur-3xl rounded-full" />
              <div className="relative text-center">
                <Eyebrow>Tudo o que você recebe hoje</Eyebrow>
                <div className="mt-6 space-y-2.5 text-left">
                  {[
                    `${MODULES.length} módulos e ${ALL_LESSONS.length} videoaulas passo a passo`,
                    "Material de apoio completo em cada aula",
                    "Calculadora de preço com as taxas do ML e da Shopee",
                    "Gerador de títulos e gerador de descrições",
                    "Respostas prontas para clientes",
                    "60 ideias de produtos 3D que vendem",
                    "Checklist de lançamento com progresso salvo",
                    "Acesso vitalício, com atualizações",
                  ].map((x, i) => (
                    <Reveal key={x} v="left" d={0.06 * i}>
                      <div className="flex items-center gap-3 rounded-xl bg-white/[0.04] ring-1 ring-white/[0.06] px-3.5 py-2.5">
                        <span className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center shrink-0 shadow-[0_0_14px_rgba(16,185,129,.7)]">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                        <span className="text-[14.5px] sm:text-[15.5px] font-semibold text-slate-100">
                          {x}
                        </span>
                      </div>
                    </Reveal>
                  ))}
                </div>
                <div className="mt-8 mb-7">
                  <PriceBlock />
                </div>
                <Cta />
              </div>
            </div>
          </GlowFrame>
        </Reveal>
      </section>

      {/* ============ POR QUE SÓ AQUI ============ */}
      {urgent && (
        <section className="px-4 pb-16 sm:pb-24">
          <Reveal v="scale" className="max-w-3xl mx-auto">
            <div className="relative overflow-hidden rounded-[30px] bg-gradient-to-br from-rose-600 via-red-600 to-orange-600 p-7 sm:p-11 text-center shadow-[0_40px_100px_-40px_rgba(225,29,72,.9)]">
              <div className="absolute -top-20 -left-20 w-72 h-72 rounded-full bg-white/15 blur-3xl" />
              <div className="relative">
                <Clock className="w-10 h-10 mx-auto" />
                <h2 className="text-[26px] sm:text-[38px] font-extrabold tracking-tight leading-tight mt-3">
                  {down ? "Por que tão barato?" : "Por que só nesta página?"}
                </h2>
                <p className="text-[15.5px] sm:text-[18px] text-white/90 mt-3 leading-relaxed max-w-xl mx-auto">
                  {down ? (
                    <>
                      Porque você acabou de comprar na Central 3D e a gente
                      prefere ver você começando agora, com desconto, do que
                      ficando sem o método. Quando o contador zerar,{" "}
                      <b className="text-white">
                        o preço volta para {fullPrice}
                      </b>
                      .
                    </>
                  ) : (
                    <>
                      Esta oferta foi preparada para quem acabou de comprar na
                      Central 3D e aparece{" "}
                      <b className="text-white">logo depois da compra</b>.
                      Aproveite enquanto o contador está rodando e comece hoje
                      mesmo.
                    </>
                  )}
                </p>
                <div className="mt-7">
                  <div className="text-[12px] font-extrabold tracking-[0.2em] uppercase text-white/80 mb-2">
                    Tempo restante
                  </div>
                  <Timer big />
                </div>
              </div>
            </div>
          </Reveal>
        </section>
      )}

      {/* ============ GARANTIA ============ */}
      <section className="px-4 pb-16 sm:pb-24">
        <Reveal className="max-w-3xl mx-auto">
          <div className="rounded-[28px] bg-gradient-to-br from-emerald-500/15 to-white/[0.02] ring-1 ring-emerald-400/30 p-6 sm:p-9 grid sm:grid-cols-[auto_1fr] gap-6 items-center text-center sm:text-left">
            <div className="relative w-32 h-32 mx-auto">
              <svg
                viewBox="0 0 100 100"
                className="absolute inset-0 fx-spin-slow"
              >
                <defs>
                  <path
                    id="gcirc"
                    d="M50,50 m-40,0 a40,40 0 1,1 80,0 a40,40 0 1,1 -80,0"
                  />
                </defs>
                <text
                  fontSize="8.6"
                  fontWeight="800"
                  letterSpacing="2.4"
                  fill="#6ee7b7"
                >
                  <textPath href="#gcirc">
                    GARANTIA INCONDICIONAL • 7 DIAS • RISCO ZERO •
                  </textPath>
                </text>
              </svg>
              <span className="absolute inset-[22%] rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex flex-col items-center justify-center shadow-[0_0_40px_rgba(16,185,129,.7)]">
                <ShieldCheck className="w-7 h-7" />
                <span className="text-[10px] font-extrabold">7 DIAS</span>
              </span>
            </div>
            <div>
              <div className="text-[22px] sm:text-[26px] font-extrabold">
                Risco zero para você
              </div>
              <p className="text-[15px] sm:text-[16px] text-slate-300 mt-2 leading-relaxed">
                Entre, assista às aulas e use as ferramentas. Se em até 7 dias
                achar que não é para você, pede o reembolso pela plataforma de
                pagamento e recebe <b className="text-white">100% do valor</b>.
                Sem perguntas.
              </p>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ============ FAQ ============ */}
      <section className="px-4 pb-16 sm:pb-24">
        <div className="max-w-3xl mx-auto">
          <Reveal>
            <h2 className="text-[26px] sm:text-[34px] font-extrabold tracking-tight text-center">
              Perguntas rápidas
            </h2>
          </Reveal>
          <div className="mt-7 space-y-3">
            {(down
              ? ([
                  [
                    "É o mesmo curso da oferta anterior?",
                    `Sim. As mesmas ${ALL_LESSONS.length} aulas, as 6 ferramentas, acesso vitalício e garantia de 7 dias. Só o preço é menor: ${DOWNSELL_PRICE} enquanto o contador estiver rodando.`,
                  ],
                  ...FAQ.slice(1),
                ] as Array<[string, string]>)
              : FAQ.filter((_, k) => upsell || k > 0)
            ).map(([q, a], i) => (
              <Reveal key={q} d={0.05 * i}>
                <div className="rounded-2xl bg-white/[0.04] ring-1 ring-white/10">
                  <button
                    type="button"
                    onClick={() => setFaq(faq === i ? null : i)}
                    className="w-full flex items-center justify-between gap-4 p-5 text-left"
                  >
                    <span className="text-[15.5px] font-extrabold">{q}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-amber-300 shrink-0 transition-transform ${faq === i ? "rotate-180" : ""}`}
                    />
                  </button>
                  <div
                    className={`grid transition-all duration-500 ${faq === i ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
                  >
                    <p className="overflow-hidden px-5 text-[14.5px] text-slate-400 leading-relaxed">
                      <span className="block pb-5">{a}</span>
                    </p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ============ FINAL ============ */}
      <section className="relative isolate overflow-hidden px-4 py-20 sm:py-28">
        <div className="absolute inset-0 -z-10">
          <LoopVideo
            src={`${A}/trailer.mp4`}
            poster={`${A}/trailer.webp`}
            className="absolute inset-0 w-full h-full object-cover opacity-25 blur-[6px] scale-110"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#05070d] via-[#05070d]/70 to-[#05070d]" />
        </div>
        <div className="max-w-2xl mx-auto text-center">
          <Reveal v="blur">
            <h2 className="text-[32px] sm:text-[54px] font-extrabold tracking-tight leading-[1.05]">
              A decisão é{" "}
              <span className="bg-gradient-to-r from-amber-200 to-orange-400 bg-clip-text text-transparent fx-glow-text">
                agora
              </span>
              .
            </h2>
            <p className="text-[16px] sm:text-[19px] text-slate-300 mt-4">
              {deal
                ? `Quando o contador zerar, o preço volta para ${fullPrice}. Sua impressora já está pronta. Falta você.`
                : urgent
                  ? "Daqui a alguns minutos o contador zera. Sua impressora já está pronta. Falta você."
                  : "Sua impressora já está pronta. Falta só o método certo. Comece hoje."}
            </p>
          </Reveal>
          <Reveal v="scale" d={0.15} className="mt-9">
            <PriceBlock small />
            <div className="mt-8">
              <Cta label="QUERO O MÉTODO AGORA" />
            </div>
            {timed && <Decline />}
          </Reveal>
        </div>
      </section>

      <footer className="border-t border-white/5 py-8 px-4 text-center text-[11.5px] text-slate-500 max-w-3xl mx-auto leading-relaxed">
        Central 3D • Método Mercado Livre e Shopee 3D. Mercado Livre e Shopee
        são marcas de seus respectivos donos; este curso é independente e não
        tem ligação com essas empresas. Os resultados variam de pessoa para
        pessoa e não há garantia de ganhos.
      </footer>

      {/* barra fixa no celular */}
      {
        <div
          className={`fixed inset-x-0 bottom-0 z-50 bg-[#05070d]/90 backdrop-blur-xl border-t border-white/10 px-3 py-2.5 transition-transform duration-500 ${showBar ? "translate-y-0" : "translate-y-full"}`}
        >
          <div className="max-w-xl mx-auto flex items-center gap-3">
            <div className="leading-tight">
              <div className="text-[15px] font-extrabold whitespace-nowrap">
                {deal ? (
                  <>
                    <s className="text-[11px] text-slate-500 mr-1">
                      {fullPrice}
                    </s>
                    {price}
                  </>
                ) : (
                  `${INSTALLMENTS}x R$ ${INSTALLMENT_VALUE}`
                )}
              </div>
              {urgent ? (
                <div className="text-[11px] text-rose-400 font-bold flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {mm}:{ss}
                </div>
              ) : (
                <div className="text-[11px] text-emerald-400 font-bold">
                  no cartão
                </div>
              )}
            </div>
            <a
              href={url || "#oferta"}
              target={url ? "_blank" : undefined}
              rel="noopener noreferrer"
              className="fx-shine flex-1 h-12 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 text-white font-extrabold text-[15px] flex items-center justify-center gap-1.5"
            >
              <span className="relative flex items-center gap-1.5">
                Quero o método <ArrowRight className="w-4 h-4" />
              </span>
            </a>
          </div>
        </div>
      }
    </div>
  );
};

export default UpsellPage;
