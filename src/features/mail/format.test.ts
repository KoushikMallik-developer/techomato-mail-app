import { describe, expect, it } from 'vitest'
import { dateGroup } from './format'

describe('dateGroup', () => {
  const now = new Date('2026-11-20T10:00:00Z')
  it.each([
    ['2026-11-20T01:00:00Z', 'Today'],
    ['2026-11-19T23:00:00Z', 'Yesterday'],
    ['2026-11-14T12:00:00Z', 'Last 7 days'],
    ['2026-11-02T12:00:00Z', 'Earlier this month'],
    ['2026-08-02T12:00:00Z', 'August'],
    ['2025-12-31T12:00:00Z', '2025'],
    [null, 'Older'],
  ])('%s -> %s', (iso, group) => expect(dateGroup(iso, 'UTC', now)).toBe(group))

  it('uses the user\'s time zone for the day boundary', () => {
    // 23:30 UTC on the 19th is already the 20th in Kolkata
    expect(dateGroup('2026-11-19T23:30:00Z', 'Asia/Kolkata', now)).toBe('Today')
    expect(dateGroup('2026-11-19T23:30:00Z', 'UTC', now)).toBe('Yesterday')
  })
})
