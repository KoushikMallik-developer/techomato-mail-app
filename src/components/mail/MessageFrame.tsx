import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

/**
 * Renders message HTML (already sanitised by the API) in a sandboxed iframe:
 * - no allow-scripts → nothing in the message can run, even if sanitising missed something;
 * - allow-same-origin only so this component can measure the height (safe without scripts);
 * - its own CSP blocks every network request, and remote images until the user opts in.
 */
export function MessageFrame({ html, showImages }: { html: string; showImages: boolean }) {
  const ref = useRef<HTMLIFrameElement>(null)
  const [height, setHeight] = useState(160)
  const srcDoc = useMemo(
    () =>
      `<!doctype html><html><head><meta charset="utf-8">` +
      `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src data:; img-src data:${showImages ? ' https: http:' : ''}">` +
      `<base target="_blank"><style>html,body{margin:0;background:#fff;color:#222}` +
      `body{font:14px/1.5 Roboto,Arial,sans-serif;overflow-wrap:anywhere;padding:1px 0}img{max-width:100%}` +
      `pre{white-space:pre-wrap}blockquote{margin:0 0 0 .8ex;border-left:1px solid #ccc;padding-left:1ex}</style>` +
      `</head><body>${html}</body></html>`,
    [html, showImages],
  )

  const observer = useRef<ResizeObserver | null>(null)
  const onLoad = useCallback(() => {
    const doc = ref.current?.contentDocument
    if (!doc) return
    const measure = () => setHeight(doc.documentElement.scrollHeight)
    measure()
    observer.current?.disconnect()
    if (typeof ResizeObserver !== 'undefined') {
      observer.current = new ResizeObserver(measure) // images loading, fonts, window resizes
      observer.current.observe(doc.body)
    }
  }, [])
  useEffect(() => () => observer.current?.disconnect(), [])

  return (
    <iframe
      ref={ref}
      title="Message body"
      sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      referrerPolicy="no-referrer"
      srcDoc={srcDoc}
      onLoad={onLoad}
      style={{ height }}
      className="block w-full rounded-lg border-0 bg-white"
    />
  )
}
