import { useEffect } from 'react'

/** Names the browser tab and history entry after the page ("Settings – Techomato Email"). Nothing while `title` is unknown. */
export function useDocumentTitle(title: string | undefined) {
  useEffect(() => {
    if (!title) return
    document.title = `${title} – Techomato Email`
    return () => {
      document.title = 'Techomato Email'
    }
  }, [title])
}
