import { describe, expect, it } from 'vitest'
import { linkHref } from './Editor'

describe('linkHref', () => {
  it('accepts web and mail addresses, adding https:// or mailto:', () => {
    expect(linkHref('example.com/a')).toBe('https://example.com/a')
    expect(linkHref(' https://techomato.com ')).toBe('https://techomato.com')
    expect(linkHref('ana@techomato.com')).toBe('mailto:ana@techomato.com')
  })
  it('rejects anything that is not a real web or mail address', () => {
    for (const bad of ['', 'hello', 'javascript:alert(1)', 'mailto:nobody', 'https://', 'not a url.com']) expect(linkHref(bad)).toBeNull()
  })
})
