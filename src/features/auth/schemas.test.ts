import { describe, expect, it } from 'vitest'
import { newPasswordSchema, newUserSchema } from './schemas'

const valid = { full_name: 'Jane Roe', username: 'Jane.Roe', recovery_email: 'Jane@Example.org' }
const firstError = (data: object) => {
  const r = newUserSchema.safeParse({ ...valid, ...data })
  return r.success ? null : r.error.issues[0].message
}

describe('newUserSchema', () => {
  it('normalizes the address and recovery email', () => {
    expect(newUserSchema.parse(valid)).toEqual({ full_name: 'Jane Roe', username: 'jane.roe', recovery_email: 'jane@example.org' })
    expect(newUserSchema.parse({ ...valid, username: 'jane.roe@techomato.com' }).username).toBe('jane.roe')
  })

  it.each(['a..b', '.abc', 'abc.', 'ab', 'has space', 'x'.repeat(31), 'jane@other.com'])('rejects address %s', (username) => {
    expect(firstError({ username })).not.toBeNull()
  })

  it('needs a personal recovery email', () => {
    expect(firstError({ recovery_email: 'nope' })).toMatch(/valid email/)
    expect(firstError({ recovery_email: 'jane@techomato.com' })).toMatch(/personal email/)
  })
})

describe('newPasswordSchema', () => {
  const err = (password: string, confirm_password = password) => {
    const r = newPasswordSchema.safeParse({ password, confirm_password })
    return r.success ? null : r.error.issues[0].message
  }

  it('enforces the password policy and a matching confirmation', () => {
    expect(err('Correct-horse-42')).toBeNull()
    expect(err('short1')).toMatch(/10 characters/)
    expect(err('onlyletters-x')).toMatch(/letters and numbers/)
    expect(err('password123')).toMatch(/too common/)
    expect(err('Correct-horse-42', 'Different-pass-1')).toMatch(/didn't match/)
  })
})
