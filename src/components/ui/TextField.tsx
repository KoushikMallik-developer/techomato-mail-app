import { AlertCircle } from 'lucide-react'
import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
  hint?: ReactNode
  suffix?: ReactNode
}

/** Compact field (selects, filters, inline inputs) for forms denser than TextField's 56px; focus uses the global outline. */
export const fieldClass = 'h-9 pointer-coarse:h-11 rounded-lg border border-divider bg-surface px-3 text-sm text-fg hover:border-outline'

/** Outlined text field with a floating label. */
export const TextField = forwardRef<HTMLInputElement, Props>(function TextField(
  { label, error, hint, suffix, className = '', id, ...rest },
  ref,
) {
  const autoId = useId()
  const inputId = id ?? autoId
  const describedBy = error || hint ? `${inputId}-desc` : undefined
  return (
    <div className={className}>
      <div className="relative flex items-center">
        <input
          ref={ref}
          id={inputId}
          placeholder=" "
          aria-invalid={!!error}
          aria-describedby={describedBy}
          className={`peer h-14 w-full rounded-lg bg-transparent px-[15px] pt-1 text-base text-fg outline-none transition-[border-color]
            border ${error ? 'border-error focus:border-2 focus:border-error' : 'border-outline focus:border-2 focus:border-primary'}
            focus:px-[14px] ${suffix ? 'pr-36' : ''}`}
          {...rest}
        />
        <label
          htmlFor={inputId}
          className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 bg-surface px-1 text-base transition-all duration-150
            peer-focus:top-0 peer-focus:text-xs peer-[:not(:placeholder-shown)]:top-0 peer-[:not(:placeholder-shown)]:text-xs
            ${error ? 'text-error' : 'text-fg-muted peer-focus:text-primary'}`}
        >
          {label}
        </label>
        {suffix && <span className="pointer-events-none absolute right-4 text-base text-fg-muted">{suffix}</span>}
      </div>
      {(error || hint) && (
        <div id={describedBy} className={`mt-1 flex items-start gap-2 px-1 text-xs ${error ? 'text-error' : 'text-fg-muted'}`}>
          {error && <AlertCircle aria-hidden className="mt-px size-4 shrink-0" />}
          <span>{error ?? hint}</span>
        </div>
      )}
    </div>
  )
})
