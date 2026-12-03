import { describe, expect, it } from 'vitest'
import { buildSignature } from './signatureTemplates'

const f = { name: 'Ana <Lee>', title: 'Designer', company: 'Techomato', location: '' }

describe('buildSignature', () => {
  it('escapes input, skips empty lines and points logos at the app origin', () => {
    const html = buildSignature('techomato', f, 'https://email.techomato.com')
    expect(html).toContain('Ana &lt;Lee&gt;')
    expect(html).not.toContain('<Lee>')
    expect(html).toContain('src="https://email.techomato.com/email/techomato-logo.png"')
    expect(html).not.toContain('font-size:13px') // empty location line left out
  })

  it('has no logo cell or divider in the plain style', () => {
    const html = buildSignature('plain', f, 'https://x')
    expect(html).not.toContain('<img')
    expect(html).not.toContain('border-left')
  })
})
