import React, { useEffect, useRef, useState } from 'react';

/* ------------------------------------------------------------------ */
/* Efeitos visuais da página de oferta                                 */
/* ------------------------------------------------------------------ */

export const FX_CSS = `
.rv{opacity:0;transition:opacity 1s cubic-bezier(.2,.7,.2,1),transform 1.1s cubic-bezier(.2,.7,.2,1),filter 1s ease;will-change:transform,opacity}
.rv-up{transform:translateY(46px)}
.rv-blur{transform:translateY(20px) scale(.98);filter:blur(14px)}
.rv-scale{transform:scale(.86)}
.rv-left{transform:translateX(-60px)}
.rv-right{transform:translateX(60px)}
.rv.in{opacity:1;transform:none;filter:none}
.fx-word{display:inline-block;opacity:0;transform:translateY(.55em) rotateX(-40deg);filter:blur(10px);animation:fxWord .9s cubic-bezier(.2,.8,.2,1) forwards}
@keyframes fxWord{to{opacity:1;transform:none;filter:none}}
.fx-grain{position:fixed;inset:-50%;width:200%;height:200%;pointer-events:none;z-index:60;opacity:.05;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");animation:fxGrain 1s steps(6) infinite}
@keyframes fxGrain{0%{transform:translate(0,0)}20%{transform:translate(-3%,2%)}40%{transform:translate(2%,-3%)}60%{transform:translate(-2%,-1%)}80%{transform:translate(3%,3%)}100%{transform:translate(0,0)}}
.fx-spin{animation:fxSpin 6s linear infinite}
@keyframes fxSpin{to{transform:rotate(360deg)}}
.fx-spin-slow{animation:fxSpin 22s linear infinite}
.fx-beam{animation:fxBeam 9s ease-in-out infinite alternate}
@keyframes fxBeam{0%{transform:rotate(-14deg) translateX(-10%);opacity:.35}100%{transform:rotate(10deg) translateX(10%);opacity:.7}}
.fx-float{animation:fxFloat 7s ease-in-out infinite}
.fx-float2{animation:fxFloat 8.5s ease-in-out -2s infinite}
@keyframes fxFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-14px)}}
.fx-shine{position:relative;overflow:hidden}
.fx-shine::after{content:"";position:absolute;top:0;left:-60%;width:40%;height:100%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.55),transparent);transform:skewX(-20deg);animation:fxShine 3.2s ease-in-out infinite}
@keyframes fxShine{0%,55%{left:-60%}100%{left:130%}}
.fx-marquee{display:flex;width:max-content;animation:fxMarq 38s linear infinite}
.fx-marquee.rev{animation-direction:reverse}
@keyframes fxMarq{to{transform:translateX(-50%)}}
.fx-glow-text{text-shadow:0 0 40px rgba(251,191,36,.45),0 0 90px rgba(249,115,22,.25)}
.fx-pulse{animation:fxPulse 2.2s ease-in-out infinite}
@keyframes fxPulse{0%,100%{transform:scale(1);box-shadow:0 0 0 0 rgba(16,185,129,.55),0 22px 50px -16px rgba(16,185,129,.95)}50%{transform:scale(1.025);box-shadow:0 0 0 14px rgba(16,185,129,0),0 22px 50px -16px rgba(16,185,129,.95)}}
.fx-blink{animation:fxBlink 1.2s ease-in-out infinite}
@keyframes fxBlink{0%,100%{opacity:1}50%{opacity:.35}}
.fx-reflect{-webkit-box-reflect:below 6px linear-gradient(transparent 72%,rgba(255,255,255,.16))}
.fx-tilt{transform:perspective(900px) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));transition:transform .25s ease-out}
.fx-tilt .fx-glare{background:radial-gradient(circle at var(--gx,50%) var(--gy,50%),rgba(255,255,255,.28),transparent 55%)}
@media (prefers-reduced-motion:reduce){.rv{opacity:1;transform:none;filter:none;transition:none}.fx-word{animation:none;opacity:1;transform:none;filter:none}.fx-grain,.fx-beam,.fx-float,.fx-float2,.fx-marquee,.fx-spin,.fx-spin-slow,.fx-pulse{animation:none}}
`;

