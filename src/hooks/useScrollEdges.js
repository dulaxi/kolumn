import { useCallback, useEffect, useState } from 'react'

/**
 * useScrollEdges — whether a scroller has content hidden past its top or
 * bottom edge. Drives the scroll-edge fades (`.scroll-fade` + data
 * attributes, index.css) and the card dialog's header hairline (DESIGN.md §7,
 * owner picks 7 and 8, 2026-12-10).
 *
 * Returns `[ref, { top, bottom }]`: `ref` is a callback ref for the scroller,
 * `top` is true once it has scrolled down, `bottom` while more sits below.
 * Re-measures on scroll, on resize and when its children change (a card
 * added to a column changes the height without a scroll event).
 */
export default function useScrollEdges() {
  const [el, setEl] = useState(null)
  const [edges, setEdges] = useState({ top: false, bottom: false })

  useEffect(() => {
    if (!el) return undefined
    const measure = () => {
      const top = el.scrollTop > 0
      const bottom = el.scrollTop + el.clientHeight < el.scrollHeight - 1
      setEdges((prev) => (prev.top === top && prev.bottom === bottom ? prev : { top, bottom }))
    }
    measure()
    el.addEventListener('scroll', measure, { passive: true })
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null
    ro?.observe(el)
    const mo = typeof MutationObserver === 'function' ? new MutationObserver(measure) : null
    mo?.observe(el, { childList: true, subtree: true })
    return () => {
      el.removeEventListener('scroll', measure)
      ro?.disconnect()
      mo?.disconnect()
    }
  }, [el])

  const ref = useCallback((node) => setEl(node), [])
  return [ref, edges]
}
