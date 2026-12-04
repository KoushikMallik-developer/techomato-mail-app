# Design

Techomato Email's visual system, "Tomato & Ink". It is a full webmail client in the Gmail/Outlook tradition, with its own identity: an ink app bar, white work panes on a cool ground, and one tomato accent. Tokens live in `src/index.css`. Components use only the token names, so light and dark stay in sync.

## Principles

- **Familiar first.** The layout, navigation and controls follow Gmail and Outlook web, so habits from those apps carry over. Techomato Email's identity comes from color, type, density and one signature move. It never changes how things work.
- **Tomato means "act here" or "new".** It is used for primary actions (Compose, Send), the selected folder, unread markers and the focus ring. It is not decoration.
- **Mail stays calm.** Read rows recede, unread rows stand forward, and there are no ornamental effects.

## Color tokens

Tokens live in `@theme` in `src/index.css`; each `--color-x` is the Tailwind class `bg-x` / `text-x` / `border-x`. `.dark` swaps the values. Components use the classes, never raw hex.

| Token | Light | Dark | Job |
|---|---|---|---|
| `--color-bg` | `#eceff2` | `#0f1317` | Ground behind the panes and the sidebar |
| `--color-shell` | `#1c2229` | `#0f1317` | Top app bar (admin header, compose title bar) |
| `--color-on-shell` / `--color-on-shell-muted` | `#f4f5f6` / `#b3bcc6` | `#e8eaed` / `#9aa3ad` | Text and icons on the shell |
| `--color-shell-field` | white 10% | white 7% | Search field on the shell |
| `--color-surface` | `#ffffff` | `#181d23` | Work panes, unread rows, cards |
| `--color-surface-2` | `#f1f3f5` | `#222930` | Chips, skeletons, quiet fills |
| `--color-surface-3` | `#f7f8f9` | `#1c2228` | Read rows, notices |
| `--color-fg` / `--color-fg-muted` / `--color-fg-subtle` | `#1c2229` / `#4b5561` / `#5f6974` | `#e8eaed` / `#b6bec7` / `#8f99a3` | Text, from strongest to quietest |
| `--color-divider` / `--color-outline` | `#e2e5e9` / `#848d97` | `#2b333b` / `#6f7882` | Hairlines / control borders on hover |
| `--color-primary` | `#c93d24` | `#ff8a70` | Tomato: actions, unread, focus, selection |
| `--color-primary-container` | `#fbe3dc` | `#4a2119` | Active folder, selected or open row |
| `--color-star` | `#e0a100` | `#f5c04a` | Starred |
| `--color-error` / `--color-success` | `#b42318` / `#196a3d` | `#ff8f86` / `#6fd49a` | States: always paired with an icon or words |

| `--color-ink` | `#1c2229` | `#1c2229` | Brand panels that stay ink in both themes: sign-in art, product mock |

`ProductPreview.tsx` (the landing mock) repeats the light values as hex on purpose, so it always shows the light theme. When a light colour above changes, change it there too.
| `--color-scrim` | black 40% | black 40% | Behind dialogs, the mobile drawer and maximised compose |

Category hues (`HUES` in `Avatar.tsx`): 8 mid-tone fills shared by avatars, label dots and attachment icons, so white initials stay readable in both themes. Used as a dot or icon on a dark surface, add `dark:brightness-150` (5:1+ on `--color-surface`).

## Type

- System UI stack (`ui-sans-serif, system-ui, Segoe UI, Roboto…`). No web fonts are loaded, so the CSP has `font-src 'self'`.
- Base size 14px. Scale: `text-2xs` 10 (badges), `text-xs` 12 (meta), `text-sm` 14 (body), `text-md` 15 (search, avatar initials, landing buttons), `text-lg` 18 semibold (pane titles), 22 semibold (message subject), `text-title` 28 and `text-display` 32 semibold (auth, legal and landing headings), 56 (landing hero only). `text-2xs`, `text-md`, `text-title` and `text-display` are project tokens; the 40–60px landing sizes stay one-off.
- Weights: 400 body, 600 for labels, buttons and titles, 700 for unread sender, unread subject and counts.
- Dates and counts are `tabular-nums`.

