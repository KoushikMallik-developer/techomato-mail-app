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

export const registerSchema = z
  .object({
    full_name: z.string().trim().min(1, 'Enter your name').max(120),
    recovery_email: z.string().trim().min(1, 'Enter a recovery email').email('Enter a valid email address'),
    phone: z
      .string()
      .trim()
      .regex(/^(\+?[0-9 ()-]{7,20})?$/, 'Enter a valid phone number'),
    username: z
      .string()
      .trim()
      .toLowerCase()
      .min(3, 'Sorry, your username must be between 3 and 30 characters long.')
      .max(30, 'Sorry, your username must be between 3 and 30 characters long.')
      .regex(USERNAME_RE, 'Only letters (a-z), numbers (0-9) and periods (.) are allowed, not at the start or end.'),
    password: passwordSchema,
    confirm_password: z.string().min(1, 'Confirm your password'),
    accept_terms: z.literal(true, { error: 'You must agree to continue' }),
  })
  .refine((d) => d.password === d.confirm_password, {
    path: ['confirm_password'],
    message: "Those passwords didn't match. Try again.",
  })
  .refine((d) => d.username.length < 3 || !d.password.toLowerCase().includes(d.username.replace(/\./g, '')), {
    path: ['password'],
    message: "Don't include your username in your password",
  })

export type RegisterForm = z.infer<typeof registerSchema>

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
