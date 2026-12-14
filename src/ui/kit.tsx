import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Variant = 'primary' | 'default' | 'ghost' | 'danger'

const VARIANT: Record<Variant, string> = {
  primary: 'bg-fg text-bg hover:bg-fg-2 border-transparent',
  default: 'bg-surface-2 text-fg border-line hover:border-line-strong',
  ghost: 'bg-transparent text-fg-2 border-transparent hover:text-fg hover:bg-surface-2',
  danger: 'bg-transparent text-red border-red/50 hover:bg-red-bg',
}

export function Button({
  variant = 'default',
  size = 'md',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' }) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-md border font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40 ${
        size === 'sm' ? 'h-8 px-3 text-[13px]' : 'h-9 px-4 text-[13.5px]'
      } ${VARIANT[variant]} ${className}`}
    />
  )
}

export type Tone = 'ok' | 'red' | 'amber' | 'muted' | 'plain'

const TONE: Record<Tone, string> = {
  ok: 'text-ok bg-ok/10',
  red: 'text-red bg-red-bg',
  amber: 'text-amber bg-amber-bg',
  muted: 'text-fg-3 bg-surface-2',
  plain: 'text-fg-2 bg-surface-2',
}

export function Badge({ tone = 'plain', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`inline-flex h-6 items-center rounded px-2 text-[12px] font-medium whitespace-nowrap ${TONE[tone]}`}>{children}</span>
}

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[22px] font-semibold tracking-[-0.01em] text-fg">{title}</h1>
        {description && <p className="mt-1 max-w-[70ch] text-[14px] leading-relaxed text-fg-2">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-lg border border-line bg-surface ${className}`}>{children}</div>
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="px-4 py-10 text-center text-[14px] text-fg-3">{children}</p>
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T
  options: { value: T; label: ReactNode }[]
  onChange: (v: T) => void
  label: string
}) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex rounded-md border border-line bg-surface p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          type="button"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={`inline-flex h-8 items-center gap-2 rounded px-3 text-[13px] transition-colors ${
            value === o.value ? 'bg-surface-2 text-fg' : 'text-fg-3 hover:text-fg'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