## Shape, depth, motion

- **Radii:** 8px on buttons, inputs, nav items and menus; 12px on panes, dialogs and compose; full circles for avatars only. One exception: the sign-in card is 28px, a deliberate hero shape.
- **Shadows:** offset plus soft blur, never a halo, and only from the scale in `@theme`, smallest to largest: `shadow-pane`, `shadow-lift` (filled buttons), `shadow-raised` (open search), `shadow-cta` (tomato Compose), `shadow-float` (toasts, mobile compose button), `shadow-menu` (dropdowns), `shadow-card` (landing cards), `shadow-overlay` (dialogs, compose), `shadow-drawer` and `shadow-up` (directional), `shadow-hero` (sign-in card). Pick the nearest one; don't add a one-off.
- **Motion:** 150–200ms ease-out, for state only: `animate-pop` (menus), `animate-drawer` (mobile drawer), `animate-slide-up` (toasts), `animate-indeterminate` (sign-in progress bar), Tailwind's `animate-pulse` (skeletons). `prefers-reduced-motion` disables all of it.
- **Button states:** hover changes colour, press is `active:brightness-95` (icon buttons darken to `bg-fg/10`), disabled is 50% opacity with no shadow, on every variant.
- **Browser surfaces:** text selection uses `--color-primary-container`, the caret is tomato, and scrollbars are thin and tinted.

## Layout

- **Shell:** a 56px ink app bar (menu, logo, search up to 680px wide, help, settings, account), a 256px sidebar that collapses to a 68px rail on desktop and becomes a drawer on mobile, and a framed work surface.
- **Sidebar:** a full-width tomato Compose button, then a "Folders" group showing all seven system folders, then a "Labels" group with colored dots, then the storage meter.
  - Unread counts are tomato. The Drafts total is muted.
  - The collapsed rail shows a tomato dot for unread.
- **Signature move:** the reading pane. From 1280px wide, the list (400px by default; drag the divider for 320–600px, never more than half) sits beside the open message. Below that width you see either the list or the message, never both.
  - Routes nest under `MailView`, so the list never remounts while you read.
- **Message row:**
  - Avatar, sender and date on line 1; subject, preview and star on line 2.
  - Unread rows get a tomato dot, bold sender and subject, and a tomato date.
  - On hover, the avatar turns into a checkbox and archive, delete and read/unread actions replace the date. Keyboard focus reveals them too.
  - Density setting:
    - Compact drops avatars and uses a square checkbox.
    - Comfortable gives the preview its own line.
- **App rail (desktop):** a 72px column left of the sidebar with Mail, Contacts, Settings and Admin (admins only), like Outlook's app bar.
- **Search box:** opens a panel with quick filters, recent searches (stored in localStorage) and an operator tip. The sliders button opens an advanced form (from, to, subject, words, date range, attachment, unread) that builds an operator query.
- **List header:** folder title with unread count, then filter pills (All, Unread, Starred, Has files). A pill runs a search scoped to the folder (`in:inbox is:unread`).
- **Command bar:** `ToolButton`s inside a `@container` toolbar show icons only, with labels from the container's `2xl` width. Selection actions: archive, delete, spam, read/unread, star, Move to.
- **Date groups:** sticky headers (Today, Yesterday, Last 7 days, Earlier this month, month, year, Older) in the viewer's time zone.
- **Reader:**
  - Command bar: back (close in the split view), reply, reply all, forward, then archive, delete, spam, inbox, unread, Move to.
  - Subject with a folder chip, then a sender band with star.
  - Body in a sandboxed iframe, attachment cards tinted by file type, and a quick-reply card at the end ("Reply to {sender}…" plus Reply, Reply all, Forward).
