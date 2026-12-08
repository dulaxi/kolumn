import { useEffect, useState } from 'react'
import PixelKlay from './PixelKlay'
import { ANIMATIONS } from './scenes'
import { TRAVEL_MS } from './useKlayJourney'

// Duration of the sprite's opacity fade (see the `transition` style below).
// Shared with the stacked-layout travel snap so the reposition can't race
// ahead of (or lag behind) the fade-out.
const FADE_MS = 400

/**
 * KlayJourney — the traveling upsell sprite. Absolutely positioned inside
 * `containerRef`'s element (must be position: relative); walks between the
 * `stationRefs` anchor boxes when they sit in one row, fades between them
 * when the cards are stacked. With `canvas`, each anchor must be the station
 * box (canvas.w*px × canvas.h*px) — KlayStatic draws resting props on the
 * same box, so sprite and props align pixel-for-pixel. Without it, each
 * anchor is sized to its own scene's canvas.
 *
 * `journey`: state from useKlayJourney ({ station, phase, reduced }).
 * `scenes`: ANIMATIONS key per station, e.g. ['converse', 'tick-sweep', 'handshake'].
 * `canvas`: optional { w, h } in Klay pixels — the station box. Every scene
 * (and the scurry walk) is drawn bottom-centred inside it, so Klay keeps
 * the same floor and the same x whichever canvas the current scene has.
 */
