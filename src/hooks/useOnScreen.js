import { useEffect, useState } from 'react'

/**
 * useOnScreen — true while any part of `ref`'s element is in the viewport.
 * Autoplaying marketing art (the landing hero, the use-case cycle) pauses
 * when it scrolls away. Starts true, so a server render and a browser with
 * no IntersectionObserver both behave as "visible".
 */
export default function useOnScreen(ref) {
  const [onScreen, setOnScreen] = useState(true)
  useEffect(() => {
    const node = ref.current
    if (!node || typeof IntersectionObserver === 'undefined') return undefined
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting))
    observer.observe(node)
    return () => observer.disconnect()
  }, [ref])
  return onScreen
}
