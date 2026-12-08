import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ANIMATIONS } from './scenes'
import { PALETTE, blink, composeFrame, face } from './engine'
import useReducedMotion from '../../hooks/useReducedMotion'

const DEFAULT_BLINK_EVERY_MS = [4000, 6000]
const BLINK_MS = [120, 160]
const between = ([min, max]) => Math.round(min + Math.random() * (max - min))

// The frame with Klay's eyes shut. Only Klay's pose blinks: layers render
// unchanged (a layer's `eyes` flag is reserved for Task 11, which authors
// mushroom blinks in the mushroom's own colours — blink() would paint mauve
// into a prop). Facing is applied before blinking so `front` still finds the
// eyes to recentre; the blinked pose is then drawn as-is.
function blinkFrame(frame) {
  if (!frame.klay) return frame
  const { pose, facing } = frame.klay
  return { ...frame, klay: { ...frame.klay, pose: blink(face(pose, facing)), facing: 'right' } }
}

// Whole-pixel placement (owner rule: sprites sit on whole CSS px). Centring
// a sprite in a box of odd width, or anchoring it inside a fractionally
// placed column, lands it on .5 — every pixel edge then falls between
// device pixels at 1x. useWholePixel measures where the svg landed and
// nudges it onto the grid with a transform (no layout change), re-measuring
// whenever layout or an animated ancestor settles.
const round3 = (n) => Math.round(n * 1000) / 1000
function useWholePixel(ref, enabled) {
  const [nudge, setNudge] = useState([0, 0])
  useLayoutEffect(() => {
    const el = ref.current
    if (!enabled || !el) return undefined
    const measure = () => {
      const r = el.getBoundingClientRect()
      const dx = Math.round(r.left) - r.left
      const dy = Math.round(r.top) - r.top
      if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return
      setNudge(([x, y]) => [round3(x + dx), round3(y + dy)])
    }
    measure()
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    ro?.observe(document.documentElement)
    if (el.parentElement) ro?.observe(el.parentElement)
    window.addEventListener('resize', measure)
    // Web fonts landing reflow the text around him without resizing his box.
    document.fonts?.ready.then(measure)
    // A modal or page transition moves its contents without resizing them.
    document.addEventListener('transitionend', measure, true)
    document.addEventListener('animationend', measure, true)
    return () => {
      ro?.disconnect()
      window.removeEventListener('resize', measure)
      document.removeEventListener('transitionend', measure, true)
      document.removeEventListener('animationend', measure, true)
    }
  }, [ref, enabled])
  return enabled ? nudge : [0, 0]
}

/**
 * PixelKlay — plays a Klay animation as crisp SVG pixel frames.
 *
 *   <PixelKlay animation="tap" px={3} />
 *
 * `animation`: key of ANIMATIONS (see scenes/index.js). Unknown keys fall
 *   back to idle.
 * `px`: CSS px per fine pixel (integer). The svg is `w*px × h*px` for every
 *   frame of the animation, so the box never jumps.
 * `playOnce`: run the action once to the animation's `playOnce.restFrom`
 *   (default: the last frame), then rest there, blinking every
 *   `playOnce.blinkEveryMs` (default 4000–6000ms). Used by the tier badges.
 * `paused`: freeze on the current frame.
 * `label`: accessible name; the sprite itself is presentational.
 * `snap`: keep the sprite on whole CSS pixels (default). KlayJourney turns
 *   it off: its sprite travels, and its stations align with KlayStatic.
 *
 * Reduced motion: the setTimeout loop can't be reached by the CSS guard, so
 * useReducedMotion() stops it here — on the rest frame for playOnce, else on
 * frame 0 (never wherever the clock happened to be, which could be a blink).
 */
export default function PixelKlay({ animation = 'idle', px = 3, playOnce = false, paused = false, label = 'Klay', className = '', snap = true }) {
  const anim = ANIMATIONS[animation] || ANIMATIONS.idle
  const { frames } = anim
  const last = frames.length - 1
  const restFrom = playOnce ? Math.min(anim.playOnce?.restFrom ?? last, last) : null
  const [blinkMin, blinkMax] = anim.playOnce?.blinkEveryMs ?? DEFAULT_BLINK_EVERY_MS
  const reduced = useReducedMotion()
  const svgRef = useRef(null)
  const [nx, ny] = useWholePixel(svgRef, snap)

  // The clock is tagged with the animation it belongs to: when `animation`
  // switches (possibly to a shorter sequence), a stale index is simply
  // ignored and playback restarts at frame 0 — no reset effect, no gap.
  const [clock, setClock] = useState({ anim, idx: 0, blinking: false })
  const own = clock.anim === anim
  let idx = own ? Math.min(clock.idx, last) : 0
  let blinking = own && clock.blinking
  if (reduced) {
    idx = playOnce ? restFrom : 0
    blinking = false
  }
  const resting = playOnce && idx >= restFrom

  useEffect(() => {
    if (paused || reduced) return undefined
    let next, wait
    if (resting) {
      // Rest: hold the rest pose, blink briefly every few seconds.
      next = { anim, idx: restFrom, blinking: !blinking }
      wait = blinking ? between(BLINK_MS) : between([blinkMin, blinkMax])
    } else {
      next = { anim, idx: (idx + 1) % frames.length, blinking: false }
      wait = frames[idx].ms
    }
    const timer = setTimeout(() => setClock(next), wait)
    return () => clearTimeout(timer)
  }, [anim, frames, idx, blinking, resting, restFrom, blinkMin, blinkMax, paused, reduced])

  const grid = useMemo(() => {
    const frame = frames[idx]
    return composeFrame(anim, blinking ? blinkFrame(frame) : frame)
  }, [anim, frames, idx, blinking])

  const rects = []
  grid.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const fill = PALETTE[row[x]]
      if (fill) rects.push(<rect key={`${x}-${y}`} x={x * px} y={y * px} width={px} height={px} fill={fill} />)
    }
  })

  return (
    <svg
      ref={svgRef}
      role="img"
      aria-label={label}
      className={className}
      width={anim.w * px}
      height={anim.h * px}
      style={{ shapeRendering: 'crispEdges', display: 'block', ...((nx || ny) && { transform: `translate(${nx}px, ${ny}px)` }) }}
    >
      {rects}
    </svg>
  )
}
