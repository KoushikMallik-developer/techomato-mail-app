import { useEffect } from 'react'

/** Names the browser tab and history entry after the page ("Settings – TMail"). Nothing while `title` is unknown. */
export function useDocumentTitle(title: string | undefined) {
  useEffect(() => {
    if (!title) return
    document.title = `${title} – TMail`
    return () => {
      document.title = 'TMail'
    }
  }, [title])
}
