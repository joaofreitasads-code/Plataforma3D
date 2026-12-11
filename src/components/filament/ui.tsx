import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export const cx = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(' ');

export const Card: React.FC<React.PropsWithChildren<{ className?: string; as?: 'div' | 'section' }>> = ({ children, className, as = 'div' }) => {
  const Tag = as;
  return <Tag className={cx('pf-card rounded-[26px] bg-white border border-[#ece5da]', className)}>{children}</Tag>;
};

export const SectionTitle: React.FC<{ title: string; hint?: string; right?: React.ReactNode }> = ({ title, hint, right }) => (
  <div className="flex items-end justify-between gap-3 mb-3">
    <div>
      <h2 className="pf-serif text-[22px] leading-tight text-[#23201c]">{title}</h2>
      {hint && <p className="text-[12.5px] text-[#8a8278] mt-0.5">{hint}</p>}
    </div>
    {right}
  </div>
);

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'dark' | 'soft' | 'ghost' | 'coral' | 'danger'; size?: 'sm' | 'md' };
export const Btn: React.FC<BtnProps> = ({ variant = 'dark', size = 'md', className, children, ...p }) => (
  <button
    type="button"
    {...p}
    className={cx(
      'inline-flex items-center justify-center gap-1.5 font-semibold rounded-full transition active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap',
      size === 'sm' ? 'text-[12.5px] px-3.5 h-9' : 'text-[13.5px] px-5 h-11',
      variant === 'dark' && 'bg-[#23201c] text-white hover:bg-black shadow-[0_6px_16px_-8px_rgba(0,0,0,0.5)]',
      variant === 'coral' && 'bg-[#e05a47] text-white hover:bg-[#cf4c3a] shadow-[0_6px_16px_-8px_rgba(224,90,71,0.7)]',
      variant === 'soft' && 'bg-[#f3eee6] text-[#23201c] hover:bg-[#ebe4d8]',
      variant === 'ghost' && 'text-[#5d564d] hover:bg-[#f3eee6]',
      variant === 'danger' && 'bg-[#fdecea] text-[#c0392b] hover:bg-[#f9dcd8]',
      className,
    )}
  >
    {children}
  </button>
);

export const IconBtn: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }> = ({ label, className, children, ...p }) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    {...p}
    className={cx('w-9 h-9 inline-flex items-center justify-center rounded-full text-[#5d564d] hover:bg-[#f3eee6] hover:text-[#23201c] transition', className)}
  >
    {children}
  </button>
);

export const Field: React.FC<React.PropsWithChildren<{ label: string; hint?: string; className?: string }>> = ({ label, hint, className, children }) => (
  <label className={cx('block', className)}>
    <span className="block text-[12px] font-semibold text-[#5d564d] mb-1.5">{label}</span>
    {children}
    {hint && <span className="block text-[11px] text-[#9a9288] mt-1">{hint}</span>}
  </label>
);

export const inputCls =
  'w-full h-11 px-3.5 rounded-2xl bg-[#faf8f4] border border-[#e8e1d5] text-[14px] text-[#23201c] placeholder:text-[#b3aba0] outline-none focus:border-[#23201c] focus:bg-white transition';

export const Chip: React.FC<{ active?: boolean; onClick?: () => void; children: React.ReactNode; color?: string; className?: string }> = ({ active, onClick, children, color, className }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={cx(
      'inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[12.5px] font-semibold border transition whitespace-nowrap',
      active ? 'bg-[#23201c] text-white border-[#23201c]' : 'bg-white text-[#5d564d] border-[#e8e1d5] hover:border-[#cfc6b8]',
      className,
    )}
  >
    {color && <span className="w-2.5 h-2.5 rounded-full" style={{ background: color }} />}
    {children}
  </button>
);

export const Progress: React.FC<{ value: number; color: string; className?: string }> = ({ value, color, className }) => (
  <div className={cx('h-2 rounded-full bg-[#f1ece3] overflow-hidden', className)}>
    <div className="h-full rounded-full transition-all" style={{ width: `${Math.max(0, Math.min(100, value * 100))}%`, background: color }} />
  </div>
);

export const Badge: React.FC<{ children: React.ReactNode; tone?: 'neutral' | 'coral' | 'amber' | 'sage' | 'violet'; className?: string }> = ({ children, tone = 'neutral', className }) => (
  <span
    className={cx(
      'inline-flex items-center gap-1 h-6 px-2.5 rounded-full text-[11px] font-semibold',
      tone === 'neutral' && 'bg-[#f3eee6] text-[#5d564d]',
      tone === 'coral' && 'bg-[#fdebe7] text-[#c2412f]',
      tone === 'amber' && 'bg-[#fdf3dc] text-[#a76a06]',
      tone === 'sage' && 'bg-[#e6f2ea] text-[#3f7a52]',
      tone === 'violet' && 'bg-[#efebfb] text-[#5b4bb5]',
      className,
    )}
  >
    {children}
  </span>
);

export const Modal: React.FC<React.PropsWithChildren<{ open: boolean; onClose: () => void; title: string; subtitle?: string; wide?: boolean; footer?: React.ReactNode }>> = ({
  open,
  onClose,
  title,
  subtitle,
  wide,
  footer,
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-[#23201c]/40 backdrop-blur-[2px] pf-fade" onClick={onClose} />
      <div
        className={cx(
          'relative w-full bg-[#fbf9f5] shadow-2xl flex flex-col max-h-[92dvh] rounded-t-[28px] sm:rounded-[28px] pf-rise',
          wide ? 'sm:max-w-3xl' : 'sm:max-w-lg',
        )}
      >
        <div className="flex items-start justify-between gap-3 px-5 sm:px-6 pt-5 pb-3">
          <div>
            <h3 className="pf-serif text-[22px] leading-tight text-[#23201c]">{title}</h3>
            {subtitle && <p className="text-[12.5px] text-[#8a8278] mt-0.5">{subtitle}</p>}
          </div>
          <IconBtn label="Fechar" onClick={onClose} className="-mr-1 -mt-1 bg-white border border-[#ece5da]">
            <X className="w-4 h-4" />
          </IconBtn>
        </div>
        <div className="px-5 sm:px-6 pb-5 overflow-y-auto">{children}</div>
        {footer && <div className="px-5 sm:px-6 py-4 border-t border-[#ece5da] bg-white/70 rounded-b-[28px] flex flex-wrap gap-2 justify-end">{footer}</div>}
      </div>
    </div>
  );
};

export const Stat: React.FC<{ icon: React.ReactNode; label: string; value: string; note?: string; tint: string }> = ({ icon, label, value, note, tint }) => (
  <Card className="p-4 sm:p-5">
    <div className="flex items-center gap-2.5">
      <span className="w-10 h-10 rounded-2xl flex items-center justify-center" style={{ background: tint }}>
        {icon}
      </span>
      <span className="text-[12px] font-semibold text-[#8a8278] leading-tight">{label}</span>
    </div>
    <div className="mt-3 text-[26px] sm:text-[28px] font-bold tracking-tight text-[#23201c] leading-none">{value}</div>
    {note && <div className="text-[11.5px] text-[#9a9288] mt-1.5">{note}</div>}
  </Card>
);
