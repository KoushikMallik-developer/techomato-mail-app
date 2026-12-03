# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two groups use the same app, equally:

- **Techomato staff** with `@techomato.com` work mailboxes, handling business email through the day, the way an office uses Outlook.
- **Admins** who create every account: there is no public sign-up. An admin enters the employee's name, `@techomato.com` address and personal recovery email; the employee gets a setup link there to verify the account and choose a password.

People read and write mail on phones and desktops equally; both must feel first-class.

## Product Purpose

Techomato Email is the webmail client for Techomato's own self-hosted mail server. It lets people read, search, organise and send mail at `email.techomato.com` without installing anything, and lets admins create accounts and run abuse controls from the same app. It is for Techomato employees only. Success: people choose Techomato Email over Thunderbird/phone mail apps for their `@techomato.com` mailbox.

## Positioning

A full webmail client on Techomato's own infrastructure: mail stays on Techomato's server (Postfix, Dovecot, Maildir), and existing mailbox owners sign in with their existing mailbox password. It is expected to match the depth of Gmail and Outlook web, not a lightweight viewer.

## Operating Context

- Mail lives in the server's IMAP folders (Inbox, Drafts, Sent, Junk, Trash, Archive, user labels); Techomato Email reads it live and updates via IMAP IDLE over a WebSocket.
- Sending goes through the existing Postfix 587 with an undo-send window; outgoing mail is per-user rate limited (50 recipients/day by default).
- The same mailbox is often open in Thunderbird or a phone app at the same time.
- Admins (admin / super admin roles) use the Admin console to create and manage users, and for the audit log and abuse view.

## Capabilities and Constraints

- Existing: sign-in (incl. linking an existing mailbox), admin-created accounts with an emailed setup link (`/activate`), password reset via recovery email, mailbox list with folders and labels, message reader, compose (dock + windows, attachments up to 25 MB, forward attachments, signatures, undo send), search, contacts, settings (general, account, labels, contacts, security/sessions), admin console.
- Stack: React 18 + TypeScript + Vite + Tailwind 4 + Redux Toolkit/RTK Query, lucide-react icons. Hosted on Vercel; strict CSP in `vercel.json` (scripts from self only; fonts from Google Fonts allowed).
- Preferences already modelled per user: theme (system/light/dark), density, page size, language, timezone.
- No CAPTCHA anywhere.

## Brand Commitments

None fixed: the name "Techomato Email" stays; logo and visual identity may be redesigned.

## Evidence on Hand

No testimonials, customer logos or usage numbers exist; do not invent any.

## Product Principles

1. Mail is the work: reading, triaging and replying must be fast and calm on both phone and desktop.
2. Familiar where it counts: people come from Gmail and Outlook; their muscle memory (folders, reading pane, compose, shortcuts) should carry over.
3. Nothing is lost: drafts, undo send, and the server's mail are always safe.
4. One app for the whole company: staff and admins share it without the UI getting in each other's way.

## Accessibility & Inclusion

Keyboard and screen-reader use must work throughout (existing components use roles/labels; tests query by role). Respect light/dark and reduced-motion preferences.
