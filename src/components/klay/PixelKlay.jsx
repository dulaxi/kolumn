import { useEffect, useMemo, useRef, useState } from 'react'
import { ANIMATIONS } from './scenes'
import { PALETTE, blink, composeFrame, face } from './engine'
import useReducedMotion from '../../hooks/useReducedMotion'
import { useWholePixel } from './wholePixel'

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
 *   it off: it parks the sprite on whole px itself, and a transform nudge
 *   measured mid-walk would be stale by the next station.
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
  const [nx, ny] = useWholePixel(svgRef, snap, `${anim.w}x${anim.h}@${px}`)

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