/** Observador compartilhado: adiciona .in quando o elemento entra na tela. */
let io: IntersectionObserver | null = null;
const cbs = new WeakMap<Element, (v: boolean) => void>();
function observe(el: Element, cb: (v: boolean) => void) {
  if (!io) {
    io = new IntersectionObserver(
      (entries) => entries.forEach((e) => cbs.get(e.target)?.(e.isIntersecting)),
      { rootMargin: '0px 0px -12% 0px', threshold: 0.05 },
    );
  }
  cbs.set(el, cb);
  io.observe(el);
  return () => {
    io?.unobserve(el);
    cbs.delete(el);
  };
}

export function useInView<T extends Element>(once = true) {
  const ref = useRef<T>(null);
  const [inView, setIn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setIn(true);
      return;
    }
    return observe(el, (v) => {
      if (v) setIn(true);
      else if (!once) setIn(false);
    });
  }, [once]);
  return [ref, inView] as const;
}

type RevealProps = { v?: 'up' | 'blur' | 'scale' | 'left' | 'right'; d?: number; className?: string; children: React.ReactNode; style?: React.CSSProperties };
export const Reveal: React.FC<RevealProps> = ({ v = 'up', d = 0, className = '', children, style }) => {
  const [ref, inView] = useInView<HTMLDivElement>();
  return (
    <div ref={ref} className={`rv rv-${v} ${inView ? 'in' : ''} ${className}`} style={{ transitionDelay: `${d}s`, ...style }}>
      {children}
    </div>
  );
};

/** Título com as palavras surgindo uma a uma. */
export const WordReveal: React.FC<{ text: string; start?: number; step?: number; className?: string }> = ({ text, start = 0.15, step = 0.07, className = '' }) => (
  <>
    {text.split(' ').map((w, i) => (
      <React.Fragment key={i}>
        <span className={`fx-word ${className}`} style={{ animationDelay: `${start + i * step}s` }}>
          {w}
        </span>{' '}
      </React.Fragment>
    ))}
  </>
);

/** Progresso (0 a 1) do elemento atravessando a tela, para paralaxe. */
export function useScrollProgress<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [p, setP] = useState(0);
  useEffect(() => {
    let raf = 0;
    const calc = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const v = (vh - r.top) / (vh + r.height);
      setP(Math.max(0, Math.min(1, v)));
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(calc);
    };
    calc();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => {
      window.removeEventListener('scroll', on);
      window.removeEventListener('resize', on);
      cancelAnimationFrame(raf);
    };
  }, []);
  return [ref, p] as const;
}

/** Inclina o cartão seguindo o mouse (só em telas com mouse). */
export const Tilt: React.FC<{ className?: string; children: React.ReactNode; max?: number }> = ({ className = '', children, max = 8 }) => {
  const ref = useRef<HTMLDivElement>(null);
  const move = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const el = ref.current!;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--ry', `${(x - 0.5) * max * 2}deg`);
    el.style.setProperty('--rx', `${(0.5 - y) * max * 2}deg`);
    el.style.setProperty('--gx', `${x * 100}%`);
    el.style.setProperty('--gy', `${y * 100}%`);
  };
  const leave = () => {
    const el = ref.current!;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
  };
  return (
    <div ref={ref} onPointerMove={move} onPointerLeave={leave} className={`fx-tilt ${className}`}>
      {children}
    </div>
  );
};

