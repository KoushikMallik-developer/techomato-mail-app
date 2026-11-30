import type { Address } from './mailApi'

const sameDay = (a: Date, b: Date, timeZone: string) =>
  a.toLocaleDateString('en-CA', { timeZone }) === b.toLocaleDateString('en-CA', { timeZone })

/** Gmail list dates: "4:48 PM" today, "Nov 30" this year, "11/30/25" before that. */
export function listDate(iso: string | null, timeZone: string, now = new Date()): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (sameDay(d, now, timeZone)) return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', timeZone })
  const year = (x: Date) => x.toLocaleDateString('en-CA', { year: 'numeric', timeZone })
  if (year(d) === year(now)) return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone })
  return d.toLocaleDateString(undefined, { year: '2-digit', month: 'numeric', day: 'numeric', timeZone })
}

export function fullDate(iso: string | null, timeZone: string): string {
  if (!iso) return ''
  return new Date(iso).toLocaleString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone,
  })
}

export const displayName = (a: Address | undefined) => a?.name || a?.email || '(unknown sender)'

export function fileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  if (bytes < 1024 ** 3) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  return `${+(bytes / 1024 ** 3).toFixed(2)} GB`
}