export default function KlayJourney({ journey, containerRef, stationRefs, scenes, px = 3, label = 'Klay', canvas }) {
  // Width of what's actually drawn — the station box with `canvas`, else the
  // widest scene: how far off-left the wrap must snap so no part of the
  // sprite shows before it walks back in.
  const spriteW = (canvas?.w ?? Math.max(...scenes.map((s) => (ANIMATIONS[s] || ANIMATIONS.idle).w))) * px
  const { station, phase, reduced } = journey
  const traveling = phase === 'travel' && !reduced
  const isWrap = traveling && station === 0

  const [layout, setLayout] = useState(null) // { targets: [{x, y}], row, width }
  const [pos, setPos] = useState(null) // { x, y, transition }

  // Passive, not layout: `containerRef` is an ancestor DOM node whose ref
  // attaches after this component's own commit step (React attaches refs
  // bottom-up), so reading it in a useLayoutEffect on first mount would
  // always see `null`. useEffect fires only once the *whole* tree's layout
  // phase — including the ancestor's ref — has completed. The render guard
  // above keeps the sprite unrendered until `layout`/`pos` land, so this
  // stays flash-free either way.
  useEffect(() => {
    const measure = () => {
      const c = containerRef.current
      if (!c) return
      const cRect = c.getBoundingClientRect()
      const rects = stationRefs.map((r) => r.current?.getBoundingClientRect())
      if (rects.some((r) => !r)) return
      // Whole CSS px on the page (owner rule): each station's page position
      // rounded, made relative to the container. KlayStatic snaps the
      // station's resting props by the same rounding, so the parked sprite
      // and the props it hands over to stay pixel-aligned.
      const targets = rects.map((r) => ({ x: Math.round(r.left) - cRect.left, y: Math.round(r.top) - cRect.top }))
      const row = targets.every((t) => Math.abs(t.y - targets[0].y) < 2)
      setLayout({ targets, row, width: cRect.width })
    }
    // An entering page (an ancestor's transition/animation) or web fonts
    // landing can move the stations without a resize.
    const settled = (e) => {
      const c = containerRef.current
      if (c && e.target instanceof Node && e.target.contains(c)) measure()
    }
    measure()
    window.addEventListener('resize', measure)
    document.fonts?.ready.then(measure)
    document.addEventListener('transitionend', settled, true)
    document.addEventListener('animationend', settled, true)
    return () => {
      window.removeEventListener('resize', measure)
      document.removeEventListener('transitionend', settled, true)
      document.removeEventListener('animationend', settled, true)
    }
  }, [containerRef, stationRefs])

  useEffect(() => {
    if (!layout) return undefined
    const target = layout.targets[station]
    // Standing still: snap immediately (arrivals fade in via opacity).
    if (!traveling) {
      setPos({ ...target, transition: 'none' })
      return undefined
    }
    if (!layout.row) {
      // Stacked layout: the sprite is already fading out in place (the
      // `hidden` opacity transition below just started). Hold position
      // until that fade completes, then snap to the destination while
      // invisible — so it never visibly teleports mid-fade.
      const fade = setTimeout(() => {
        setPos({ ...target, transition: 'none' })
      }, FADE_MS)
      return () => clearTimeout(fade)
    }
    if (!isWrap) {
      // steps(8) over TRAVEL_MS (1200ms) = exactly 150ms/step — locked to
      // scurry's 150ms frame cadence so footfalls land on glide steps
      // instead of fighting them. jump-start: each step lands at the START
      // of its 150ms beat, so the last one lands at 1050ms and he treads
      // one beat on the spot. With the default jump-end the last step lands
      // at exactly 1200ms and races the journey timer that switches him to
      // the scene — he'd start performing one step short, then slide.
      setPos({ ...target, transition: `left ${TRAVEL_MS}ms steps(8, jump-start)` })
      return undefined
    }
    // Wrap: slide off the right edge, snap to just left of the container,
    // then walk in — always left→right, so no mirrored sprites needed.
    // Each half is 600ms → steps(4) keeps the same 150ms step cadence (and
    // jump-start, as above: he is fully off-right before the snap fires).
    const half = TRAVEL_MS / 2
    setPos({ x: layout.width + 8, y: target.y, transition: `left ${half}ms steps(4, jump-start)` })
    const snap = setTimeout(() => {
      setPos({ x: -spriteW - 8, y: target.y, transition: 'none' })
      requestAnimationFrame(() =>
        requestAnimationFrame(() => setPos({ ...target, transition: `left ${half}ms steps(4, jump-start)` }))
      )
    }, half)
    return () => clearTimeout(snap)
  }, [layout, station, traveling, isWrap, spriteW])

  if (!layout || !pos) return null

  const hidden = layout ? traveling && !layout.row : false
  const animation = reduced ? scenes[0] : traveling ? 'scurry' : scenes[station]
  // At a station the scene plays ONCE and holds its last frame (Klay blinks
  // there) until he leaves: a looping scene would restart on frame 0 in the
  // gap between its loop and DWELL_MS — and for converse that blinks the
  // bubbles out just before the card's resting bubbles take over. The walk
  // loops; reduced motion stays parked on the paused first frame as before.
  const holdLast = !reduced && !traveling
  const transition = [pos.transition, `opacity ${FADE_MS}ms ease`].filter((t) => t && t !== 'none').join(', ')

  return (
    <div
      className="absolute z-10 pointer-events-none"
      style={{ left: pos.x, top: pos.y, opacity: hidden ? 0 : 1, transition }}
    >
      {canvas ? (
        <BoxedKlay canvas={canvas} animation={animation} playOnce={holdLast} paused={reduced} px={px} label={label} />
      ) : (
        <PixelKlay animation={animation} playOnce={holdLast} paused={reduced} px={px} label={label} snap={false} />
      )}
    </div>
  )
}

// The current scene, bottom-centred in the station box. Scenes are authored
// with Klay centred on their own canvas (converse) or as a bare 24-wide
// Klay (scurry), so centring every canvas in one box lines Klay up across
// stops and the walk between them.
function BoxedKlay({ canvas, animation, playOnce, paused, px, label }) {
  const anim = ANIMATIONS[animation] || ANIMATIONS.idle
  return (
    <div data-klay-box="" style={{ position: 'relative', width: canvas.w * px, height: canvas.h * px }}>
      <div
        data-klay-scene={animation}
        style={{
          position: 'absolute',
          left: Math.round(((canvas.w - anim.w) / 2) * px),
          top: (canvas.h - anim.h) * px,
        }}
      >
        <PixelKlay animation={animation} playOnce={playOnce} paused={paused} px={px} label={label} snap={false} />
      </div>
    </div>
  )
}
