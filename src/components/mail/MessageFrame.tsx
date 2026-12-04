import { MoreHorizontal } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'

// Quoted history as Gmail, Outlook, Yahoo, Thunderbird and Techomato Email itself mark it.
const QUOTES = '.gmail_quote, .email-quote, .yahoo_quoted, .moz-cite-prefix, .moz-cite-prefix ~ blockquote, #appendonsend ~ *, #divRplyFwdMsg, #divRplyFwdMsg ~ *'
const MIN_ZOOM = 0.5 // below this, wide mail scrolls sideways instead of shrinking further
// Mail with a background of its own (not white) is designed for white paper; anything else follows the app's theme.
const BACKGROUND = /(background[\w-]*|bgcolor)\s*[:=]/i
// A near-black canvas (a mail that is dark by design) is recoloured to the app's surface in dark mode.
const DARK_CANVAS = 0.12
const WHITE_BACKGROUND = /(background[\w-]*|bgcolor)\s*[:=]\s*["']?\s*(#fff(?:fff)?\b|white\b|transparent\b|none\b|rgba?\(\s*255\s*,\s*255\s*,\s*255\s*(?:,\s*1\s*)?\))/gi

// Mail already in mailboxes may load our images from a retired address or file name of ours; mail is never rewritten, only its display.
const OUR_IMAGE = /https:\/\/[\w-]+\.techomato\.com\/email\/(?:(header|techomato-logo)|[a-z]+-logo)\.png/g
const currentImage = (_: string, kept?: string) => `https://email.techomato.com/email/${kept ?? 'email-logo'}.png`

/**
 * Renders message HTML (already sanitised by the API) in a sandboxed iframe:
 * - no allow-scripts → nothing in the message can run, even if sanitising missed something;
 * - allow-same-origin only so this component can measure, fit and trim it (safe without scripts);
 * - its own CSP blocks every network request, and remote images until the user opts in.
 * Like Gmail and Outlook, mail wider than the pane is shrunk to fit, and quoted history is folded behind "•••".
 * In dark mode, mail without a background of its own takes the app's colours (its text colours are overridden);
 * designed mail keeps its own look. shortcut: a message's own `prefers-color-scheme` styles follow the computer's
 * theme, not the app's (browsers give an iframe no way to override that); revisit if users report mismatches.
 */
/** The colour the mail paints at its top-left corner, as [r, g, b], or null when it paints none. */
function canvasColour(doc: Document): number[] | null {
  for (let el = doc.elementFromPoint(2, 2); el; el = el.parentElement) {
    const c = getComputedStyle(el).backgroundColor.match(/[\d.]+/g)?.map(Number)
    if (c && (c.length < 4 || c[3] > 0)) return c
  }
  return null
}

const deviceDark = () => window.matchMedia?.('(prefers-color-scheme: dark)')
/** "<app is dark>/<device is dark>", read from the page itself, so it changes only once the theme is really applied. */
const scheme = () => `${document.documentElement.classList.contains('dark')}/${!!deviceDark()?.matches}`
function watchScheme(changed: () => void) {
  const app = new MutationObserver(changed)
  app.observe(document.documentElement, { attributeFilter: ['class'] })
  const device = deviceDark()
  device?.addEventListener('change', changed)
  return () => {
    app.disconnect()
    device?.removeEventListener('change', changed)
  }
}

export function MessageFrame({ html, showImages }: { html: string; showImages: boolean }) {
  const ref = useRef<HTMLIFrameElement>(null)
  const [height, setHeight] = useState(160)
  const [trimmed, setTrimmed] = useState(false) // there is quoted history to show
  const [showQuoted, setShowQuoted] = useState(false)
  const [blended, setBlended] = useState(false) // a dark-by-design mail recoloured to the app's surface
  const colours = useSyncExternalStore(watchScheme, scheme)
  const dark = colours.startsWith('true')
  const themed = dark && !BACKGROUND.test(html.replace(WHITE_BACKGROUND, '')) // the app's surface instead of white paper
  const srcDoc = useMemo(
    () =>
      `<!doctype html><html><head><meta charset="utf-8">` +
      `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src data:; img-src data:${showImages ? ' https: http:' : ''}">` +
      `<base target="_blank"><style>html,body{margin:0;background:#fff;color:#222}html{overflow-x:auto;overflow-y:hidden}` +
      `body{font:14px/1.5 Roboto,Arial,sans-serif;overflow-wrap:anywhere;display:flow-root}img{max-width:100%}` +
      `pre{white-space:pre-wrap}blockquote{margin:0 0 0 .8ex;border-left:1px solid #ccc;padding-left:1ex}` +
      // Themed: colours are copied from the app's tokens on load; color-scheme keeps the frame transparent.
      (themed ? `html{color-scheme:dark}html,body{background:transparent;color:var(--fg)}body *{color:inherit!important;background-color:transparent!important}a{color:var(--primary)!important}blockquote{border-color:var(--divider)!important}` : '') +
      `html:not(.show-quoted) [data-email-quote]{display:none!important}</style>` +
      `</head><body>${html.replace(OUR_IMAGE, currentImage)}</body></html>`,
    [html, showImages, dark, themed],
  )

  const observer = useRef<ResizeObserver | null>(null)
  const onLoad = useCallback(() => {
    const doc = ref.current?.contentDocument
    if (!doc) return
    const app = getComputedStyle(document.documentElement)
    for (const k of ['fg', 'primary', 'divider']) doc.documentElement.style.setProperty(`--${k}`, app.getPropertyValue(`--color-${k}`))
    // Dark mail in the dark app: swap its near-black canvas for the app's surface so it doesn't read as a black slab.
    setBlended(false)
    const blend = (triesLeft: number) => {
      if (!ref.current || ref.current.contentDocument !== doc) return
      // A frame swapped in by a theme change can report its load before it has anything to hit-test.
      if (!doc.elementFromPoint(2, 2)) return void (triesLeft && requestAnimationFrame(() => blend(triesLeft - 1)))
      const canvas = canvasColour(doc)
      if (!canvas || (0.2126 * canvas[0] + 0.7152 * canvas[1] + 0.0722 * canvas[2]) / 255 >= DARK_CANVAS) return
      const surface = app.getPropertyValue('--color-surface')
      const same = (el: Element) => getComputedStyle(el).backgroundColor.replace(/\s/g, '') === `rgb(${canvas.slice(0, 3).join(',')})`
      doc.querySelectorAll<HTMLElement>('body *').forEach((el) => same(el) && el.style.setProperty('background-color', surface, 'important'))
      doc.documentElement.style.background = doc.body.style.background = surface
      setBlended(true)
    }
    if (dark && !themed) blend(10)
    // Fold quoted history, but never a forward (that is the message) or the whole body.
    const quotes = [...doc.querySelectorAll<HTMLElement>(QUOTES)].filter((q) => !/Forwarded message|Original Message/i.test(q.textContent ?? ''))
    quotes.forEach((q) => q.setAttribute('data-email-quote', ''))
    if (quotes.length && !(doc.body.innerText ?? doc.body.textContent ?? '').trim()) quotes.forEach((q) => q.removeAttribute('data-email-quote'))
    setTrimmed(doc.querySelector('[data-email-quote]') !== null)
    setShowQuoted(false) // a reload (e.g. showing images) folds the history again

    const fit = () => {
      const frame = ref.current
      if (!frame) return
      doc.body.style.zoom = '' // measure the mail's natural width, then shrink in the same frame
      const zoom = Math.max(MIN_ZOOM, Math.min(1, frame.clientWidth / doc.documentElement.scrollWidth))
      if (frame.clientWidth && zoom < 1) doc.body.style.zoom = String(zoom)
      // The mail's own height (the page's would never be shorter than the frame), plus a sideways scrollbar if any.
      const scrollbar = (doc.defaultView?.innerHeight ?? 0) - doc.documentElement.clientHeight
      setHeight(Math.ceil(doc.body.getBoundingClientRect().height) + Math.max(0, scrollbar))
    }
    fit()
    observer.current?.disconnect()
    if (typeof ResizeObserver !== 'undefined') {
      observer.current = new ResizeObserver(fit) // images loading, fonts, the pane resizing
      observer.current.observe(doc.body)
      if (ref.current) observer.current.observe(ref.current)
    }
  }, [dark, themed])
  useEffect(() => () => observer.current?.disconnect(), [])

  const toggleQuoted = () => {
    const next = !showQuoted
    setShowQuoted(next)
    ref.current?.contentDocument?.documentElement.classList.toggle('show-quoted', next)
  }

  return (
    <>
      {/* A theme change loads a fresh frame: the mail's own dark styles switch live, but what we measured and
          recoloured in the old one would not. */}
      <iframe
        key={colours}
        ref={ref}
        title="Message body"
        sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        referrerPolicy="no-referrer"
        srcDoc={srcDoc}
        onLoad={onLoad}
        style={{ height }}
        className={`block w-full rounded-lg border-0 ${themed || blended ? 'bg-transparent' : 'bg-white'}`}
      />
      {trimmed && (
        <button
          type="button"
          onClick={toggleQuoted}
          aria-expanded={showQuoted}
          aria-label={showQuoted ? 'Hide quoted text' : 'Show quoted text'}
          title={showQuoted ? 'Hide quoted text' : 'Show trimmed content'}
          className="mt-2 inline-flex h-5 items-center rounded-full bg-surface-2 px-2 text-fg-muted hover:bg-hover hover:text-fg pointer-coarse:h-8 pointer-coarse:px-3"
        >
          <MoreHorizontal className="size-4" aria-hidden />
        </button>
      )}
    </>
  )
}
