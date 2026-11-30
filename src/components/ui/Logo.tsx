/** TMail mark: a "T" folded into an envelope flap. */
export function LogoMark({ className = 'size-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <rect width="48" height="48" rx="12" fill="#0b57d0" />
      <path d="M10 15h28v4H26v17h-4V19H10z" fill="#fff" />
      <path d="M10 23l14 9 14-9v4l-14 9-14-9z" fill="#c2e7ff" />
    </svg>
  )
}

export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark />
      <span className="text-[22px] leading-none text-fg-muted">
        <span className="font-medium text-fg">T</span>Mail
      </span>
    </span>
  )
}
