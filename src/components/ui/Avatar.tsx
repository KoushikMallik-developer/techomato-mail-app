// Mid-tone fills that keep white initials above 4.5:1 in both themes.
const COLORS = ['#b4472e', '#2f6f8f', '#5b6b2e', '#8a4f9e', '#a35d0b', '#2e7d6b', '#4a5bb0', '#9c3b5a']

/** Stable color for a name; avatars and label dots share it. */
export const colorFor = (name: string) => COLORS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length]

export function Avatar({ name, className = 'size-8 text-sm' }: { name: string; className?: string }) {
  const color = colorFor(name)
  return (
    <span
      aria-hidden
      style={{ backgroundColor: color }}
      className={`inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold text-white ${className}`}
    >
      {name.trim().charAt(0).toUpperCase() || '?'}
    </span>
  )
}
