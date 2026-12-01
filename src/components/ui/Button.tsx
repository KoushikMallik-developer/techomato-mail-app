import type { LucideIcon } from 'lucide-react'
import type { ButtonHTMLAttributes } from 'react'

type Variant = 'filled' | 'text' | 'tonal' | 'outlined' | 'danger'

const variants: Record<Variant, string> = {
  filled: 'bg-primary text-on-primary shadow-[0_1px_2px_rgba(0,0,0,.18)] hover:bg-primary-hover active:shadow-none disabled:bg-fg/10 disabled:text-fg/40 disabled:shadow-none',
  text: 'text-primary hover:bg-primary/10 disabled:text-fg/40',
  tonal: 'bg-primary-container text-fg hover:bg-primary/20 disabled:opacity-50',
  outlined: 'border border-divider bg-surface text-fg hover:border-outline hover:bg-hover disabled:opacity-50',
  danger: 'bg-error text-surface hover:opacity-90 disabled:opacity-50',
}

export function Button({
  variant = 'filled',
  className = '',
  type = 'button',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type={type}
      className={`inline-flex h-9 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold
        transition-[background-color,box-shadow] disabled:cursor-not-allowed ${variants[variant]} ${className}`}
      {...rest}
    />
  )
}

export function IconButton({
  label,
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-fg-muted transition-colors
        hover:bg-hover hover:text-fg active:bg-fg/10 disabled:pointer-events-none disabled:opacity-40 ${className}`}
      {...rest}
    />
  )
}

/**
 * Command-bar button: icon, plus its label when the bar's container is wide enough
 * (Outlook's ribbon). The parent sets `@container`.
 */
export function ToolButton({
  label,
  icon: Icon,
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; icon: LucideIcon }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex h-9 shrink-0 items-center gap-2 rounded-lg px-2 text-sm text-fg-muted transition-colors
        hover:bg-hover hover:text-fg active:bg-fg/10 disabled:pointer-events-none disabled:opacity-40 @2xl:px-2.5 ${className}`}
      {...rest}
    >
      <Icon className="size-[18px] shrink-0" aria-hidden />
      <span className="hidden whitespace-nowrap text-fg @2xl:inline">{label}</span>
    </button>
  )
}
