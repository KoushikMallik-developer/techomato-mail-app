import type { ButtonHTMLAttributes } from 'react'

type Variant = 'filled' | 'text' | 'tonal' | 'outlined' | 'danger'

const variants: Record<Variant, string> = {
  filled: 'bg-primary text-on-primary hover:bg-primary-hover hover:shadow-sm disabled:bg-fg/10 disabled:text-fg/40',
  text: 'text-primary hover:bg-primary/10 disabled:text-fg/40',
  tonal: 'bg-primary-container text-fg hover:shadow-sm disabled:opacity-50',
  outlined: 'border border-outline text-primary hover:bg-primary/10 disabled:opacity-50',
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
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-full px-6 text-sm font-medium tracking-[0.01em]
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
      className={`inline-flex size-10 shrink-0 items-center justify-center rounded-full text-fg-muted transition-colors
        hover:bg-hover disabled:opacity-40 ${className}`}
      {...rest}
    />
  )
}
