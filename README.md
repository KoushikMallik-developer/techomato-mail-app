# Techomato Email — web app

Gmail-style webmail UI for Techomato. React 18 + TypeScript + Vite + Tailwind 4 + Redux Toolkit.
Backend: [`techomato-mail-api`](../techomato-mail-api) — architecture and roadmap live in its `docs/`.

## Run locally

Requires Node 20+ and the API running on `127.0.0.1:8000` (see the API README).

```bash
npm install
npm run dev          # http://localhost:5173 — /api is proxied to the API, so cookies are same-origin
```

| Command | What it does |
|---|---|
| `npm test` | Vitest + Testing Library (auth, sign-up, guards, mailbox, reader, compose, search, admin) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run build` | Typecheck + production build into `dist/` |

## Deploy (Vercel)

1. Import this repo in Vercel (framework: Vite — `vercel.json` sets build, SPA rewrites and security headers).
2. Environment variables (Production): `VITE_API_BASE_URL=https://api.email.techomato.com/api/v1`,
   `VITE_MAIL_DOMAIN=techomato.com`.
3. Domain: `email.techomato.com`. It must share the `techomato.com` site with the API so the API's
   `SameSite=Lax` cookies are sent.
4. CI (`.github/workflows/ci.yml`) runs typecheck, tests, build and `npm audit` on every push.
5. If you edit the inline theme script in `index.html`, recompute its `sha256-…` in the CSP in `vercel.json`
   (and update `connect-src` if the API hostname changes).

## Structure

```
src/
  app/store.ts             Redux store + typed hooks
  lib/api.ts               Axios: cookies, CSRF header, single-flight token refresh
  features/auth/           API client, slice, Zod schemas, types
  features/mail/           mailApi (RTK Query), folders, useRealtime (WebSocket → cache invalidation)
  features/compose/        composeSlice (windows), drafts/send client, reply/forward quoting
  features/admin/          admin console API
  features/ui/toastSlice   Snackbars
  components/ui|auth|layout  Reusable pieces: TextField, Button, Dialog, AuthCard, TopBar, Sidebar…
  pages/                   Landing, auth, mailbox, message, search, settings, admin, legal
  routes/guards.tsx        RequireAuth / RedirectIfAuthed / RequireAdmin (UX only — the API enforces auth)
```