- **Settings:** a section nav (icon, label, hint) beside a content column of bordered setting cards. Theme and density are picked from preview tiles. A sticky bar appears when there are unsaved changes.
- **Admin console:** an ink header with "Back to mail", a vertical section nav, stat tiles with tinted icons, and status breakdowns as one proportional bar with a legend. Tables sit in bordered cards.
- **Auth pages:** a split card (28px radius) on the ink shell with a faint tomato glow. Left half (from 768px): an ink brand panel with the envelope artwork (`public/brand/banner.svg`) and "Your @techomato.com inbox, built for the workday". Right half: logo, a 32px heading, subtitle and the form in one vertically centred column. The same card serves password reset and account setup (`/activate`). Phones get a full-bleed white page with the form at the top.
- **Landing:** an ink hero banner (headline and actions beside the floating envelope art in `HeroArt.tsx`, tomato glows and a dot grid behind; stacked below 1024px; the art's motion stops under reduced motion) with the product preview overlapping the fold, three feature stories each with a small live-looking demo, a three-step "Getting access" section (admin creates, setup email, choose password), a checklist and a closing sign-in band. No sign-up anywhere: employees only.
- **Mobile:** a floating tomato Compose button (bottom right). Lists and the reader pad their bottoms to clear it.
- **States:** skeleton rows while lists load, an icon with a teaching sentence for empty folders, and an "Nothing open" placeholder for the empty reading pane.

## Components

`Button` (filled, tonal, outlined, text, danger; 36px tall, 8px radius), `IconButton` (36px, 8px radius), `ToolButton` (icon plus a label that appears when the container is wide), `MoveMenu`, `SearchBox`, `ProductPreview` (static, aria-hidden), `TextField` (outlined, floating label, 56px: sign-in and account forms), `fieldClass` (compact 36px field for selects, filters and inline inputs; divider border, outline on hover, global focus ring), checkboxes `size-4 accent-primary`, `Dialog` (native `<dialog>`), `Toaster` (ink snackbar, tomato-light action), `Avatar`, `Logo` / `LogoMark` (the tomato envelope; `tone="shell"` for the ink bar).

## Brand

- **Logo:** a faceted tomato envelope: a rounded envelope in four tomato reds (`#9b2b16` flap, `#c93d24` body, `#da4b31`/`#b5351e` sides, `#ec6a50` front). Source: `public/favicon.svg`; `LogoMark` inlines the same drawing. No leaves or stem, no tile, no recolouring. Keep clear space of a quarter of its width; minimum size 16px.
- **Name:** "Techomato Email" in the product and in copy ("your Techomato Email account"); the same name is the email sender name and is used in launch copy. Never "Techomato mail". **Tagline:** "Secure email by Techomato", used everywhere a one-liner is needed (meta, emails, footers, brand panel).
- **Help:** support@techomato.com.
- **Assets:** `public/og.png` (1200×630 link preview), `public/email/header.png` (email header), `public/email/email-logo.png` (96px logo for email signatures), `public/apple-touch-icon.png` (180px home-screen icon), `public/icon-192.png` and `public/icon-512.png` (web app manifest). Their HTML sources live in `design/banners/`; re-export after changing the logo or tagline.

## Email

System emails are built in the API (`app/mail/templates.py`) from one shared layout, so every email looks the same and new ones get the design for free.

- **Layout:** cool ground (`#eceff2`), a 600px white card with 16px corners, the `header.png` banner, a tomato uppercase kicker, a 30px ink headline, 16px body text in `#4b5561`, then the signature. Under the card: "Need help? Write to support@techomato.com" and "Techomato Email · Secure email by Techomato · email.techomato.com".
- **Action:** when the email exists to get a click, one tomato button (14×28px padding, 10px corners) and, under it, the raw link to paste. Never two buttons.
- **Signature:** Techomato Email logo | 2px tomato rule | details, side by side. Letters a person sends (the launch email) carry their name, role and email, and set Reply-To to them. Automatic emails are signed "The Techomato Email Team, Techomato".
- **Sender:** always "Techomato Email" <no-reply@techomato.com>.
- **Light and dark:** inline styles are the light design. Each palette colour maps to a dark replacement (`DARK` in the template code) that applies under `prefers-color-scheme: dark` and in Outlook.com. Use only those palette colours inline, or the email will not switch.
- **Plain text:** every email has a plain-text twin with the same content and signature.
- **Links and images** are built from `FRONTEND_URL` (`https://email.techomato.com` in production).
