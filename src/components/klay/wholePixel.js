import { useLayoutEffect, useState } from 'react'

// Whole-pixel placement (owner rule: sprites sit on whole CSS px). Centring
// a sprite in a box of odd width, or anchoring it inside a fractionally
// placed column, lands it on .5 — every pixel edge then falls between
// device pixels at 1x. useWholePixel measures where the svg's layout box
// sits and nudges it onto the grid with a transform (no layout change),
// re-measuring whenever layout or an animated ancestor settles.
//
// The measured rect already includes the nudge in force, so the nudge is
// always recomputed from the un-nudged layout position: it stays within
// ±0.5 px of layout however often layout moves.
// Rounded to 1e-6: exact for the binary fractions layout produces, and never
// a tiny float residue serialised as "1e-13px" (invalid CSS).
const round6 = (n) => Math.round(n * 1e6) / 1e6
export const appliedNudge = (el) => {
  const m = /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(el.style.transform || '')
  return m ? [+m[1], +m[2]] : [0, 0]
}
export const wholePixelNudge = (pos) => round6(Math.round(pos) - pos)
export function useWholePixel(ref, enabled, layoutKey) {
  const [nudge, setNudge] = useState([0, 0])
  useLayoutEffect(() => {
    const el = ref.current
    if (!enabled || !el) return undefined
    const measure = () => {
      const r = el.getBoundingClientRect()
      const [ax, ay] = appliedNudge(el)
      const next = [wholePixelNudge(r.left - ax), wholePixelNudge(r.top - ay)]
      setNudge((cur) => (cur[0] === next[0] && cur[1] === next[1] ? cur : next))
    }
    // A modal or page transition moves its contents without resizing them;
    // only an ancestor's (or his own) transition can move him.
    const settled = (e) => { if (e.target instanceof Node && e.target.contains(el)) measure() }
    measure()
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    ro?.observe(document.documentElement)
    if (el.parentElement) ro?.observe(el.parentElement)
    window.addEventListener('resize', measure)
    // Web fonts landing reflow the text around him without resizing his box.
    document.fonts?.ready.then(measure)
    document.addEventListener('transitionend', settled, true)
    document.addEventListener('animationend', settled, true)
    return () => {
      ro?.disconnect()
      window.removeEventListener('resize', measure)
      document.removeEventListener('transitionend', settled, true)
      document.removeEventListener('animationend', settled, true)
    }
  }, [ref, enabled, layoutKey])
  return enabled ? nudge : [0, 0]
}
