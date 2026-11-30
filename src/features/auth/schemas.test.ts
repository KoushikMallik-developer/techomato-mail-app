import { describe, expect, it } from 'vitest'
import { registerSchema } from './schemas'

const valid = {
  full_name: 'John Doe',
  recovery_email: 'john@example.org',
  phone: '',
  username: 'John.Doe',
  password: 'Correct-horse-42',
  confirm_password: 'Correct-horse-42',
  accept_terms: true as const,
}

const firstError = (data: object) => {
  const r = registerSchema.safeParse({ ...valid, ...data })
  return r.success ? null : r.error.issues[0].message
}

describe('registerSchema', () => {
  it('accepts a valid form and lowercases the username', () => {
    const r = registerSchema.parse(valid)
    expect(r.username).toBe('john.doe')
  })

  it.each(['a..b', '.abc', 'abc.', 'ab', 'has space', 'x'.repeat(31)])('rejects username %s', (username) => {
    expect(firstError({ username })).not.toBeNull()
  })

  it('enforces password policy', () => {
    expect(firstError({ password: 'short1', confirm_password: 'short1' })).toMatch(/10 characters/)
    expect(firstError({ password: 'onlyletters-x', confirm_password: 'onlyletters-x' })).toMatch(/letters and numbers/)
    expect(firstError({ password: 'password123', confirm_password: 'password123' })).toMatch(/too common/)
  })

  it('requires matching passwords and no username inside the password', () => {
    expect(firstError({ confirm_password: 'Different-pass-1' })).toMatch(/didn't match/)
    expect(firstError({ password: 'johndoe-secret-9', confirm_password: 'johndoe-secret-9' })).toMatch(/username/)
  })

  it('requires terms acceptance', () => {
    expect(firstError({ accept_terms: false })).toMatch(/agree/)
  })
})
