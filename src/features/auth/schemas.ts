import { z } from 'zod'

// Mirrors the backend rules (app/schemas/auth.py); the server stays the authority.
export const USERNAME_RE = /^[a-z0-9](?:[a-z0-9]|\.(?!\.)){1,28}[a-z0-9]$/
const COMMON = new Set(['password', 'password1', 'password123', '123456789', '1234567890', 'qwerty123', 'qwertyuiop'])

export const passwordSchema = z
  .string()
  .min(10, 'Use 10 characters or more for your password')
  .max(128, 'Use 128 characters or fewer')
  .refine((p) => /[A-Za-z]/.test(p) && /\d/.test(p), 'Use a mix of letters and numbers')
  .refine((p) => !COMMON.has(p.toLowerCase()), 'This password is too common. Try another.')

const DOMAIN = import.meta.env.VITE_MAIL_DOMAIN || 'techomato.com'

/** Admin console → New user. The employee picks their own password from the emailed setup link. */
export const newUserSchema = z.object({
  full_name: z.string().trim().min(1, 'Enter their full name').max(120),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .transform((v) => (v.endsWith(`@${DOMAIN}`) ? v.slice(0, -DOMAIN.length - 1) : v))
    .pipe(z.string().regex(USERNAME_RE, 'Use 3–30 letters (a-z), numbers and periods, not at the start or end.')),
  recovery_email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Enter a valid email address')
    .refine((v) => !v.endsWith(`@${DOMAIN}`), `Use a personal email, not @${DOMAIN}: the setup link is sent there.`),
})

export const identifierSchema = z.object({
  identifier: z.string().trim().min(1, 'Enter an email or username'),
})

export const loginPasswordSchema = z.object({ password: z.string().min(1, 'Enter a password') })

export const newPasswordSchema = z
  .object({ password: passwordSchema, confirm_password: z.string() })
  .refine((d) => d.password === d.confirm_password, {
    path: ['confirm_password'],
    message: "Those passwords didn't match. Try again.",
  })
