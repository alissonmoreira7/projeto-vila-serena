import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'
import { cx } from '../lib/format'

type Variant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger' | 'danger-soft'
type Size = 'sm' | 'md' | 'lg' | 'xl'

const variants: Record<Variant, string> = {
  primary: 'bg-accent text-white shadow-[0_6px_16px_-8px_rgb(29_39_66/.6)] hover:bg-accent-strong',
  accent: 'bg-accent text-white hover:bg-accent-strong',
  secondary: 'bg-surface text-ink border border-line-strong hover:border-accent/50 hover:text-accent-strong',
  ghost: 'text-muted hover:text-ink hover:bg-ink/5',
  danger: 'bg-danger text-white hover:bg-danger/90',
  'danger-soft': 'bg-danger-soft text-danger hover:bg-danger/15',
}
const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-[13px] gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-5 text-[15px] gap-2 rounded-xl',
  xl: 'h-14 px-6 text-[16px] gap-2.5 rounded-2xl',
}

export function Button({
  variant = 'secondary', size = 'md', className, icon, children, ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size; icon?: ReactNode }) {
  return (
    <button
      {...rest}
      className={cx(
        'focus-ring inline-flex shrink-0 items-center justify-center font-semibold tracking-[-0.005em] transition-[background-color,border-color,color,box-shadow] duration-150 disabled:opacity-45',
        variants[variant], sizes[size], className,
      )}
    >
      {icon}
      {children}
    </button>
  )
}

export function Card({ className, children, as: Tag = 'section' }: { className?: string; children: ReactNode; as?: 'section' | 'div' }) {
  return <Tag className={cx('rounded-3xl bg-surface shadow-soft', className)}>{children}</Tag>
}

export function CardHeader({ title, description, action, className }: { title: ReactNode; description?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cx('flex items-start justify-between gap-4 px-5 pt-5 sm:px-6', className)}>
      <div className="min-w-0">
        <h2 className="display text-[17px] font-semibold">{title}</h2>
        {description && <p className="mt-0.5 max-w-prose text-[13.5px] text-muted">{description}</p>}
      </div>
      {action}
    </div>
  )
}

type Tone = 'neutral' | 'accent' | 'warn' | 'danger' | 'ok' | 'info' | 'dark'
const tones: Record<Tone, string> = {
  neutral: 'bg-ink/[0.06] text-ink-soft',
  accent: 'bg-accent-soft text-accent-strong',
  warn: 'bg-warn-soft text-warn',
  danger: 'bg-danger-soft text-danger',
  ok: 'bg-ok-soft text-ok',
  info: 'bg-info-soft text-info',
  dark: 'bg-accent text-white',
}
export function Badge({ tone = 'neutral', children, className, dot }: { tone?: Tone; children: ReactNode; className?: string; dot?: boolean }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1 text-[11.5px] font-semibold', tones[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}

export function Field({ label, hint, error, children, className, aside }: {
  label: ReactNode; hint?: ReactNode; error?: string | null; children: ReactNode; className?: string; aside?: ReactNode
}) {
  return (
    <label className={cx('block', className)}>
      <span className="mb-1.5 flex items-center justify-between gap-2 text-[13px] font-semibold text-ink-soft">
        {label}
        {aside}
      </span>
      {children}
      {error ? <span className="mt-1.5 block text-[12.5px] font-medium text-danger">{error}</span>
        : hint ? <span className="mt-1.5 block text-[12.5px] text-muted">{hint}</span> : null}
    </label>
  )
}

const inputBase =
  'w-full rounded-xl border border-line bg-[#f7f9fd] px-3.5 text-[15px] text-ink shadow-[inset_0_1px_1px_rgb(11_35_64/.04)] placeholder:text-faint transition-colors focus:border-accent focus:bg-surface focus:outline-none focus:ring-4 focus:ring-accent/10 disabled:bg-paper disabled:text-muted'

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...rest} className={cx(inputBase, 'h-11', className)} />
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...rest} className={cx(inputBase, 'h-11 appearance-none bg-[length:16px] bg-[right_12px_center] bg-no-repeat pr-9', className)}
      style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%236b6f78' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }}>
      {children}
    </select>
  )
}

export function Textarea({ className, ...rest }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...rest} className={cx(inputBase, 'min-h-24 py-2.5', className)} />
}

export function PageHeader({ title, description, actions, meta }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; meta?: ReactNode }) {
  return (
    <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {meta && <p className="mb-1.5 text-[13.5px] text-muted first-letter:uppercase">{meta}</p>}
        <h1 className="display text-[30px] font-semibold leading-[1.08] sm:text-[36px]">{title}</h1>
        {description && <p className="mt-2 max-w-[62ch] text-[15px] text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  )
}

export function Empty({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <div className="mb-3 grid size-12 place-items-center rounded-2xl bg-paper text-faint">{icon}</div>
      <p className="font-semibold">{title}</p>
      {text && <p className="mt-1 max-w-sm text-[13.5px] text-muted">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Segmented<T extends string>({ value, onChange, options, className }: {
  value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; className?: string
}) {
  return (
    <div className={cx('inline-flex rounded-xl bg-accent-soft p-1', className)}>
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)}
          className={cx('focus-ring rounded-lg px-3 py-1.5 text-[13px] font-semibold transition-colors',
            value === o.value ? 'bg-surface text-accent shadow-sm' : 'text-muted hover:text-ink')}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Chip({ active, onClick, children }: { active?: boolean; onClick?: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick}
      className={cx('focus-ring h-10 rounded-xl border px-3.5 text-[14px] font-medium transition-colors',
        active ? 'border-accent bg-accent text-white' : 'border-line-strong bg-surface text-ink-soft hover:border-accent/50')}>
      {children}
    </button>
  )
}

export function Notice({ tone = 'info', icon, title, children, className }: {
  tone?: 'info' | 'warn' | 'danger' | 'ok' | 'neutral'; icon?: ReactNode; title?: ReactNode; children?: ReactNode; className?: string
}) {
  const map = {
    info: 'bg-info-soft text-info border-info/15',
    warn: 'bg-warn-soft text-warn border-warn/15',
    danger: 'bg-danger-soft text-danger border-danger/20',
    ok: 'bg-ok-soft text-ok border-ok/15',
    neutral: 'bg-paper text-ink-soft border-line',
  }
  return (
    <div className={cx('flex gap-3 rounded-xl border px-4 py-3 text-[13.5px]', map[tone], className)}>
      {icon && <span className="mt-0.5 shrink-0">{icon}</span>}
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cx(!!title && 'mt-0.5', 'opacity-90')}>{children}</div>}
      </div>
    </div>
  )
}

export function Steps({ items }: { items: { label: string; done: boolean }[] }) {
  return (
    <ol className="flex flex-wrap gap-x-4 gap-y-2">
      {items.map((s, i) => (
        <li key={s.label} className={cx('flex items-center gap-2 text-[13px] font-medium', s.done ? 'text-ok' : 'text-faint')}>
          <span className={cx('grid size-5 place-items-center rounded-full text-[11px] font-bold',
            s.done ? 'bg-ok text-white' : 'border border-line-strong text-faint')}>
            {s.done ? '✓' : i + 1}
          </span>
          {s.label}
        </li>
      ))}
    </ol>
  )
}
