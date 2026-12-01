// Mid-tone category hues that keep white initials above 4.5:1 in both themes. Avatars, label dots and
// attachment icons share them; on dark surfaces, use them as icons/dots with dark:brightness-150.
export const HUES = {
  tomato: '#b4472e',
  ocean: '#2f6f8f',
  olive: '#5b6b2e',
  plum: '#8a4f9e',
  amber: '#a35d0b',
  teal: '#2e7d6b',
  indigo: '#4a5bb0',
  rose: '#9c3b5a',
}
const COLORS = Object.values(HUES)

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
