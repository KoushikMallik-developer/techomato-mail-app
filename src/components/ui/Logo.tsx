import { useId } from 'react'

/** Techomato Email mark: a faceted tomato envelope. Source: public/favicon.svg. */
export function LogoMark({ className = 'size-8' }: { className?: string }) {
  const clip = useId()
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <defs>
        <clipPath id={clip}>
          <rect x="3" y="9" width="42" height="30" rx="10" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <rect x="3" y="9" width="42" height="30" fill="#c93d24" />
        <path d="M3 39 24 22l21 17z" fill="#ec6a50" />
        <path d="M3 39 18.5 26.5 3 16z" fill="#da4b31" />
        <path d="M45 39 29.5 26.5 45 16z" fill="#b5351e" />
        <path d="M3 9h42L24 25.5z" fill="#9b2b16" />
      </g>
    </svg>
  )
}

export function Logo({ className = '', tone = 'default' }: { className?: string; tone?: 'default' | 'shell' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark />
      <span className={`whitespace-nowrap text-[19px] font-semibold leading-none tracking-[-0.01em] ${tone === 'shell' ? 'text-on-shell' : 'text-fg'}`}>
        Techomato Email
      </span>
    </span>
  )
}