/** Vídeo mudo em loop que só carrega e toca quando aparece na tela. */
export const LoopVideo: React.FC<{ src: string; poster: string; className?: string; eager?: boolean }> = ({ src, poster, className = '', eager }) => {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v || typeof IntersectionObserver === 'undefined') return;
    const ob = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          if (!v.src) v.src = src;
          v.play().catch(() => {});
        } else v.pause();
      },
      { threshold: 0.15 },
    );
    ob.observe(v);
    return () => ob.disconnect();
  }, [src]);
  return <video ref={ref} poster={poster} src={eager ? src : undefined} muted loop playsInline autoPlay={eager} preload={eager ? 'auto' : 'none'} className={className} />;
};

/** Número que conta até o valor quando aparece. */
export const CountUp: React.FC<{ to: number; dec?: number; prefix?: string; suffix?: string; dur?: number }> = ({ to, dec = 0, prefix = '', suffix = '', dur = 1.6 }) => {
  const [ref, inView] = useInView<HTMLSpanElement>();
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / (dur * 1000));
      setV(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, to, dur]);
  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {v.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec })}
      {suffix}
    </span>
  );
};

/** Moldura com borda de luz girando. */
export const GlowFrame: React.FC<{ className?: string; inner?: string; children: React.ReactNode; colors?: string }> = ({
  className = '',
  inner = 'rounded-[22px]',
  children,
  colors = '#fbbf24,#f97316,#ec4899,#8b5cf6,#06b6d4,#fbbf24',
}) => (
  <div className={`relative p-[1.5px] overflow-hidden ${className}`}>
    <div className="absolute left-1/2 top-1/2 w-[220%] aspect-square -translate-x-1/2 -translate-y-1/2">
      <div className="w-full h-full fx-spin" style={{ background: `conic-gradient(${colors})` }} />
    </div>
    <div className={`relative overflow-hidden bg-[#05070d] ${inner}`}>{children}</div>
  </div>
);

/** Notebook desenhado em CSS. */
export const Laptop: React.FC<{ src: string; alt: string; className?: string; style?: React.CSSProperties }> = ({ src, alt, className = '', style }) => (
  <div className={className} style={style}>
    <div className="relative rounded-t-[18px] bg-[#0c0e13] p-[1.6%] pb-[2.4%] ring-1 ring-white/15 shadow-[0_40px_120px_-30px_rgba(0,0,0,.9)]">
      <span className="absolute top-[0.7%] left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-white/20" />
      <div className="relative overflow-hidden rounded-[6px] bg-black aspect-[16/10]">
        <img src={src} alt={alt} loading="lazy" className="w-full h-full object-cover object-top" />
        <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/[0.04] to-white/[0.12] pointer-events-none" />
      </div>
    </div>
    <div className="relative h-[14px] sm:h-[18px] -mx-[7%] rounded-b-[14px] bg-gradient-to-b from-[#d7dbe3] via-[#a9afba] to-[#6b717c] shadow-[0_30px_50px_-20px_rgba(0,0,0,.8)]">
      <span className="absolute top-0 left-1/2 -translate-x-1/2 w-[16%] h-[45%] rounded-b-lg bg-[#8a909b]" />
    </div>
  </div>
);

/** Celular desenhado em CSS. */
export const Phone: React.FC<{ src: string; alt: string; className?: string; style?: React.CSSProperties }> = ({ src, alt, className = '', style }) => (
  <div className={className} style={style}>
   <div className="relative rounded-[22px] sm:rounded-[42px] bg-[#0b0c10] p-[5px] sm:p-[9px] ring-1 ring-white/20 shadow-[0_40px_90px_-20px_rgba(0,0,0,.9)]">
    <div className="relative overflow-hidden rounded-[18px] sm:rounded-[34px] bg-black aspect-[390/844]">
      <img src={src} alt={alt} loading="lazy" className="w-full h-full object-cover object-top" />
      <span className="absolute top-2 left-1/2 -translate-x-1/2 w-[34%] h-[3.2%] rounded-full bg-black" />
      <div className="absolute inset-0 bg-gradient-to-br from-white/[0.10] via-transparent to-transparent pointer-events-none" />
    </div>
   </div>
  </div>
);
