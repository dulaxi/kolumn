import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { ArrowCounterClockwise, Heart, LockSimple, LockSimpleOpen, Shuffle, X } from "@phosphor-icons/react"
import Avatar from "../../components/ui/Avatar"
import Button from "../../components/ui/Button"
import Checkbox from "../../components/ui/Checkbox"
import ColorSwatches from "../../components/ui/ColorSwatches"
import Input from "../../components/ui/Input"
import Tooltip from "../../components/ui/Tooltip"
import { PANEL_SURFACE } from "../../components/ui/Popover"
import SettingsRow from "../../components/settings/SettingsRow"
import SettingsSection from "../../components/settings/SettingsSection"

// TEMPORARY dev-only comparison page for the profile-picture symbols
// (feat/avatar-symbols). Delete once the owner has picked a direction.
// Route: /sandbox/avatars. Round 3: the eight round-2 ideas, three
// variations of each, and eight new ideas.
//   ?view=new&part=1|2  — new ideas 9–16
//   ?view=var&part=1|2  — variations of ideas 1–8
//   ?view=new2&part=1|2 — round-4 ideas 17–26
//   ?view=old&part=1|2  — the round-2 ideas

// ── Seeded randomness ────────────────────────────────────────────────
function rng(seed) {
  let a = (seed * 2654435761) >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const pick = (r, list) => list[Math.floor(r() * list.length)]
const between = (r, lo, hi) => lo + r() * (hi - lo)
const toPath = (pts, close = false) =>
  pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`).join('') + (close ? 'Z' : '')
const safeId = (id) => id.replace(/[^a-zA-Z0-9_-]/g, '')

// ── Colours: soft wash, deeper brand tone, and a strong pair ─────────
// `strong` / `strongFg` are today's --profile-* pairs (both themes tuned).
const COLOURS = [
  { name: 'Lime', bg: 'var(--color-lime-wash)', tone: 'var(--color-lime)', strong: 'var(--profile-1)', strongFg: 'var(--profile-1-fg)' },
  { name: 'Mauve', bg: 'var(--color-mauve-wash)', tone: 'var(--color-mauve)', strong: 'var(--profile-5)', strongFg: 'var(--profile-5-fg)' },
  { name: 'Copper', bg: 'var(--color-copper-wash)', tone: 'var(--color-copper)', strong: 'var(--profile-4)', strongFg: 'var(--profile-4-fg)' },
  { name: 'Honey', bg: 'var(--color-honey-wash)', tone: 'var(--color-honey)', strong: 'var(--profile-3)', strongFg: 'var(--profile-3-fg)' },
  { name: 'Mint', bg: 'var(--color-mint-wash)', tone: 'var(--color-olive)', strong: 'var(--profile-2)', strongFg: 'var(--profile-2-fg)' },
  { name: 'Blue', bg: 'var(--label-blue-bg)', tone: 'var(--label-blue-text)', strong: 'var(--profile-11)', strongFg: 'var(--profile-11-fg)' },
  { name: 'Sand', bg: 'var(--surface-hover)', tone: 'var(--color-stone)', strong: 'var(--profile-6)', strongFg: 'var(--profile-6-fg)' },
]
const isSand = (c) => c.neutral || c.name === "Sand"
const toneFill = (c) => (isSand(c) ? 'var(--color-stone)' : c.tone)
const toneOpacity = (c) => (isSand(c) ? 0.4 : 0.55)

// ── Inks: SVG filters that make clean vector lines look hand-made ────
function InkDefs() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <defs>
        <filter id="ink-felt" filterUnits="userSpaceOnUse" x="-6" y="-6" width="36" height="36">
          <feTurbulence type="fractalNoise" baseFrequency="0.22" numOctaves="2" seed="4" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="1.7" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="ink-dry" filterUnits="userSpaceOnUse" x="-6" y="-6" width="36" height="36">
          <feTurbulence type="fractalNoise" baseFrequency="0.22" numOctaves="2" seed="4" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="1.7" xChannelSelector="R" yChannelSelector="G" result="w" />
          <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="2" seed="9" result="g" />
          <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -4 0 0 0 3.1" result="gm" />
          <feComposite in="w" in2="gm" operator="in" />
        </filter>
        <filter id="ink-pencil" filterUnits="userSpaceOnUse" x="-6" y="-6" width="36" height="36">
          <feTurbulence type="fractalNoise" baseFrequency="0.5" numOctaves="2" seed="2" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="0.7" xChannelSelector="R" yChannelSelector="G" result="w" />
          <feTurbulence type="fractalNoise" baseFrequency="2.4" numOctaves="1" seed="5" result="g" />
          <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -3 0 0 0 2.0" result="gm" />
          <feComposite in="w" in2="gm" operator="in" />
        </filter>
        <filter id="ink-wet" filterUnits="userSpaceOnUse" x="-6" y="-6" width="36" height="36">
          <feTurbulence type="fractalNoise" baseFrequency="0.12" numOctaves="3" seed="11" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="ink-blur" filterUnits="userSpaceOnUse" x="-6" y="-6" width="36" height="36">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
        <filter id="ink-paper" filterUnits="userSpaceOnUse" x="-6" y="-6" width="36" height="36">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="7" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="0.8" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
  )
}

const STROKE = { fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round' }

// Scale a drawing up and nudge it, so it runs off the avatar's edge.
function Crop({ n, s = 1.7, children }) {
  const r = rng(n + 77)
  const dx = between(r, -3, 3)
  const dy = between(r, -3, 3)
  return <g transform={`translate(${(12 + dx).toFixed(2)} ${(12 + dy).toFixed(2)}) scale(${s}) translate(-12 -12)`}>{children}</g>
}
const Tint = ({ color, children }) => <g style={{ color }}>{children}</g>

// ── 1. Marks ─────────────────────────────────────────────────────────
function Crescent() {
  const id = safeId(useId())
  return (
    <>
      <mask id={id}>
        <rect width="24" height="24" fill="white" />
        <circle cx="15" cy="10" r="5" fill="black" />
      </mask>
      <circle cx="12" cy="12" r="6.5" mask={`url(#${id})`} />
    </>
  )
}
const MARKS = [
  () => <Crescent />,
  () => <path d="M7 17.5V12a5 5 0 0 1 10 0v5.5" {...STROKE} strokeWidth="3" />,
  () => <><circle cx="12" cy="7.6" r="2.5" /><circle cx="7.6" cy="15.2" r="2.5" /><circle cx="16.4" cy="15.2" r="2.5" /></>,
  () => <path d="M5 12.5c2.3-3.2 4.7-3.2 7 0s4.7 3.2 7 0" {...STROKE} strokeWidth="2.8" />,
  () => <><circle cx="12" cy="8.7" r="3.3" /><circle cx="15.3" cy="12" r="3.3" /><circle cx="12" cy="15.3" r="3.3" /><circle cx="8.7" cy="12" r="3.3" /></>,
  () => <><path d="M12 18.5V12" {...STROKE} strokeWidth="2.4" /><path d="M12 12C12 8.5 9.5 6 5.5 6c0 3.8 2.6 6 6.5 6z" /><path d="M12 12c0-3.5 2.5-6 6.5-6 0 3.8-2.6 6-6.5 6z" /></>,
  () => <><circle cx="12" cy="12" r="5.6" {...STROKE} strokeWidth="2.2" /><path d="M12 5.3a6.7 6.7 0 0 0 0 13.4z" /></>,
  () => <path d="M12 4.8c4.3 3.2 4.3 11.2 0 14.4-4.3-3.2-4.3-11.2 0-14.4z" />,
  () => <><circle cx="12" cy="12" r="5.8" {...STROKE} strokeWidth="2.2" /><circle cx="16.1" cy="7.9" r="2.6" /></>,
  () => <path d="M12 12c-1.8-2.8-6-2.8-6 0s4.2 2.8 6 0 6-2.8 6 0-4.2 2.8-6 0z" {...STROKE} strokeWidth="2.4" />,
]
function Marks({ n }) {
  return <g filter="url(#ink-felt)">{MARKS[n % MARKS.length]()}</g>
}

// ── 2. Scribbles ─────────────────────────────────────────────────────
function Scribble({ n, width = 2.4 }) {
  const r = rng(n + 101)
  const kind = pick(r, ['loops', 'loops', 'zigzag', 'spiral', 'wave', 'coil'])
  const pts = []
  if (kind === 'loops') {
    const loops = 1 + Math.floor(r() * 3)
    const span = 2 * Math.PI * loops + Math.PI
    const c = 30 / span
    const b = c * between(r, 1.5, 1.9)
    for (let i = 0; i <= 320; i++) {
      const t = -Math.PI / 2 + (span * i) / 320
      pts.push([-3 + c * (t + Math.PI / 2) - b * Math.sin(t) + b, 13.5 - b * Math.cos(t) * 0.9])
    }
  } else if (kind === 'zigzag') {
    const peaks = 2 + Math.floor(r() * 3)
    const amp = between(r, 3.5, 5.5)
    for (let i = 0; i <= peaks * 2; i++) pts.push([-2 + (28 * i) / (peaks * 2), 12 + (i % 2 ? -amp : amp) * 0.8])
  } else if (kind === 'spiral') {
    const turns = between(r, 1.8, 2.6)
    for (let i = 0; i <= 200; i++) {
      const th = (i / 200) * turns * Math.PI * 2
      const rad = 0.4 + th * 0.48
      pts.push([12 + rad * Math.cos(th), 12 + rad * Math.sin(th)])
    }
    const [lx, ly] = pts[pts.length - 1]
    pts.push([lx + 6, ly + 1.5], [27, ly + 2])
  } else if (kind === 'coil') {
    for (let i = 0; i <= 260; i++) {
      const t = (i / 260) * Math.PI * 6
      pts.push([-2 + (28 * i) / 260 + 2.2 * Math.sin(t), 12 + 3.2 * Math.cos(t)])
    }
  } else {
    const periods = between(r, 1, 2)
    const amp = between(r, 3, 5)
    for (let i = 0; i <= 120; i++) pts.push([-2 + (28 * i) / 120, 12 + amp * Math.sin((i / 120) * periods * Math.PI * 2)])
  }
  const tilt = between(r, -22, 22)
  return (
    <g transform={`rotate(${tilt.toFixed(1)} 12 12)`} filter="url(#ink-felt)">
      <path d={toPath(pts)} {...STROKE} strokeWidth={width} />
    </g>
  )
}

// ── 3. Pebbles ───────────────────────────────────────────────────────
function blobPath(r, R, wob, cx = 12, cy = 12) {
  const a = [r() * wob, r() * wob * 0.6, r() * wob * 0.35]
  const p = [r() * 6.28, r() * 6.28, r() * 6.28]
  return blobAt(cx, cy, R, a, p)
}
function blobAt(cx, cy, R, a, p) {
  const pts = []
  for (let i = 0; i < 90; i++) {
    const th = (i / 90) * Math.PI * 2
    const rad = R + a[0] * Math.cos(2 * th + p[0]) + a[1] * Math.cos(3 * th + p[1]) + a[2] * Math.cos(5 * th + p[2])
    pts.push([cx + rad * Math.cos(th), cy + rad * Math.sin(th)])
  }
  return toPath(pts, true)
}
const PEBBLE_MARKS = [
  (x, y) => <path d={`M${x - 6} ${y + 1}C${x - 2} ${y - 2} ${x + 2} ${y + 2} ${x + 7} ${y - 1}`} {...STROKE} strokeWidth="2.6" />,
  (x, y) => <circle cx={x} cy={y} r="2.6" />,
  (x, y) => <><circle cx={x - 2.6} cy={y} r="1.8" /><circle cx={x + 2.6} cy={y} r="1.8" /></>,
  (x, y) => <path d={`M${x - 3} ${y - 3}l6 6M${x + 3} ${y - 3}l-6 6`} {...STROKE} strokeWidth="2.4" />,
  (x, y) => <path d={`M${x - 4} ${y}l2.6 2.8 5.6-6`} {...STROKE} strokeWidth="2.4" />,
  (x, y) => <circle cx={x} cy={y} r="3.2" {...STROKE} strokeWidth="2.2" />,
  (x, y) => <path d={`M${x - 5} ${y + 2}a5 5 0 0 1 10 0`} {...STROKE} strokeWidth="2.6" />,
  (x, y) => <path d={`M${x} ${y - 7}v12`} {...STROKE} strokeWidth="2.6" />,
]
// blob: 'tone' | 'ink' | 'outline'; mark colour: 'ink' | 'tone' | 'paper'
function Pebble({ n, colour, blob = 'tone', mark = 'ink' }) {
  const r = rng(n + 303)
  const m = pick(r, PEBBLE_MARKS)
  const x = 12 + between(r, -3.5, 3.5)
  const y = 12 + between(r, -3.5, 3.5)
  const markColour = mark === 'tone' ? colour.tone : mark === 'paper' ? 'var(--surface-page)' : undefined
  return (
    <>
      {blob === 'outline' ? (
        <g filter="url(#ink-felt)"><path d={blobPath(r, 8.4, 1.5)} {...STROKE} strokeWidth="1.7" /></g>
      ) : (
        <path d={blobPath(r, 9.4, 1.5)} fill={blob === 'ink' ? 'currentColor' : toneFill(colour)} opacity={blob === 'ink' ? 1 : toneOpacity(colour)} />
      )}
      <g filter="url(#ink-felt)" style={markColour ? { color: markColour } : undefined}>{m(x, y)}</g>
    </>
  )
}
function TwoPebbles({ n, colour }) {
  const r = rng(n + 404)
  const cx = 9.5 + between(r, -1, 1)
  return (
    <>
      <path d={blobPath(r, 7, 1.2, cx, 10.5)} fill={toneFill(colour)} opacity={toneOpacity(colour)} />
      <path d={blobPath(r, 4.4, 1, 15.6, 15.4)} fill="currentColor" />
    </>
  )
}

// ── 4. Cut paper ─────────────────────────────────────────────────────
const CUTS = [
  (t) => <path d="M2 14a10 10 0 0 1 20 0z" transform={`rotate(${t} 12 12)`} />,
  (t) => <path d="M12 2c6 4.5 6 15.5 0 20-6-4.5-6-15.5 0-20z" transform={`rotate(${t} 12 12)`} />,
  (t) => <path d="M3 20L12 3l9 17z" transform={`rotate(${t} 12 12)`} />,
  (t) => <path d="M5 22V13a7 7 0 0 1 14 0v9z" transform={`rotate(${t} 12 12)`} />,
  (t) => <rect x="2" y="9" width="20" height="7" transform={`rotate(${t} 12 12)`} />,
]
function CutPaper({ n, colour, inkBig = false, third = false }) {
  const r = rng(n + 505)
  const big = pick(r, CUTS)
  const turn = Math.floor(r() * 8) * 45
  const sx = 12 + between(r, -4, 4)
  const sy = 12 + between(r, -4, 4)
  const sr = between(r, 2.4, 3.4)
  const stripTurn = between(r, -60, 60)
  return (
    <g filter="url(#ink-paper)">
      <g fill={inkBig ? 'currentColor' : colour.tone}>{big(turn)}</g>
      {third && <rect x="4" y="13.2" width="16" height="3" fill="var(--surface-card)" transform={`rotate(${stripTurn.toFixed(1)} 12 12)`} />}
      <circle cx={sx} cy={sy} r={sr} fill={inkBig ? colour.tone : 'currentColor'} />
    </g>
  )
}

// ── 5. Dabs ──────────────────────────────────────────────────────────
const DAB_PATTERNS = [
  [[12, 12, 4.2]],
  [[8.5, 12, 2.6], [15.5, 12, 2.6]],
  [[7.5, 16.5, 2.2], [12, 12, 2.2], [16.5, 7.5, 2.2]],
  [[12, 7.6, 2.3], [7.6, 15.2, 2.3], [16.4, 15.2, 2.3]],
  [[8.5, 8.5, 2], [15.5, 8.5, 2], [8.5, 15.5, 2], [15.5, 15.5, 2]],
  [[7.5, 7.5, 1.8], [16.5, 7.5, 1.8], [12, 12, 1.8], [7.5, 16.5, 1.8], [16.5, 16.5, 1.8]],
  [[6.5, 14, 1.7], [9.5, 10, 1.7], [14.5, 10, 1.7], [17.5, 14, 1.7]],
  [[10.5, 10.5, 3.6], [16.5, 16, 1.8]],
  [[12, 6.8, 1.9], [12, 12, 1.9], [12, 17.2, 1.9]],
  [[8.5, 7.5, 1.7], [15.5, 7.5, 1.7], [8.5, 12, 1.7], [15.5, 12, 1.7], [8.5, 16.5, 1.7], [15.5, 16.5, 1.7]],
]
// mode: 'ink' | 'mixed' (ink and colour) | 'dash' (short marker dashes)
function Dabs({ n, colour, mode = 'ink' }) {
  const r = rng(n + 707)
  const pattern = DAB_PATTERNS[n % DAB_PATTERNS.length]
  const angle = between(r, 0, 180)
  return (
    <g filter="url(#ink-felt)">
      {pattern.map(([x, y, rad], i) => {
        const jx = x + between(r, -0.5, 0.5)
        const jy = y + between(r, -0.5, 0.5)
        if (mode === "dash" || mode === "dashmix") {
          const a = ((angle + between(r, -12, 12)) * Math.PI) / 180
          const L = rad * 1.1
          return <path key={i} d={`M${(jx - L * Math.cos(a)).toFixed(2)} ${(jy - L * Math.sin(a)).toFixed(2)}L${(jx + L * Math.cos(a)).toFixed(2)} ${(jy + L * Math.sin(a)).toFixed(2)}`} {...STROKE} strokeWidth={rad * 0.95} stroke={mode === "dashmix" && i % 2 ? colour.tone : "currentColor"} />
        }
        return (
          <ellipse key={i} cx={jx} cy={jy} rx={rad * between(r, 0.9, 1.1)} ry={rad * between(r, 0.85, 1.05)} fill={mode === 'mixed' && i % 2 ? colour.tone : undefined} />
        )
      })}
    </g>
  )
}
function BigDab({ n, colour }) {
  const r = rng(n + 808)
  const cx = 12 + between(r, -2.5, 2.5)
  const cy = 12 + between(r, -2.5, 2.5)
  const a = between(r, 0, Math.PI * 2)
  return (
    <g filter="url(#ink-felt)">
      <path d={blobPath(r, 6.6, 1.3, cx, cy)} fill={toneFill(colour)} opacity={isSand(colour) ? 1 : 0.8} />
      <circle cx={cx + 6.4 * Math.cos(a)} cy={cy + 6.4 * Math.sin(a)} r="2.1" />
    </g>
  )
}

// ── 6. Hatch ─────────────────────────────────────────────────────────
const HATCH_REGIONS = [
  <circle key="c" cx="12" cy="12" r="6.8" />,
  <rect key="s" x="6" y="6" width="12" height="12" />,
  <path key="t" d="M12 4.5l8 14H4z" />,
  <path key="h" d="M4.5 14a7.5 7.5 0 0 1 15 0z" />,
  <path key="d" d="M12 4l8 8-8 8-8-8z" />,
]
const HATCH_OUTLINES = [
  <circle key="c" cx="12" cy="12" r="6.8" />,
  <rect key="s" x="6" y="6" width="12" height="12" />,
  <path key="t" d="M12 4.5l8 14H4z" />,
  <path key="h" d="M4.5 14a7.5 7.5 0 0 1 15 0z" />,
  <path key="d" d="M12 4l8 8-8 8-8-8z" />,
]
// tone: hatch in the colour; outline: marker outline; negative: hatch around the shape
function Hatch({ n, colour, tone = false, outline = false, negative = false }) {
  const id = safeId(useId())
  const r = rng(n + 909)
  const k = n % HATCH_REGIONS.length
  const angle = pick(r, [30, 45, 60, -30, -45, 90, 0])
  const gap = between(r, 1.5, 2.2)
  const cross = r() < 0.4
  const lines = []
  for (let x = -14; x <= 14; x += gap) lines.push(`M${12 + x} -4V28`)
  const hatch = (
    <g filter="url(#ink-pencil)" style={tone ? { color: colour.tone } : undefined}>
      <path d={lines.join('')} transform={`rotate(${angle} 12 12)`} {...STROKE} strokeWidth="1" />
      {cross && <path d={lines.join('')} transform={`rotate(${angle + 90} 12 12)`} {...STROKE} strokeWidth="0.8" />}
    </g>
  )
  if (negative) {
    return (
      <>
        <mask id={id}>
          <rect x="-4" y="-4" width="32" height="32" fill="white" />
          <g fill="black">{HATCH_REGIONS[k]}</g>
        </mask>
        <g mask={`url(#${id})`}>{hatch}</g>
      </>
    )
  }
  return (
    <>
      <clipPath id={id}>{HATCH_REGIONS[k]}</clipPath>
      <g clipPath={`url(#${id})`}>{hatch}</g>
      {outline && <g filter="url(#ink-felt)" {...STROKE} strokeWidth="1.6">{HATCH_OUTLINES[k]}</g>}
    </>
  )
}

// ── 7. Critters ──────────────────────────────────────────────────────
const EYES = [
  (x, y) => <circle cx={x} cy={y} r="1.5" />,
  (x, y) => <path d={`M${x - 1.6} ${y}a1.6 1.6 0 0 0 3.2 0`} {...STROKE} strokeWidth="1.5" />,
  (x, y) => <path d={`M${x - 1.6} ${y + 0.6}a1.6 1.6 0 0 1 3.2 0`} {...STROKE} strokeWidth="1.5" />,
  (x, y) => <circle cx={x} cy={y} r="1.7" {...STROKE} strokeWidth="1.3" />,
  (x, y) => <path d={`M${x - 1.5} ${y}h3`} {...STROKE} strokeWidth="1.6" />,
]
const MOUTHS = [
  (y) => <path d={`M9 ${y}q3 3 6 0`} {...STROKE} strokeWidth="1.6" />,
  (y) => <path d={`M9.5 ${y + 1}h5`} {...STROKE} strokeWidth="1.6" />,
  (y) => <ellipse cx="12" cy={y + 1} rx="1.4" ry="1.7" />,
  (y) => <path d={`M8.6 ${y}q1.7 2 3.4 0q1.7 2 3.4 0`} {...STROKE} strokeWidth="1.5" />,
  (y) => <path d={`M9 ${y + 2}q3-3 6 0`} {...STROKE} strokeWidth="1.6" />,
]
function Critter({ n, colour, cheeks = false }) {
  const r = rng(n + 1111)
  const eye = pick(r, EYES)
  const mouth = pick(r, MOUTHS)
  const spread = between(r, 2.6, 3.6)
  const ey = between(r, 9.5, 11)
  return (
    <>
      {cheeks && (
        <g fill={colour.tone} opacity={isSand(colour) ? 0.5 : 0.75} filter="url(#ink-felt)">
          <ellipse cx={12 - spread - 1.4} cy={ey + 3.2} rx="1.9" ry="1.3" />
          <ellipse cx={12 + spread + 1.4} cy={ey + 3.2} rx="1.9" ry="1.3" />
        </g>
      )}
      <g filter="url(#ink-felt)">
        {eye(12 - spread, ey)}
        {eye(12 + spread, ey)}
        {mouth(ey + between(r, 3.6, 4.6))}
      </g>
    </>
  )
}
function CritterPebble({ n, colour }) {
  return (
    <>
      <path d={blobPath(rng(n + 1212), 10, 1.6)} fill={toneFill(colour)} opacity={toneOpacity(colour)} />
      <Critter n={n} colour={colour} />
    </>
  )
}

// ── 8. Sprigs ────────────────────────────────────────────────────────
const SPRIGS = [
  () => <><path d="M6 18C6 10 11 6 18 6c0 7-4 12-12 12z" /><path d="M6 18l7-7" stroke="var(--av-bg)" strokeWidth="1.2" strokeLinecap="round" /></>,
  () => <><path d="M12 20V5" {...STROKE} strokeWidth="1.8" /><path d="M12 9c-2-.5-3.5-2-4-4 2 .3 3.6 1.8 4 4zM12 9c2-.5 3.5-2 4-4-2 .3-3.6 1.8-4 4zM12 14c-2.4-.5-4-2.2-4.6-4.6 2.4.3 4.1 2 4.6 4.6zM12 14c2.4-.5 4-2.2 4.6-4.6-2.4.3-4.1 2-4.6 4.6z" /></>,
  () => <>{[0, 60, 120, 180, 240, 300].map((a) => <ellipse key={a} cx="12" cy="7.4" rx="2" ry="3.3" transform={`rotate(${a} 12 12)`} />)}<circle cx="12" cy="12" r="2.2" fill="var(--av-bg)" /></>,
  () => <><path d="M12 20v-7" {...STROKE} strokeWidth="1.8" /><path d="M7.5 6.5l2.2 2 2.3-3 2.3 3 2.2-2v4.5a4.5 4.5 0 0 1-9 0z" /></>,
  () => <><path d="M12 20v-7" {...STROKE} strokeWidth="1.8" /><circle cx="12" cy="8.4" r="2.8" /><circle cx="8.6" cy="12.4" r="2.8" /><circle cx="15.4" cy="12.4" r="2.8" /></>,
  () => <path d="M8 19c0-5-1-8-3-11M12 19c0-6 0-10 1-14M16 19c0-4 1-7 3.5-9" {...STROKE} strokeWidth="2" />,
  () => <><path d="M7 10.5c0-3 2.2-4.5 5-4.5s5 1.5 5 4.5z" /><path d="M8.2 11.5h7.6c0 4.3-1.7 7-3.8 7s-3.8-2.7-3.8-7z" /></>,
  () => <><path d="M7 19c2-3 4-7 4-14" {...STROKE} strokeWidth="1.8" /><path d="M10.6 8l3.4-1M10 11l4-.6M9 14l4 .4M8 16.6l3.4 1" {...STROKE} strokeWidth="1.6" /></>,
  () => <><path d="M5.5 12a6.5 5 0 0 1 13 0z" /><path d="M10.2 12h3.6v6.5h-3.6z" /></>,
  () => <><path d="M12 5c-2 3-4 5-4 9M12 5c1.5 3 3.5 4.5 4 7" {...STROKE} strokeWidth="1.6" /><circle cx="8" cy="16" r="2.8" /><circle cx="16" cy="14.4" r="2.6" /></>,
]
function Sprig({ n, colour, split }) {
  const id = safeId(useId())
  const art = SPRIGS[n % SPRIGS.length]
  if (!split) return <g filter="url(#ink-felt)">{art()}</g>
  // Two colours: the top (flower, leaf) in colour, the stem in ink.
  return (
    <>
      <clipPath id={`${id}t`}><rect x="-6" y="-6" width="36" height="17.5" /></clipPath>
      <clipPath id={`${id}b`}><rect x="-6" y="11.5" width="36" height="20" /></clipPath>
      <g filter="url(#ink-felt)">
        <g clipPath={`url(#${id}b)`}>{art()}</g>
        <g clipPath={`url(#${id}t)`} style={{ color: colour.tone }}>{art()}</g>
      </g>
    </>
  )
}

// ═════════════════════ New ideas (round 3) ═══════════════════════════

// ── 9. Constellations: dots joined by a pencil line ──────────────────
function Constellation({ n, colour, tinted }) {
  const r = rng(n + 1313)
  const count = 3 + Math.floor(r() * 3)
  const pts = []
  for (let guard = 0; pts.length < count && guard < 300; guard++) {
    const a = r() * Math.PI * 2
    const d = Math.sqrt(r()) * 7.2
    const p = [12 + d * Math.cos(a), 12 + d * Math.sin(a)]
    if (pts.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > 4.4)) pts.push(p)
  }
  // Nearest-neighbour walk, so the line never crosses itself much.
  const order = [pts[0]]
  const left = pts.slice(1)
  while (left.length) {
    const last = order[order.length - 1]
    let best = 0
    left.forEach((q, i) => { if (Math.hypot(q[0] - last[0], q[1] - last[1]) < Math.hypot(left[best][0] - last[0], left[best][1] - last[1])) best = i })
    order.push(left.splice(best, 1)[0])
  }
  const big = Math.floor(r() * order.length)
  return (
    <>
      <g filter="url(#ink-pencil)" style={tinted ? { color: colour.tone } : undefined}><path d={toPath(order)} {...STROKE} strokeWidth={tinted ? 1.3 : 1} /></g>
      <g filter="url(#ink-felt)">{order.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === big ? 2.3 : 1.4} fill={tinted && i === big ? colour.tone : undefined} />)}</g>
    </>
  )
}

// ── 10. Stamps: a rubber stamp, uneven ink, a little crooked ─────────
function Stamp({ n }) {
  const r = rng(n + 1515)
  const sides = 3 + Math.floor(r() * 6)
  const rot = r() * Math.PI * 2
  const R = sides === 3 ? 5.2 : 4.5
  const poly = Array.from({ length: sides }, (_, i) => {
    const th = rot + (i * 2 * Math.PI) / sides
    return [12 + R * Math.cos(th), 12 + R * Math.sin(th)]
  })
  const inner = pick(r, ['none', 'dots', 'ring'])
  const tilt = between(r, -14, 14)
  return (
    <g filter="url(#ink-dry)" transform={`rotate(${tilt.toFixed(1)} 12 12)`}>
      <circle cx="12" cy="12" r="8.7" {...STROKE} strokeWidth="1.6" />
      {inner === 'ring' && <circle cx="12" cy="12" r="7" {...STROKE} strokeWidth="0.7" />}
      {inner === 'dots' && Array.from({ length: 14 }, (_, i) => {
        const th = (i * 2 * Math.PI) / 14
        return <circle key={i} cx={12 + 7 * Math.cos(th)} cy={12 + 7 * Math.sin(th)} r="0.55" />
      })}
      <path d={toPath(poly, true)} />
    </g>
  )
}

// ── 11. Stitches: a running stitch in thread, with the odd knot ──────
function Stitches({ n, colour, tinted }) {
  const r = rng(n + 1717)
  const kind = pick(r, ['circle', 'wave', 'spiral', 'cross', 'square', 'zig'])
  let d
  if (kind === 'circle') d = 'M12 5.2a6.8 6.8 0 1 1-.01 0'
  else if (kind === 'cross') d = 'M6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5'
  else if (kind === 'square') d = 'M6.5 6.5h11v11h-11z'
  else if (kind === 'zig') d = 'M4 15l4-6 4 6 4-6 4 6'
  else if (kind === 'wave') {
    const pts = []
    for (let i = 0; i <= 80; i++) pts.push([3 + (18 * i) / 80, 12 + 4 * Math.sin((i / 80) * Math.PI * 3)])
    d = toPath(pts)
  } else {
    const pts = []
    for (let i = 0; i <= 160; i++) {
      const th = (i / 160) * Math.PI * 4.2
      pts.push([12 + (0.5 + th * 0.55) * Math.cos(th), 12 + (0.5 + th * 0.55) * Math.sin(th)])
    }
    d = toPath(pts)
  }
  const tilt = Math.floor(r() * 4) * 22.5
  const knots = Math.floor(r() * 3)
  return (
    <g filter="url(#ink-felt)" transform={`rotate(${tilt} 12 12)`}>
      <path d={d} {...STROKE} strokeWidth="1.5" strokeDasharray="1 2.7" stroke={tinted ? colour.tone : "currentColor"} />
      {Array.from({ length: knots }, (_, i) => <circle key={i} cx={between(r, 6, 18)} cy={between(r, 6, 18)} r="1.3" />)}
    </g>
  )
}

// ── 12. Contours: a little topographic map ───────────────────────────
function Contours({ n, colour }) {
  const r = rng(n + 1919)
  const levels = 3 + Math.floor(r() * 3)
  const a = [between(r, 0.6, 1.8), between(r, 0.2, 1.1), between(r, 0, 0.6)]
  const p = [r() * 6.28, r() * 6.28, r() * 6.28]
  const peak = [12 + between(r, -3, 3), 12 + between(r, -3, 3)]
  const rings = Array.from({ length: levels }, (_, k) => {
    const f = k / levels
    const s = 1 - f * 0.7
    return blobAt(12 + (peak[0] - 12) * f, 12 + (peak[1] - 12) * f, 9 - f * 8, a.map((v) => v * s), p)
  })
  return (
    <>
      <g filter="url(#ink-pencil)">{rings.map((d, i) => <path key={i} d={d} {...STROKE} strokeWidth="0.9" />)}</g>
      <circle cx={peak[0]} cy={peak[1]} r="1.4" fill={colour.tone} />
    </>
  )
}

// ── 13. Brush: one tapered brush stroke ──────────────────────────────
function taper(pts, maxW) {
  const L = []
  const R = []
  pts.forEach(([x, y], i) => {
    const [x0, y0] = pts[Math.max(0, i - 1)]
    const [x1, y1] = pts[Math.min(pts.length - 1, i + 1)]
    const len = Math.hypot(x1 - x0, y1 - y0) || 1
    const nx = -(y1 - y0) / len
    const ny = (x1 - x0) / len
    const t = i / (pts.length - 1)
    const w = 0.3 + maxW * Math.pow(Math.sin(Math.PI * t), 0.5) * (1 - 0.4 * t)
    L.push([x + (nx * w) / 2, y + (ny * w) / 2])
    R.push([x - (nx * w) / 2, y - (ny * w) / 2])
  })
  return toPath([...L, ...R.reverse()], true)
}
const bez = (p0, p1, p2, p3, t) => {
  const u = 1 - t
  return [0, 1].map((k) => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k])
}
function Brush({ n }) {
  const r = rng(n + 2121)
  const kind = pick(r, ['enso', 'enso', 'swoosh', 'arc', 'comma', 'pair'])
  const strokes = []
  if (kind === 'enso') {
    const a0 = r() * Math.PI * 2
    const sweep = between(r, 5, 5.8)
    strokes.push([Array.from({ length: 70 }, (_, i) => {
      const th = a0 + (sweep * i) / 69
      return [12 + 6.8 * Math.cos(th), 12 + 6.8 * Math.sin(th)]
    }), 3.4])
  } else if (kind === 'swoosh') {
    const lift = between(r, 6, 12)
    strokes.push([Array.from({ length: 60 }, (_, i) => bez([3.5, 16], [9, 16 - lift], [14, 8 + lift], [20.5, 7], i / 59)), 3.6])
  } else if (kind === 'arc') {
    const a0 = r() * Math.PI * 2
    strokes.push([Array.from({ length: 50 }, (_, i) => {
      const th = a0 + (Math.PI * 1.1 * i) / 49
      return [12 + 7 * Math.cos(th), 12 + 7 * Math.sin(th)]
    }), 4.2])
  } else if (kind === 'comma') {
    strokes.push([Array.from({ length: 40 }, (_, i) => bez([8, 6.5], [15, 7], [17, 13], [10.5, 18.5], i / 39)), 5.5])
  } else {
    strokes.push([Array.from({ length: 30 }, (_, i) => bez([5, 9], [9, 7], [14, 8], [19, 7], i / 29)), 3.2])
    strokes.push([Array.from({ length: 30 }, (_, i) => bez([5, 16], [9, 14.5], [14, 16], [19, 14], i / 29)), 3.2])
  }
  const tilt = between(r, -30, 30)
  return (
    <g filter="url(#ink-dry)" transform={`rotate(${tilt.toFixed(1)} 12 12)`}>
      {strokes.map(([pts, w], i) => <path key={i} d={taper(pts, w)} />)}
    </g>
  )
}

// ── 14. Quilt: four tiles, each a quarter disc, half, dot or corner ──
function Quilt({ n, colour }) {
  const base = safeId(useId())
  const r = rng(n + 2323)
  const cells = [[0, 0], [12, 0], [0, 12], [12, 12]]
  return (
    <g filter="url(#ink-paper)">
      {cells.map(([x, y], i) => {
        const kind = pick(r, ['quarter', 'quarter', 'quarter', 'half', 'dot', 'tri'])
        const corner = Math.floor(r() * 4)
        const fill = r() < 0.5 ? toneFill(colour) : 'currentColor'
        const cx = x + (corner % 2) * 12
        const cy = y + (corner > 1 ? 12 : 0)
        const id = `${base}-${i}`
        let shape
        if (kind === 'quarter') shape = <circle cx={cx} cy={cy} r="12" />
        else if (kind === 'half') shape = corner % 2 ? <rect x={x} y={y} width="12" height="6" /> : <rect x={x} y={y} width="6" height="12" />
        else if (kind === 'dot') shape = <circle cx={x + 6} cy={y + 6} r="3.6" />
        else shape = <path d={`M${cx} ${cy}L${x + 12 - (cx - x)} ${cy}L${cx} ${y + 12 - (cy - y)}z`} />
        return (
          <g key={i} clipPath={`url(#${id})`}>
            <clipPath id={id}><rect x={x} y={y} width="12" height="12" /></clipPath>
            <g fill={fill}>{shape}</g>
          </g>
        )
      })}
    </g>
  )
}

// ── 15. Monogram: your initial, in marker, with one doodle ───────────
const NAMES = ['Sam', 'Ada', 'Noor', 'Kai', 'Lena', 'Omar', 'Pia', 'Jules', 'Ravi', 'Theo', 'Mina', 'Elif', 'Bo', 'Wren']
function Monogram({ n, colour }) {
  const r = rng(n + 2525)
  const letter = NAMES[n % NAMES.length][0]
  const deco = pick(r, ['underline', 'dot', 'circle', 'tick'])
  const tilt = between(r, -8, 8)
  return (
    <g transform={`rotate(${tilt.toFixed(1)} 12 12)`}>
      {deco === 'dot' && <circle cx="16.6" cy="8.2" r="3" fill={toneFill(colour)} />}
      {deco === 'circle' && (
        <Tint color={colour.tone}><g filter="url(#ink-felt)"><ellipse cx="12" cy="12" rx="8.2" ry="7.4" {...STROKE} strokeWidth="1.6" transform="rotate(-12 12 12)" /></g></Tint>
      )}
      <g filter="url(#ink-felt)">
        <text x="12" y="17.6" textAnchor="middle" fontSize="16" fontWeight="600" className="font-heading" fill="currentColor">{letter}</text>
      </g>
      {deco === 'underline' && (
        <Tint color={colour.tone}><g filter="url(#ink-felt)"><path d="M6.5 19.6q5.5-1.8 11 .2" {...STROKE} strokeWidth="1.8" /></g></Tint>
      )}
      {deco === 'tick' && (
        <Tint color={colour.tone}><g filter="url(#ink-felt)"><path d="M16.5 5.5l1 1.4 2.4-2.6" {...STROKE} strokeWidth="1.6" /></g></Tint>
      )}
    </g>
  )
}

// ── 16. Origami: folded paper, each face a different shade ───────────
const FOLDS = [
  [[[12, 3.5], [19.5, 11], [12, 20.5]], [[12, 3.5], [12, 20.5], [4.5, 11]]],
  [[[4, 19], [12, 4.5], [12, 19]], [[12, 4.5], [20, 19], [12, 19]]],
  [[[5, 5], [19, 5], [5, 19]], [[19, 5], [19, 19], [5, 19]], [[19, 5], [12, 12], [5, 19]]],
  [[[3.5, 14], [12, 6], [12, 14]], [[12, 6], [20.5, 9.5], [12, 14]], [[12, 14], [17, 19], [8.5, 18.5]]],
  [[[12, 4], [20, 12], [12, 12]], [[20, 12], [12, 20], [12, 12]], [[12, 20], [4, 12], [12, 12]], [[4, 12], [12, 4], [12, 12]]],
  [[[3.5, 12.5], [20.5, 12.5], [16.5, 18.5], [7.5, 18.5]], [[12, 4], [12, 12.5], [5.5, 12.5]], [[12, 4], [18.5, 12.5], [12, 12.5]]],
]
function Origami({ n, colour }) {
  const r = rng(n + 2727)
  const fold = FOLDS[n % FOLDS.length]
  const turn = Math.floor(r() * 4) * 90
  const fills = [
    { fill: colour.tone, opacity: 1 },
    { fill: 'currentColor', opacity: 0.85 },
    { fill: colour.tone, opacity: 0.5 },
    { fill: 'currentColor', opacity: 0.55 },
  ]
  return (
    <g filter="url(#ink-paper)" transform={`rotate(${turn} 12 12)`}>
      {fold.map((face, i) => <path key={i} d={toPath(face, true)} {...fills[i]} />)}
    </g>
  )
}

// ═════════════════════ New ideas (round 4) ═══════════════════════════

// ── 17. Weave: strips woven over and under ───────────────────────────
function Weave({ n, colour }) {
  const r = rng(n + 2929)
  const three = r() < 0.6
  const pos = three ? [6.5, 12, 17.5] : [8.5, 15.5]
  const w = three ? 4.4 : 5.8
  const turn = pick(r, [0, 45, 30, -30])
  const swap = r() < 0.5
  const vFill = swap ? 'currentColor' : colour.tone
  const hFill = swap ? colour.tone : 'currentColor'
  const edge = { stroke: 'var(--av-bg)', strokeWidth: 0.7 }
  return (
    <g filter="url(#ink-paper)" transform={`rotate(${turn} 12 12)`}>
      {pos.map((p) => <rect key={`v${p}`} x={p - w / 2} y="-6" width={w} height="36" fill={vFill} {...edge} />)}
      {pos.map((p) => <rect key={`h${p}`} x="-6" y={p - w / 2} width="36" height={w} fill={hFill} {...edge} />)}
      {pos.flatMap((px, i) => pos.map((py, j) => ((i + j) % 2 === 0 ? <rect key={`o${i}${j}`} x={px - w / 2} y={py - w / 2} width={w} height={w} fill={vFill} {...edge} /> : null)))}
    </g>
  )
}

// ── 18. Stipple: a shape made only of fine dots ──────────────────────
function Stipple({ n, colour }) {
  const r = rng(n + 3131)
  const a = r() * Math.PI * 2
  const kind = pick(r, ['fade', 'fade', 'ring', 'spot'])
  const sx = 12 + between(r, -3, 3)
  const sy = 12 + between(r, -3, 3)
  const dots = []
  for (let i = 0; i < 600 && dots.length < 150; i++) {
    const x = between(r, 1, 23)
    const y = between(r, 1, 23)
    let p
    if (kind === 'fade') p = Math.max(0, ((x - 12) * Math.cos(a) + (y - 12) * Math.sin(a)) / 10 + 0.15)
    else if (kind === 'ring') p = Math.max(0, 1 - Math.abs(Math.hypot(x - 12, y - 12) - 6.5) / 2.4)
    else p = Math.max(0, 1 - Math.hypot(x - sx, y - sy) / 6.5)
    if (r() < p * p * 1.2) dots.push([x, y])
  }
  return <g>{dots.map(([x, y], i) => <circle key={i} cx={x.toFixed(2)} cy={y.toFixed(2)} r="0.6" fill={i % 6 === 0 ? colour.tone : undefined} />)}</g>
}

// ── 19. Linocut: a solid shape with carved gouge lines ───────────────
function Linocut({ n, colour, tinted }) {
  const id = safeId(useId())
  const r = rng(n + 3333)
  const shape = blobPath(r, 8, 1.3)
  const a = between(r, 0, 180)
  const cuts = []
  for (let o = between(r, -2, 1); o <= 8; o += 1.7) {
    const s = between(r, -8, -2)
    const e = between(r, 1, 8)
    cuts.push(`M${s.toFixed(2)} ${o.toFixed(2)}L${e.toFixed(2)} ${(o + between(r, -0.4, 0.4)).toFixed(2)}`)
  }
  return (
    <>
      <clipPath id={id}><path d={shape} /></clipPath>
      <g filter="url(#ink-felt)">
        <path d={shape} fill={tinted ? colour.tone : undefined} />
        <g clipPath={`url(#${id})`}>
          <path d={cuts.join("")} transform={`translate(12 12) rotate(${a.toFixed(1)})`} stroke={tinted ? "currentColor" : "var(--av-bg)"} strokeWidth="0.85" strokeLinecap="round" fill="none" />
        </g>
      </g>
    </>
  )
}

// ── 20. Waveform: a voice, drawn as marker bars ──────────────────────
function Waveform({ n, colour }) {
  const r = rng(n + 3535)
  const bars = 5 + 2 * Math.floor(r() * 3)
  const gap = 15 / (bars - 1)
  const f = [between(r, 0.5, 1.5), between(r, 1.5, 3)]
  const ph = [r() * 6.28, r() * 6.28]
  const hi = Math.floor(r() * bars)
  return (
    <g filter="url(#ink-felt)">
      {Array.from({ length: bars }, (_, i) => {
        const t = i / (bars - 1)
        const h = 2 + 11 * Math.abs(0.55 * Math.sin(f[0] * t * Math.PI + ph[0]) + 0.45 * Math.sin(f[1] * t * Math.PI + ph[1]))
        const x = 4.5 + i * gap
        return <path key={i} d={`M${x.toFixed(2)} ${(12 - h / 2).toFixed(2)}V${(12 + h / 2).toFixed(2)}`} {...STROKE} strokeWidth={bars > 7 ? 1.4 : 1.9} style={i === hi ? { color: colour.tone } : undefined} />
      })}
    </g>
  )
}

// ── 21. Washi tape: two or three torn strips, crossing ───────────────
function tapePath(len, h, r) {
  const x0 = -len / 2
  const x1 = len / 2
  const teeth = 4
  const pts = [[x0, -h / 2], [x1, -h / 2]]
  for (let i = 1; i < teeth; i++) pts.push([x1 + (i % 2 ? 0.7 : -0.3) * between(r, 0.6, 1.2), -h / 2 + (h * i) / teeth])
  pts.push([x1, h / 2], [x0, h / 2])
  for (let i = teeth - 1; i > 0; i--) pts.push([x0 + (i % 2 ? -0.7 : 0.3) * between(r, 0.6, 1.2), -h / 2 + (h * i) / teeth])
  return toPath(pts, true)
}
function Washi({ n, colour }) {
  const r = rng(n + 3737)
  const count = 2 + Math.floor(r() * 2)
  const fills = [{ fill: colour.tone, opacity: 0.85 }, { fill: 'currentColor', opacity: 0.82 }, { fill: 'var(--surface-card)', opacity: 0.92 }]
  return (
    <g filter="url(#ink-paper)">
      {Array.from({ length: count }, (_, i) => {
        const len = between(r, 15, 21)
        const h = between(r, 4.4, 5.8)
        const a = between(r, -40, 40) + i * 62
        const cx = 12 + between(r, -2.5, 2.5)
        const cy = 12 + between(r, -2.5, 2.5)
        return <path key={i} d={tapePath(len, h, r)} transform={`translate(${cx.toFixed(2)} ${cy.toFixed(2)}) rotate(${a.toFixed(1)})`} {...fills[i]} />
      })}
    </g>
  )
}

// ── 22. Splatter: one splat of ink and its droplets ──────────────────
function Splatter({ n, colour }) {
  const r = rng(n + 3939)
  const cx = 12 + between(r, -1.5, 1.5)
  const cy = 12 + between(r, -1.5, 1.5)
  const body = blobPath(r, 4.6, 2.6, cx, cy)
  const drops = Array.from({ length: 3 + Math.floor(r() * 4) }, () => [r() * 6.28, between(r, 6, 9), between(r, 0.6, 1.5)])
  const inTone = r() < 0.5
  return (
    <g filter="url(#ink-felt)">
      <path d={body} fill={inTone ? colour.tone : undefined} />
      {drops.map(([a, d, rad], i) => (
        <g key={i} fill={inTone && i % 2 ? colour.tone : undefined}>
          <circle cx={cx + d * Math.cos(a)} cy={cy + d * Math.sin(a)} r={rad} />
          {i % 2 === 0 && <path d={`M${cx} ${cy}L${(cx + d * 0.72 * Math.cos(a)).toFixed(2)} ${(cy + d * 0.72 * Math.sin(a)).toFixed(2)}`} stroke={inTone ? colour.tone : 'currentColor'} strokeWidth="1.1" strokeLinecap="round" />}
        </g>
      ))}
    </g>
  )
}

// ── 23. Kaleidoscope: one small shape, turned five to eight times ────
function Kaleidoscope({ n, colour, tinted }) {
  const r = rng(n + 4141)
  const k = 5 + Math.floor(r() * 4)
  const petal = pick(r, ['ellipse', 'tri', 'dot', 'drop'])
  const d = between(r, 4.8, 6.6)
  const inner = pick(r, ['dots', 'none', 'ring'])
  const shape = {
    ellipse: <ellipse cx="12" cy={12 - d} rx="1.5" ry="2.6" />,
    tri: <path d={`M12 ${12 - d - 2.6}l2.1 3.8h-4.2z`} />,
    dot: <circle cx="12" cy={12 - d} r="1.7" />,
    drop: <path d={`M12 ${12 - d - 2.8}c1.6 1.8 1.9 3.2 0 4.6-1.9-1.4-1.6-2.8 0-4.6z`} />,
  }[petal]
  return (
    <g filter="url(#ink-felt)">
      {Array.from({ length: k }, (_, i) => <g key={i} fill={tinted && i % 2 ? colour.tone : undefined} transform={`rotate(${(360 * i) / k} 12 12)`}>{shape}</g>)}
      {inner === 'dots' && Array.from({ length: k }, (_, i) => <circle key={`d${i}`} cx="12" cy={12 - (d - 3.2)} r="0.9" fill={colour.tone} transform={`rotate(${(360 * (i + 0.5)) / k} 12 12)`} />)}
      {inner === 'ring' && <circle cx="12" cy="12" r="2.4" fill="none" stroke={colour.tone} strokeWidth="1.3" />}
      <circle cx="12" cy="12" r="1.1" />
    </g>
  )
}

// ── 24. Cross-stitch: a mirrored 5×5 sampler, stitched in X's ────────
function CrossStitch({ n, colour }) {
  const r = rng(n + 4343)
  const cells = []
  for (let y = 0; y < 5; y++) {
    for (let x = 0; x < 3; x++) {
      if (r() < 0.5) {
        const tone = r() < 0.3
        cells.push([x, y, tone])
        if (x < 2) cells.push([4 - x, y, tone])
      }
    }
  }
  if (cells.length < 4) cells.push([2, 1, false], [2, 2, true], [2, 3, false])
  const s = 2.8
  return (
    <g filter="url(#ink-felt)">
      {cells.map(([x, y, tone], i) => {
        const x0 = 5 + x * s + 0.45
        const y0 = 5 + y * s + 0.45
        const x1 = x0 + s - 0.9
        const y1 = y0 + s - 0.9
        return <path key={i} d={`M${x0} ${y0}L${x1} ${y1}M${x1} ${y0}L${x0} ${y1}`} {...STROKE} strokeWidth="0.9" style={tone ? { color: colour.tone } : undefined} />
      })}
    </g>
  )
}

// ── 25. Cairn: three or four stones, balanced ────────────────────────
function stonePath(cx, cy, rx, ry, r) {
  const p = [r() * 6.28, r() * 6.28]
  const a = [between(r, 0.04, 0.1), between(r, 0.02, 0.06)]
  const pts = []
  for (let i = 0; i < 60; i++) {
    const th = (i / 60) * Math.PI * 2
    const k = 1 + a[0] * Math.cos(2 * th + p[0]) + a[1] * Math.cos(3 * th + p[1])
    pts.push([cx + rx * k * Math.cos(th), cy + ry * k * Math.sin(th)])
  }
  return toPath(pts, true)
}
function Cairn({ n, colour }) {
  const r = rng(n + 4545)
  const count = 3 + Math.floor(r() * 2)
  const toneFirst = r() < 0.5
  let y = 20.6
  let w = between(r, 6, 7.2)
  const stones = []
  for (let i = 0; i < count; i++) {
    const h = between(r, 2.3, 3) * (count === 4 ? 0.8 : 1)
    stones.push(stonePath(12 + between(r, -1.2, 1.2), y - h, w, h, r))
    y -= 2 * h - 0.2
    w *= between(r, 0.68, 0.84)
  }
  return (
    <g filter="url(#ink-felt)">
      {stones.map((d, i) => <path key={i} d={d} fill={(i % 2 === 0) === toneFirst ? colour.tone : 'currentColor'} stroke="var(--av-bg)" strokeWidth="0.6" />)}
    </g>
  )
}

// ── 26. Drip: paint poured over the top, running down ────────────────
function Drip({ n, colour }) {
  const r = rng(n + 4747)
  const paint = r() < 0.5 ? 'currentColor' : colour.tone
  const top = between(r, 7, 10)
  const drips = Array.from({ length: 2 + Math.floor(r() * 3) }, () => [between(r, 4, 20), between(r, 1.4, 2.4), top + between(r, 3, 10)])
  const edge = []
  for (let i = 0; i <= 24; i++) edge.push([-2 + (i * 28) / 24, top + Math.sin(i * 1.3 + r() * 0.5) * 0.6])
  const band = toPath([[-2, -2], [26, -2], ...edge.reverse()], true)
  return (
    <g fill={paint} filter="url(#ink-felt)">
      <path d={band} />
      {drips.map(([x, w, end], i) => (
        <g key={i}>
          <rect x={x - w / 2} y={top - 1} width={w} height={end - top + 1} />
          <circle cx={x} cy={end} r={(w / 2) * 1.2} />
        </g>
      ))}
    </g>
  )
}

// ═════════════════════ New ideas (round 5) ═══════════════════════════

// ── 27. Landscape: two or three hill ridges and a sun ────────────────
function Landscape({ n, colour }) {
  const r = rng(n + 4949)
  const layers = 2 + Math.floor(r() * 2)
  const sun = [between(r, 6, 18), between(r, 5.5, 9)]
  const sunR = between(r, 1.8, 2.8)
  const looks = [{ fill: colour.tone }, { fill: 'currentColor', opacity: 0.5 }, { fill: 'currentColor' }]
  const ridges = Array.from({ length: layers }, (_, k) => {
    const base = 13 + k * 3.3 + between(r, -0.8, 0.8)
    const amp = between(r, 1.5, 3.4) * (1 - k * 0.25)
    const f = between(r, 0.8, 2.2)
    const ph = r()
    const sharp = r() < 0.45
    const pts = []
    for (let i = 0; i <= 48; i++) {
      const x = -2 + (28 * i) / 48
      const t = (f * x) / 24 + ph
      const wave = sharp ? 1 - 4 * Math.abs(t - Math.floor(t + 0.5)) : Math.sin(t * Math.PI * 2)
      pts.push([x, base - amp * wave])
    }
    pts.push([26, 28], [-2, 28])
    return toPath(pts, true)
  })
  const style = layers === 2 ? [looks[0], looks[2]] : looks
  return (
    <g filter="url(#ink-paper)">
      <circle cx={sun[0]} cy={sun[1]} r={sunR} fill={colour.tone} />
      {ridges.map((d, i) => <path key={i} d={d} {...style[i]} />)}
    </g>
  )
}

// ── 28. Sticker: a die-cut sticker with one corner peeling ───────────
function Sticker({ n, colour }) {
  const r = rng(n + 5151)
  const shape = blobPath(r, 7.4, 1.1)
  const mark = pick(r, PEBBLE_MARKS)
  const a = r() * Math.PI * 2
  const R = 9
  const A = [12 + R * Math.cos(a - 0.5), 12 + R * Math.sin(a - 0.5)]
  const B = [12 + R * Math.cos(a + 0.5), 12 + R * Math.sin(a + 0.5)]
  const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]
  const out = [12 + 14 * Math.cos(a), 12 + 14 * Math.sin(a)]
  const tipIn = [mid[0] - (Math.cos(a) * 3.2), mid[1] - (Math.sin(a) * 3.2)]
  return (
    <>
      <path d={shape} fill="currentColor" opacity="0.14" transform="translate(0.5 0.8)" />
      <path d={shape} fill={colour.tone} stroke="var(--surface-card)" strokeWidth="2.2" strokeLinejoin="round" />
      <g filter="url(#ink-felt)">{mark(12, 12)}</g>
      <path d={toPath([A, out, B], true)} fill="var(--av-bg)" />
      <path d={toPath([A, tipIn, B], true)} fill="var(--surface-card)" stroke="currentColor" strokeOpacity="0.18" strokeWidth="0.4" strokeLinejoin="round" />
    </>
  )
}

// ── 29. Tally: two to nine marks, counted in fives ───────────────────
function Tally({ n, colour }) {
  const r = rng(n + 5353)
  const count = 2 + Math.floor(r() * 8)
  const groups = []
  for (let left = count; left > 0; left -= 5) groups.push(Math.min(5, left))
  const step = 2.2
  const widthOf = (g) => (Math.min(g, 4) - 1) * step
  const total = groups.reduce((s, g) => s + widthOf(g), 0) + (groups.length - 1) * 3.4
  let x = 12 - total / 2
  const lines = []
  groups.forEach((g, gi) => {
    const x0 = x
    for (let i = 0; i < Math.min(g, 4); i++) {
      const lean = between(r, -0.6, 0.6)
      lines.push(<path key={`${gi}-${i}`} d={`M${(x + lean).toFixed(2)} ${between(r, 6.6, 7.6).toFixed(2)}L${(x - lean).toFixed(2)} ${between(r, 16.4, 17.4).toFixed(2)}`} {...STROKE} strokeWidth="1.6" />)
      x += step
    }
    x -= step
    if (g === 5) lines.push(<path key={`${gi}-d`} d={`M${(x0 - 1.4).toFixed(2)} 14.8L${(x + 1.4).toFixed(2)} 9`} {...STROKE} strokeWidth="1.6" style={{ color: colour.tone }} />)
    x += 3.4
  })
  return <g filter="url(#ink-felt)">{lines}</g>
}

// ── 30. Bubbles: a handful of drawn circles, a few filled ────────────
function Bubbles({ n, colour }) {
  const r = rng(n + 5555)
  const count = 4 + Math.floor(r() * 4)
  const bubbles = []
  for (let guard = 0; bubbles.length < count && guard < 300; guard++) {
    const rad = between(r, 1.4, 4.8)
    const a = r() * Math.PI * 2
    const d = Math.sqrt(r()) * (9 - rad)
    const b = [12 + d * Math.cos(a), 12 + d * Math.sin(a), rad]
    if (bubbles.every((q) => Math.hypot(q[0] - b[0], q[1] - b[1]) > (q[2] + b[2]) * 0.8)) bubbles.push(b)
  }
  return (
    <g filter="url(#ink-felt)">
      {bubbles.map(([x, y, rad], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={rad} fill={i % 3 === 0 ? colour.tone : 'none'} stroke="currentColor" strokeWidth="1.1" />
          {rad > 3 && <path d={`M${x - rad * 0.55} ${y - rad * 0.1}a${rad * 0.6} ${rad * 0.6} 0 0 1 ${rad * 0.5} ${-rad * 0.45}`} {...STROKE} strokeWidth="0.9" />}
        </g>
      ))}
    </g>
  )
}

// ── 31. Sparkline: a tiny hand-drawn chart on graph paper ────────────
function Sparkline({ n, colour }) {
  const r = rng(n + 5757)
  const steps = 5 + Math.floor(r() * 3)
  const trend = between(r, -1.4, 0.6)
  const pts = []
  let y = between(r, 13, 17)
  for (let i = 0; i < steps; i++) {
    pts.push([5 + (14 * i) / (steps - 1), y])
    y = Math.min(18, Math.max(6, y + trend + between(r, -2.6, 2.6)))
  }
  const grid = [6, 9.5, 13, 16.5].map((v) => `M4 ${v}H20M${v + 0.5} 4V20`).join('')
  const [ex, ey] = pts[pts.length - 1]
  return (
    <>
      <g filter="url(#ink-pencil)" opacity="0.4"><path d={grid} {...STROKE} strokeWidth="0.45" /></g>
      <g filter="url(#ink-felt)">
        <path d={toPath(pts)} {...STROKE} strokeWidth="1.6" />
        <circle cx={ex} cy={ey} r="1.8" fill={colour.tone} stroke="currentColor" strokeWidth="0.9" />
      </g>
    </>
  )
}

// ── 32. Blocks: one to four isometric cubes, stacked ─────────────────
const BLOCK_SETS = [
  [[0, 0, 0]],
  [[0, 0, 0], [0, 0, 1]],
  [[0, 0, 0], [1, 0, 0]],
  [[0, 0, 0], [1, 0, 0], [0, 0, 1]],
  [[0, 0, 0], [0, 1, 0], [1, 0, 0]],
  [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 1, 0]],
  [[0, 0, 0], [0, 0, 1], [0, 0, 2]],
]
function Blocks({ n, colour, tinted }) {
  const r = rng(n + 5959)
  const set = BLOCK_SETS[n % BLOCK_SETS.length]
  const s = set.length > 2 ? 5.4 : 7
  const w = s * 0.866
  const h = s * 0.5
  const topTone = r() < 0.6 || tinted
  const cubes = [...set].sort((p, q) => p[0] + p[1] - (q[0] + q[1]) || p[2] - q[2]).map(([i, j, k]) => {
    const x = (i - j) * w
    const y = (i + j) * h - k * s
    return [x, y]
  })
  const xs = cubes.flatMap(([x]) => [x - w, x + w])
  const ys = cubes.flatMap(([, y]) => [y, y - 2 * h - s])
  const dx = 12 - (Math.min(...xs) + Math.max(...xs)) / 2
  const dy = 12 - (Math.min(...ys) + Math.max(...ys)) / 2
  const edge = { stroke: "var(--av-bg)", strokeWidth: 0.5, strokeLinejoin: "round" }
  // Offset the points themselves: the filter region is in these coordinates.
  return (
    <g filter="url(#ink-paper)">
      {cubes.map(([cx0, cy0]) => [cx0 + dx, cy0 + dy]).map(([x, y], i) => (
        <g key={i}>
          <path d={toPath([[x, y], [x - w, y - h], [x - w, y - h - s], [x, y - s]], true)} fill="currentColor" {...edge} />
          <path d={toPath([[x, y], [x + w, y - h], [x + w, y - h - s], [x, y - s]], true)} fill="currentColor" opacity="0.6" {...edge} />
          <path d={toPath([[x, y - s], [x - w, y - h - s], [x, y - 2 * h - s], [x + w, y - h - s]], true)} fill={topTone ? colour.tone : 'var(--surface-card)'} {...edge} />
        </g>
      ))}
    </g>
  )
}

// ── 33. Arches: nested arches, colour and ink in turn ────────────────
function Arches({ n, colour }) {
  const r = rng(n + 6161)
  const bands = 3 + Math.floor(r() * 3)
  const R = 8.6
  const bw = R / (bands + 0.4)
  const turn = pick(r, [0, 0, 90, 180, 270])
  const toneFirst = r() < 0.5
  const by = 16.5
  return (
    <g filter="url(#ink-paper)" transform={`rotate(${turn} 12 12)`}>
      {Array.from({ length: bands }, (_, i) => {
        const ro = R - i * bw
        const ri = Math.max(0, ro - bw)
        const d = ri > 0.3
          ? `M${12 - ro} ${by}A${ro} ${ro} 0 0 1 ${12 + ro} ${by}L${12 + ri} ${by}A${ri} ${ri} 0 0 0 ${12 - ri} ${by}Z`
          : `M${12 - ro} ${by}A${ro} ${ro} 0 0 1 ${12 + ro} ${by}Z`
        return <path key={i} d={d} fill={(i % 2 === 0) === toneFirst ? colour.tone : 'currentColor'} />
      })}
    </g>
  )
}

// ── 34. Planets: a striped planet, maybe a ring, maybe moons ─────────
function Planet({ n, colour }) {
  const id = safeId(useId())
  const r = rng(n + 6363)
  const pr = between(r, 4.4, 5.8)
  const ring = r() < 0.6
  const tilt = between(r, -30, 30)
  const inkBody = r() < 0.5
  const stripes = Array.from({ length: 1 + Math.floor(r() * 3) }, () => [between(r, -pr, pr), between(r, 0.8, 1.8)])
  const moons = Array.from({ length: Math.floor(r() * 3) }, () => {
    const a = r() * Math.PI * 2
    return [12 + 9 * Math.cos(a), 12 + 9 * Math.sin(a), between(r, 0.7, 1.3)]
  })
  const rx = pr + 4
  const ry = between(r, 1.6, 2.6)
  return (
    <g filter="url(#ink-felt)">
      <clipPath id={id}><circle cx="12" cy="12" r={pr} /></clipPath>
      {ring && <path d={`M${-rx} 0A${rx} ${ry} 0 0 1 ${rx} 0`} transform={`translate(12 12) rotate(${tilt.toFixed(1)})`} {...STROKE} strokeWidth="1.2" />}
      <circle cx="12" cy="12" r={pr} fill={inkBody ? 'currentColor' : colour.tone} />
      <g clipPath={`url(#${id})`} transform={`rotate(${tilt.toFixed(1)} 12 12)`}>
        {stripes.map(([y, t], i) => <rect key={i} x="4" y={12 + y - t / 2} width="16" height={t} fill={inkBody ? colour.tone : 'currentColor'} />)}
      </g>
      {ring && <path d={`M${-rx} 0A${rx} ${ry} 0 0 0 ${rx} 0`} transform={`translate(12 12) rotate(${tilt.toFixed(1)})`} {...STROKE} strokeWidth="1.2" />}
      {moons.map(([x, y, rad], i) => <circle key={i} cx={x} cy={y} r={rad} />)}
    </g>
  )
}

// ── 35. Terrazzo: chips of stone set in the colour ───────────────────
function Terrazzo({ n, colour }) {
  const r = rng(n + 6565)
  const count = 12 + Math.floor(r() * 9)
  const fills = [colour.tone, 'currentColor', 'var(--surface-card)']
  return (
    <g filter="url(#ink-paper)">
      {Array.from({ length: count }, (_, i) => {
        const a = r() * Math.PI * 2
        const d = Math.sqrt(r()) * 10.5
        const cx = 12 + d * Math.cos(a)
        const cy = 12 + d * Math.sin(a)
        const sides = 3 + Math.floor(r() * 3)
        const size = between(r, 0.8, 2.3)
        const rot = r() * Math.PI * 2
        const pts = Array.from({ length: sides }, (_, k) => {
          const th = rot + (k * 2 * Math.PI) / sides + between(r, -0.3, 0.3)
          const rr = size * between(r, 0.7, 1.1)
          return [cx + rr * Math.cos(th), cy + rr * Math.sin(th)]
        })
        return <path key={i} d={toPath(pts, true)} fill={fills[i % 3]} />
      })}
    </g>
  )
}

// ── 36. Watercolour: a wet wash of colour, a pencil line that misses ─
function Watercolour({ n, colour }) {
  const r = rng(n + 6767)
  const a = [between(r, 0.6, 1.6), between(r, 0.2, 1), between(r, 0, 0.5)]
  const p = [r() * 6.28, r() * 6.28, r() * 6.28]
  const cx = 12 + between(r, -1, 1)
  const cy = 12 + between(r, -1, 1)
  const wash = colour.tone
  const offset = [between(r, -1.8, 1.8), between(r, -1.8, 1.8)]
  return (
    <>
      <g filter="url(#ink-wet)">
        <path d={blobAt(cx, cy, 7.4, a, p)} fill={wash} opacity="0.35" />
        <path d={blobAt(cx + 0.6, cy + 0.4, 6, a, p.map((v) => v + 1))} fill={wash} opacity="0.35" />
        <path d={blobAt(cx, cy, 7.4, a, p)} fill="none" stroke={wash} strokeWidth="0.7" opacity="0.8" />
      </g>
      <g filter="url(#ink-pencil)">
        <path d={blobAt(cx + offset[0], cy + offset[1], 6.6, a.map((v) => v * 0.6), p.map((v) => v + 2))} {...STROKE} strokeWidth="0.8" />
      </g>
    </>
  )
}

// ═════════════════════ New ideas (round 6) ═══════════════════════════

// ── 37. Halftone: a newsprint dot screen that swells and shrinks ─────
function Halftone({ n, colour }) {
  const r = rng(n + 6969)
  const a = r() * Math.PI * 2
  const kind = pick(r, ['linear', 'radial', 'radial'])
  const fx = 12 + between(r, -4, 4)
  const fy = 12 + between(r, -4, 4)
  const inTone = r() < 0.3
  const step = 2.4
  const dots = []
  for (let i = -7; i <= 7; i++) {
    for (let j = -7; j <= 7; j++) {
      const x = 12 + (i - j) * step * 0.707
      const y = 12 + (i + j) * step * 0.707
      if (Math.hypot(x - 12, y - 12) > 11.5) continue
      const v = kind === 'linear'
        ? ((x - 12) * Math.cos(a) + (y - 12) * Math.sin(a)) / 22 + 0.5
        : 1 - Math.hypot(x - fx, y - fy) / 11
      const rad = Math.max(0, Math.min(1, v)) * 1.3
      if (rad > 0.18) dots.push([x, y, rad])
    }
  }
  return <g fill={inTone ? colour.tone : undefined}>{dots.map(([x, y, rad], i) => <circle key={i} cx={x.toFixed(2)} cy={y.toFixed(2)} r={rad.toFixed(2)} />)}</g>
}

// ── 38. Venn: two or three circles, the overlap in ink ───────────────
function Venn({ n, colour }) {
  const id = safeId(useId())
  const r = rng(n + 7171)
  const three = r() < 0.35
  const rad = three ? 4.8 : between(r, 5, 6)
  const sep = rad * between(r, 0.85, 1.15)
  const rot = r() * Math.PI * 2
  const centres = three
    ? [0, 1, 2].map((k) => [12 + sep * 0.62 * Math.cos(rot + k * 2.094), 12 + sep * 0.62 * Math.sin(rot + k * 2.094)])
    : [0, 1].map((k) => [12 + (sep / 2) * Math.cos(rot + k * Math.PI), 12 + (sep / 2) * Math.sin(rot + k * Math.PI)])
  return (
    <g filter="url(#ink-paper)">
      <clipPath id={id}><circle cx={centres[0][0]} cy={centres[0][1]} r={rad} /></clipPath>
      <circle cx={centres[0][0]} cy={centres[0][1]} r={rad} fill={colour.tone} />
      <g clipPath={`url(#${id})`}>{centres.slice(1).map(([x, y], i) => <circle key={i} cx={x} cy={y} r={rad} />)}</g>
      {centres.slice(1).map(([x, y], i) => <circle key={`o${i}`} cx={x} cy={y} r={rad} fill="none" stroke="currentColor" strokeWidth="1.2" />)}
    </g>
  )
}

// ── 39. Spirograph: one closed loop-the-loop curve in fine pen ───────
const SPIRO = [[5, 3], [7, 4], [8, 3], [7, 2], [9, 4], [5, 2], [8, 5], [10, 3]]
function Spirograph({ n, colour }) {
  const r = rng(n + 7373)
  const [R, rr] = SPIRO[n % SPIRO.length]
  const d = rr * between(r, 0.6, 1.2)
  const scale = 8.8 / (R - rr + d)
  const gcd = (a, b) => (b ? gcd(b, a % b) : a)
  const turns = rr / gcd(R, rr)
  const pts = []
  for (let i = 0; i <= 720; i++) {
    const t = (i / 720) * turns * Math.PI * 2
    pts.push([
      12 + scale * ((R - rr) * Math.cos(t) + d * Math.cos(((R - rr) / rr) * t)),
      12 + scale * ((R - rr) * Math.sin(t) - d * Math.sin(((R - rr) / rr) * t)),
    ])
  }
  const inTone = r() < 0.35
  return (
    <g filter="url(#ink-felt)" style={inTone ? { color: colour.tone } : undefined}>
      <path d={toPath(pts, true)} {...STROKE} strokeWidth="0.8" />
    </g>
  )
}

// ── 40. Mobile: a little hanging sculpture, balanced ─────────────────
function Mobile({ n, colour }) {
  const r = rng(n + 7575)
  const y0 = 7 + between(r, -0.5, 0.5)
  const L = [between(r, 3.5, 6), y0 + between(r, -1.2, 1.2)]
  const Rt = [between(r, 17, 20), y0 + between(r, -1.2, 1.2)]
  const px = between(r, 9, 15)
  const py = L[1] + ((Rt[1] - L[1]) * (px - L[0])) / (Rt[0] - L[0])
  const leftDrop = between(r, 4, 8)
  const leftR = between(r, 2.2, 3)
  const half = r() < 0.5
  const sub = r() < 0.55
  const shape = (x, y, rad, fill, semi) => (semi
    ? <path d={`M${x - rad} ${y}A${rad} ${rad} 0 0 0 ${x + rad} ${y}Z`} fill={fill} />
    : <circle cx={x} cy={y + rad} r={rad} fill={fill} />)
  const lines = [`M${px.toFixed(2)} 2.5V${py.toFixed(2)}`, `M${L[0]} ${L[1]}L${Rt[0]} ${Rt[1]}`, `M${L[0]} ${L[1]}V${L[1] + leftDrop}`]
  let right
  if (sub) {
    const sy = Rt[1] + 3.2
    const a = [Rt[0] - between(r, 3, 4), sy + between(r, -0.8, 0.8)]
    const b = [Math.min(21.5, Rt[0] + between(r, 2, 3)), sy + between(r, -0.8, 0.8)]
    const da = between(r, 2, 4)
    const db = between(r, 2, 4)
    lines.push(`M${Rt[0]} ${Rt[1]}V${sy}`, `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`, `M${a[0]} ${a[1]}V${a[1] + da}`, `M${b[0]} ${b[1]}V${b[1] + db}`)
    right = <>{shape(a[0], a[1] + da, between(r, 1.4, 1.9), 'currentColor', false)}{shape(b[0], b[1] + db, between(r, 1.3, 1.8), colour.tone, true)}</>
  } else {
    const dr = between(r, 3, 7)
    lines.push(`M${Rt[0]} ${Rt[1]}V${Rt[1] + dr}`)
    right = shape(Rt[0], Rt[1] + dr, between(r, 1.8, 2.6), 'currentColor', !half)
  }
  return (
    <g filter="url(#ink-felt)">
      <path d={lines.join('')} {...STROKE} strokeWidth="0.8" />
      {shape(L[0], L[1] + leftDrop, leftR, colour.tone, half)}
      {right}
    </g>
  )
}

// ── 41. Bunting: a string of little flags, sagging ───────────────────
function Bunting({ n, colour }) {
  const r = rng(n + 7777)
  const P0 = [-1, between(r, 5, 9)]
  const P2 = [25, between(r, 5, 9)]
  const P1 = [12, Math.max(P0[1], P2[1]) + between(r, 4, 8)]
  const at = (t) => [0, 1].map((k) => (1 - t) * (1 - t) * P0[k] + 2 * (1 - t) * t * P1[k] + t * t * P2[k])
  const str = Array.from({ length: 41 }, (_, i) => at(i / 40))
  const flags = 4 + Math.floor(r() * 2)
  const fills = [colour.tone, 'currentColor', 'var(--surface-card)']
  const start = Math.floor(r() * 3)
  return (
    <>
      <g filter="url(#ink-felt)"><path d={toPath(str)} {...STROKE} strokeWidth="0.8" /></g>
      <g filter="url(#ink-paper)">
        {Array.from({ length: flags }, (_, i) => {
          const t = 0.14 + (0.72 * i) / (flags - 1)
          const A = at(t - 0.055)
          const B = at(t + 0.055)
          const tip = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + between(r, 4, 5)]
          return <path key={i} d={toPath([A, B, tip], true)} fill={fills[(i + start) % 3]} stroke="currentColor" strokeOpacity={(i + start) % 3 === 2 ? 0.3 : 0} strokeWidth="0.4" />
        })}
      </g>
    </>
  )
}

// ── 42. Inkblot: a Rorschach blot, mirrored down the middle ──────────
function Inkblot({ n, colour }) {
  const r = rng(n + 7979)
  const half = []
  half.push(blobPath(r, between(r, 3.6, 4.8), 2.4, 12 + between(r, 1.5, 3.5), 12 + between(r, -2, 2)))
  const lobes = 1 + Math.floor(r() * 2)
  for (let i = 0; i < lobes; i++) half.push(blobPath(r, between(r, 1.8, 2.8), 1.2, 12 + between(r, 4, 7.5), 12 + between(r, -6, 6)))
  const drops = Array.from({ length: 1 + Math.floor(r() * 3) }, () => [12 + between(r, 3, 9), 12 + between(r, -8, 8), between(r, 0.5, 1.1)])
  const inTone = r() < 0.35
  const art = (
    <>
      {half.map((d, i) => <path key={i} d={d} />)}
      {drops.map(([x, y, rad], i) => <circle key={`d${i}`} cx={x} cy={y} r={rad} />)}
      <path d="M12 7v10" stroke="currentColor" strokeWidth="2.4" />
    </>
  )
  return (
    <g filter="url(#ink-felt)" style={inTone ? { color: colour.tone } : undefined}>
      {art}
      <g transform="translate(24 0) scale(-1 1)">{art}</g>
    </g>
  )
}

// ── 43. Honeycomb: a cluster of hex cells, a few filled ──────────────
function Honeycomb({ n, colour }) {
  const r = rng(n + 8181)
  const R = 2.5
  const w = Math.sqrt(3) * R
  const cx = 12 + between(r, -2, 2)
  const cy = 12 + between(r, -2, 2)
  const reach = between(r, 5, 7.5)
  const cells = []
  for (let row = -4; row <= 4; row++) {
    for (let col = -4; col <= 4; col++) {
      const x = 12 + (col + (Math.abs(row) % 2 ? 0.5 : 0)) * w
      const y = 12 + row * 1.5 * R
      if (Math.hypot(x - cx, y - cy) > reach) continue
      const roll = r()
      const pts = Array.from({ length: 6 }, (_, k) => {
        const th = ((30 + 60 * k) * Math.PI) / 180
        return [x + (R - 0.25) * Math.cos(th), y + (R - 0.25) * Math.sin(th)]
      })
      cells.push([toPath(pts, true), roll < 0.25 ? colour.tone : roll < 0.38 ? 'currentColor' : 'none'])
    }
  }
  return (
    <g filter="url(#ink-felt)">
      {cells.map(([d, fill], i) => <path key={i} d={d} fill={fill} stroke="currentColor" strokeWidth="0.75" strokeLinejoin="round" />)}
    </g>
  )
}

// ── 44. Glyphs: a letter from an alphabet nobody speaks ──────────────
function Glyph({ n, colour }) {
  const r = rng(n + 8383)
  const node = (i) => [5 + (i % 3) * 7, 5 + Math.floor(i / 3) * 7]
  const walk = (steps) => {
    let at = Math.floor(r() * 9)
    const pts = [node(at)]
    const used = new Set()
    for (let s = 0; s < steps; s++) {
      const opts = []
      for (let j = 0; j < 9; j++) {
        const dx = Math.abs((j % 3) - (at % 3))
        const dy = Math.abs(Math.floor(j / 3) - Math.floor(at / 3))
        const key = [Math.min(at, j), Math.max(at, j)].join('-')
        if (j !== at && dx <= 1 && dy <= 1 && !used.has(key)) opts.push([j, key])
      }
      if (!opts.length) break
      const [j, key] = pick(r, opts)
      used.add(key)
      at = j
      pts.push(node(at))
    }
    return toPath(pts)
  }
  const main = walk(3 + Math.floor(r() * 3))
  const extra = r() < 0.45 ? walk(1) : null
  const mark = pick(r, ['dot', 'dot', 'ring', 'none'])
  const mx = pick(r, [5, 12, 19])
  return (
    <g filter="url(#ink-felt)">
      <path d={main} {...STROKE} strokeWidth="2.4" />
      {extra && <path d={extra} {...STROKE} strokeWidth="2.4" />}
      {mark === 'dot' && <circle cx={mx} cy="1.2" r="1.5" fill={colour.tone} />}
      {mark === 'ring' && <circle cx={mx} cy="22.8" r="1.5" fill="none" stroke={colour.tone} strokeWidth="1.2" />}
    </g>
  )
}

// ── 45. Aura: soft colour, blurred — no line at all ──────────────────
function Aura({ n, colour }) {
  const r = rng(n + 8585)
  const spot = () => [12 + between(r, -5, 5), 12 + between(r, -5, 5)]
  const [ax, ay] = spot()
  const [bx, by] = spot()
  const [cx, cy] = spot()
  return (
    <g filter="url(#ink-blur)">
      <circle cx={ax} cy={ay} r={between(r, 6, 8)} fill={colour.tone} opacity="0.9" />
      <circle cx={bx} cy={by} r={between(r, 3.5, 5)} fill="var(--surface-card)" opacity="0.9" />
      <circle cx={cx} cy={cy} r={between(r, 2.5, 4)} fill="currentColor" opacity="0.4" />
    </g>
  )
}

// ── 46. Burst: rays thrown out from one point ────────────────────────
function Burst({ n, colour }) {
  const r = rng(n + 8787)
  const cx = 12 + between(r, -2.5, 2.5)
  const cy = 12 + between(r, -2.5, 2.5)
  const count = 8 + Math.floor(r() * 9)
  const wedge = r() < 0.4
  const a0 = r() * Math.PI * 2
  return (
    <g filter="url(#ink-felt)">
      {Array.from({ length: count }, (_, i) => {
        const a = a0 + (i * 2 * Math.PI) / count
        const inner = between(r, 3, 4)
        const outer = inner + between(r, 3, 7)
        const tone = i % 3 === 0
        if (wedge) {
          const da = Math.PI / count / 2.2
          return <path key={i} d={toPath([[cx + inner * Math.cos(a - da), cy + inner * Math.sin(a - da)], [cx + outer * Math.cos(a), cy + outer * Math.sin(a)], [cx + inner * Math.cos(a + da), cy + inner * Math.sin(a + da)]], true)} fill={tone ? colour.tone : undefined} />
        }
        return <path key={i} d={`M${(cx + inner * Math.cos(a)).toFixed(2)} ${(cy + inner * Math.sin(a)).toFixed(2)}L${(cx + outer * Math.cos(a)).toFixed(2)} ${(cy + outer * Math.sin(a)).toFixed(2)}`} {...STROKE} strokeWidth="1.3" style={tone ? { color: colour.tone } : undefined} />
      })}
      <circle cx={cx} cy={cy} r="1.8" fill={colour.tone} />
    </g>
  )
}

// ═════════════════════ New ideas (round 7) ═══════════════════════════

// ── 47. Braid: two strands twisting over and under ───────────────────
function Braid({ n, colour }) {
  const r = rng(n + 8989)
  const k = between(r, 1.8, 3)
  const amp = between(r, 2.2, 3.2)
  const tilt = between(r, -35, 35)
  const N = 160
  const A = []
  const B = []
  for (let i = 0; i <= N; i++) {
    const x = -2 + (28 * i) / N
    const ph = (i / N) * k * Math.PI * 2
    A.push([x, 12 + amp * Math.sin(ph)])
    B.push([x, 12 - amp * Math.sin(ph)])
  }
  // Near every other crossing, strand B passes over strand A.
  const over = []
  let seg = []
  for (let i = 0; i <= N; i++) {
    const p = (i / N) * k * 2
    const m = Math.round(p)
    if (m % 2 === 1 && Math.abs(p - m) < 0.32) seg.push(B[i])
    else if (seg.length) { over.push(seg); seg = [] }
  }
  if (seg.length) over.push(seg)
  const gap = { fill: 'none', stroke: 'var(--av-bg)', strokeWidth: 4, strokeLinecap: 'butt' }
  return (
    <g filter="url(#ink-felt)" transform={`rotate(${tilt.toFixed(1)} 12 12)`}>
      <path d={toPath(B)} {...STROKE} strokeWidth="2.4" style={{ color: colour.tone }} />
      <path d={toPath(A)} {...gap} />
      <path d={toPath(A)} {...STROKE} strokeWidth="2.4" />
      {over.map((s, i) => <g key={i}><path d={toPath(s)} {...gap} /><path d={toPath(s)} {...STROKE} strokeWidth="2.4" style={{ color: colour.tone }} /></g>)}
    </g>
  )
}

// ── 48. Long shadow: a flat shape casting a long diagonal shadow ─────
function hull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const lower = []
  for (const q of p) { while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop(); lower.push(q) }
  const upper = []
  for (const q of [...p].reverse()) { while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop(); upper.push(q) }
  return lower.slice(0, -1).concat(upper.slice(0, -1))
}
function LongShadow({ n, colour }) {
  const r = rng(n + 9191)
  const kind = pick(r, ['circle', 'square', 'tri', 'pill', 'diamond'])
  const s = between(r, 3.8, 5)
  const cx = 12 - between(r, 1.5, 3.5)
  const cy = 12 - between(r, 1.5, 3.5)
  let pts
  if (kind === 'circle') pts = Array.from({ length: 36 }, (_, i) => [cx + s * Math.cos((i / 36) * 6.283), cy + s * Math.sin((i / 36) * 6.283)])
  else if (kind === 'square') pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [cx + x * s * 0.85, cy + y * s * 0.85])
  else if (kind === 'diamond') pts = [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([x, y]) => [cx + x * s * 1.15, cy + y * s * 1.15])
  else if (kind === 'tri') pts = [[0, -1.1], [1, 0.75], [-1, 0.75]].map(([x, y]) => [cx + x * s, cy + y * s])
  else {
    pts = []
    for (let i = 0; i <= 18; i++) { const t = -Math.PI / 2 + (i / 18) * Math.PI; pts.push([cx + s * 0.6 + s * 0.6 * Math.cos(t), cy + s * 0.6 * Math.sin(t)]) }
    for (let i = 0; i <= 18; i++) { const t = Math.PI / 2 + (i / 18) * Math.PI; pts.push([cx - s * 0.6 + s * 0.6 * Math.cos(t), cy + s * 0.6 * Math.sin(t)]) }
  }
  const a = (pick(r, [45, 45, 35, 55]) * Math.PI) / 180
  const v = [16 * Math.cos(a), 16 * Math.sin(a)]
  const shadow = hull([...pts, ...pts.map(([x, y]) => [x + v[0], y + v[1]])])
  return (
    <g filter="url(#ink-paper)">
      <path d={toPath(shadow, true)} fill={colour.tone} opacity={isSand(colour) ? 0.5 : 0.8} />
      <path d={toPath(pts, true)} fill="currentColor" />
    </g>
  )
}

// ── 49. Dice: one or two dice, rolled ────────────────────────────────
const PIPS = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
}
function Die({ x, y, size, rot, value, fill, pip, outline }) {
  const q = size * 0.27
  return (
    <g transform={`rotate(${rot.toFixed(1)} ${x} ${y})`}>
      <rect x={x - size / 2} y={y - size / 2} width={size} height={size} rx={size * 0.22} fill={fill} stroke={outline ? 'currentColor' : 'none'} strokeWidth="1" />
      {PIPS[value].map(([px, py], i) => <circle key={i} cx={x + px * q} cy={y + py * q} r={size * 0.09} fill={pip} />)}
    </g>
  )
}
function Dice({ n, colour, tinted }) {
  const r = rng(n + 9292)
  const two = r() < 0.55
  const roll = () => 1 + Math.floor(r() * 6)
  return (
    <g filter="url(#ink-felt)">
      {two ? (
        <>
          <Die x={8.6} y={9.8} size={7.6} rot={between(r, -18, 18)} value={roll()} fill="var(--surface-card)" pip="currentColor" outline />
          <Die x={15.6} y={14.8} size={7} rot={between(r, -18, 18)} value={roll()} fill={colour.tone} pip="currentColor" />
        </>
      ) : (
        <Die x={12} y={12} size={11} rot={between(r, -20, 20)} value={roll()} fill={r() < 0.5 || tinted ? colour.tone : "var(--surface-card)"} pip="currentColor" outline />
      )}
    </g>
  )
}

// ── 50. Chain: links seen flat and edge-on, interlocked ──────────────
function Chain({ n, colour }) {
  const r = rng(n + 9494)
  const count = 3 + Math.floor(r() * 2)
  const step = count === 3 ? 5.6 : 4.6
  const tilt = between(r, -50, 50)
  const inkRings = r() < 0.5
  const links = Array.from({ length: count }, (_, i) => 12 + (i - (count - 1) / 2) * step)
  return (
    <g filter="url(#ink-felt)" transform={`rotate(${tilt.toFixed(1)} 12 12)`}>
      {links.map((x, i) => (i % 2 === 0
        ? <ellipse key={i} cx={x} cy="12" rx={step * 0.66} ry="2.5" fill="none" stroke={inkRings ? 'currentColor' : colour.tone} strokeWidth="1.5" />
        : null))}
      {links.map((x, i) => (i % 2 === 1
        ? <rect key={i} x={x - step * 0.66} y="11" width={step * 1.32} height="2" rx="1" fill={inkRings ? colour.tone : 'currentColor'} />
        : null))}
    </g>
  )
}

// ── 51. Pinwheel: paper blades, turning ──────────────────────────────
function Pinwheel({ n, colour }) {
  const r = rng(n + 9696)
  const blades = pick(r, [4, 4, 5, 6])
  const R = between(r, 7.5, 9)
  const rot = r() * 360
  const curl = between(r, 0.55, 0.95)
  const fills = r() < 0.5 ? [colour.tone, 'currentColor'] : ['currentColor', colour.tone]
  return (
    <g filter="url(#ink-paper)" transform={`rotate(${rot.toFixed(1)} 12 12)`}>
      {Array.from({ length: blades }, (_, k) => (
        <path key={k} d={`M12 12L12 ${12 - R}Q${12 + R * curl} ${12 - R * 0.95} ${12 + R * 0.55} ${12 - R * 0.3}Z`} fill={fills[k % 2]} transform={`rotate(${(360 * k) / blades} 12 12)`} />
      ))}
      <circle cx="12" cy="12" r="1.3" fill="var(--surface-card)" />
    </g>
  )
}

// ── 52. Nautilus: a log spiral shell with its chambers ───────────────
function Nautilus({ n, colour }) {
  const r = rng(n + 9898)
  const b = between(r, 0.17, 0.22)
  const tMax = Math.PI * 3
  const a = 9 / Math.exp(b * tMax)
  const rot = r() * Math.PI * 2
  const flip = r() < 0.5 ? -1 : 1
  const at = (t) => {
    const rad = a * Math.exp(b * t)
    return [12.8 + rad * Math.cos(flip * t + rot), 12 + rad * Math.sin(flip * t + rot)]
  }
  const spiral = Array.from({ length: 121 }, (_, i) => at((i / 120) * tMax))
  const septa = []
  for (let t = tMax - 0.45; t > 2 * Math.PI + 0.2; t -= 0.55) {
    const [x1, y1] = at(t)
    const [x2, y2] = at(t - 2 * Math.PI)
    septa.push(`M${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}`)
  }
  return (
    <g filter="url(#ink-felt)">
      <path d={toPath(spiral, true)} fill={colour.tone} opacity={isSand(colour) ? 0.5 : 0.7} />
      <path d={septa.join('')} {...STROKE} strokeWidth="0.8" />
      <path d={toPath(spiral)} {...STROKE} strokeWidth="1.5" />
    </g>
  )
}

// ── 53. Plaid: see-through stripes crossing, darker where they meet ──
function Plaid({ n, colour }) {
  const r = rng(n + 1007)
  const band = () => [between(r, 2, 20), between(r, 1.5, 4.5)]
  const h = Array.from({ length: 2 + Math.floor(r() * 2) }, band)
  const v = Array.from({ length: 2 + Math.floor(r() * 2) }, band)
  const turn = pick(r, [0, 0, 45])
  const thin = [between(r, 3, 21), between(r, 3, 21)]
  return (
    <g transform={`rotate(${turn} 12 12)`}>
      {h.map(([y, w], i) => <rect key={`h${i}`} x="-6" y={y - w / 2} width="36" height={w} fill={i % 2 ? 'currentColor' : colour.tone} opacity={i % 2 ? 0.28 : 0.6} />)}
      {v.map(([x, w], i) => <rect key={`v${i}`} x={x - w / 2} y="-6" width={w} height="36" fill={i % 2 ? colour.tone : 'currentColor'} opacity={i % 2 ? 0.6 : 0.28} />)}
      <path d={`M-6 ${thin[0]}H30M${thin[1]} -6V30`} stroke="currentColor" strokeWidth="0.45" />
    </g>
  )
}

// ── 54. Abacus: beads slid along three wires ─────────────────────────
function Abacus({ n, colour }) {
  const r = rng(n + 1109)
  const toneRow = Math.floor(r() * 3)
  return (
    <g filter="url(#ink-felt)">
      {[7, 12, 17].map((y, row) => {
        const beads = 3 + Math.floor(r() * 3)
        const left = Math.floor(r() * (beads + 1))
        const xs = []
        for (let i = 0; i < left; i++) xs.push(5.2 + i * 3.1)
        for (let i = 0; i < beads - left; i++) xs.push(18.8 - i * 3.1)
        return (
          <g key={y}>
            <path d={`M3.5 ${y}H20.5`} {...STROKE} strokeWidth="0.6" />
            {xs.map((x, i) => <ellipse key={i} cx={x} cy={y} rx="1.45" ry="1.9" fill={row === toneRow ? colour.tone : 'currentColor'} />)}
          </g>
        )
      })}
    </g>
  )
}

// ── 55. Marbled paper: veins of colour and ink, combed ───────────────
function Marbled({ n, colour }) {
  const id = safeId(useId())
  const r = rng(n + 1211)
  const fx = between(r, 0.035, 0.07)
  const fy = fx * between(r, 1.6, 3)
  const turn = r() * 180
  const vein = (fid, seed, slope, cut) => (
    <filter id={fid} filterUnits="userSpaceOnUse" x="-6" y="-6" width="36" height="36">
      <feTurbulence type="turbulence" baseFrequency={`${fx.toFixed(3)} ${fy.toFixed(3)}`} numOctaves="2" seed={seed} result="t" />
      <feColorMatrix in="t" type="matrix" values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${slope} 0 0 0 ${cut}`} result="m" />
      <feComposite in="SourceGraphic" in2="m" operator="in" />
    </filter>
  )
  return (
    <>
      {vein(`${id}a`, n % 997, 7, -1.6)}
      {vein(`${id}b`, (n + 41) % 997, 14, -5)}
      <g transform={`rotate(${turn.toFixed(1)} 12 12)`}>
        <rect x="-6" y="-6" width="36" height="36" fill={colour.tone} filter={`url(#${id}a)`} />
        <rect x="-6" y="-6" width="36" height="36" fill="currentColor" filter={`url(#${id}b)`} />
      </g>
    </>
  )
}

// ── 56. Moiré: two fine patterns laid over each other ────────────────
function Moire({ n, colour }) {
  const r = rng(n + 1313)
  const kind = pick(r, ['rings', 'rings', 'lines'])
  if (kind === 'lines') {
    const gap = between(r, 1.2, 1.6)
    const lines = []
    for (let x = -8; x <= 32; x += gap) lines.push(`M${x.toFixed(2)} -8V32`)
    const a = between(r, 5, 12)
    return (
      <>
        <path d={lines.join('')} stroke="currentColor" strokeWidth="0.5" />
        <path d={lines.join('')} stroke={colour.tone} strokeWidth="0.6" transform={`rotate(${a.toFixed(1)} 12 12)`} />
      </>
    )
  }
  const gap = between(r, 1.2, 1.5)
  const off = [between(r, -3.5, 3.5), between(r, -3.5, 3.5)]
  const rings = (cx, cy, colourOf) => Array.from({ length: 12 }, (_, i) => <circle key={i} cx={cx} cy={cy} r={(i + 1) * gap} fill="none" stroke={colourOf} strokeWidth="0.5" />)
  return (
    <>
      {rings(12 - off[0] / 2, 12 - off[1] / 2, 'currentColor')}
      {rings(12 + off[0] / 2, 12 + off[1] / 2, colour.tone)}
    </>
  )
}

// ═════════════════════ Ideas, variations, looks ══════════════════════

// look: how the round behind the drawing is painted.
//   wash  — today's soft wash (default)  · tile  — the wash, on a rounded square
//   strong— a deep --profile-* colour     · paper — page-white with a hairline
//   bare  — nothing behind; the drawing makes its own shape
const LOOKS = {
  wash: (c) => ({ background: c.bg, color: 'var(--text-primary)', '--av-bg': c.bg }),
  tile: (c) => ({ background: c.bg, color: 'var(--text-primary)', '--av-bg': c.bg }),
  strong: (c) => ({ background: c.strong, color: c.strongFg, '--av-bg': c.strong }),
  paper: () => ({ background: 'var(--surface-card)', color: 'var(--text-primary)', '--av-bg': 'var(--surface-card)', boxShadow: 'inset 0 0 0 1px var(--border-default)' }),
  bare: () => ({ color: 'var(--text-primary)' }),
}

const IDEAS = [
  { key: 'marks', title: 'Marks, in marker', note: 'The round-1 marks, with a felt-tip edge. A hand-drawn set.', draw: Marks, inset: true },
  { key: 'scribble', title: 'Scribbles', note: 'Generated: one marker line runs edge to edge.', draw: Scribble },
  { key: 'pebble', title: 'Pebbles', note: 'Generated: a hand-cut blob with one bold mark poking past its edge.', draw: Pebble, look: 'bare' },
  { key: 'cut', title: 'Cut paper', note: 'Generated: two flat paper shapes, torn edges.', draw: CutPaper },
  { key: 'dabs', title: 'Dabs', note: 'Ten arrangements of uneven marker dots.', draw: Dabs, inset: true },
  { key: 'hatch', title: 'Hatch', note: 'Generated: pencil shading inside one plain shape.', draw: Hatch },
  { key: 'critter', title: 'Critters', note: 'Generated: two eyes and a mouth.', draw: Critter, inset: true },
  { key: 'sprig', title: 'Sprigs', note: 'A hand-drawn botanical set.', draw: Sprig, inset: true },
]

const NEW_IDEAS = [
  { key: 'constellation', title: 'Constellations', note: 'Generated: three to five marker dots, one bigger, joined by a pencil line. A little star map per person.', draw: Constellation },
  { key: 'stamp', title: 'Stamps', note: 'Generated: a rubber stamp — ring, inner border, a solid shape — in dry, uneven ink, pressed a bit crooked.', draw: Stamp },
  { key: 'stitch', title: 'Stitches', note: 'Generated: a running stitch in thread (circle, wave, spiral, cross, square, zigzag), sometimes with a knot.', draw: Stitches, inset: true },
  { key: 'contour', title: 'Contours', note: 'Generated: a tiny topographic map — nested pencil rings drifting to a coloured peak. Never repeats.', draw: Contours },
  { key: 'brush', title: 'Brush', note: 'Generated: one tapered brush stroke — an ensō circle, a swoosh, an arc, a comma, a pair — in dry ink.', draw: Brush },
  { key: 'quilt', title: 'Quilt', note: 'Generated: four tiles, each a quarter disc, half, dot or corner, in colour or ink. Pattern, not picture.', draw: Quilt },
  { key: 'monogram', title: 'Monogram', note: 'Your initial in marker, tilted, with one doodle in your colour — underline, dot, ring or tick.', draw: Monogram, inset: true },
  { key: 'origami', title: 'Origami', note: 'A folded-paper shape — kite, boat, bird, envelope — with each face a different shade.', draw: Origami, inset: true },
]

const NEW_IDEAS_2 = [
  { key: 'weave', title: 'Weave', note: 'Generated: two or three strips each way, woven over and under, in colour and ink. Turned at an angle.', draw: Weave },
  { key: 'stipple', title: 'Stipple', note: 'Generated: a fade, ring or spot built only from fine dots, a few in your colour. Like an engraving.', draw: Stipple },
  { key: 'linocut', title: 'Linocut', note: 'Generated: a solid ink pebble with carved gouge lines on one side, like a lino print.', draw: Linocut, inset: true },
  { key: 'waveform', title: 'Waveform', note: 'Generated: five to nine marker bars, like your voice on a recording. One bar in your colour.', draw: Waveform, inset: true },
  { key: 'washi', title: 'Washi tape', note: 'Generated: two or three strips of torn paper tape crossing, slightly see-through.', draw: Washi },
  { key: 'splatter', title: 'Splatter', note: 'Generated: one splat of ink or colour with its droplets flung outward.', draw: Splatter, inset: true },
  { key: 'kaleido', title: 'Kaleidoscope', note: 'Generated: one small shape — petal, drop, dot, point — turned five to eight times around a centre.', draw: Kaleidoscope, inset: true },
  { key: 'crossstitch', title: 'Cross-stitch', note: 'Generated: a mirrored 5×5 sampler stitched in little X’s, some in your colour.', draw: CrossStitch, inset: true },
  { key: 'cairn', title: 'Cairn', note: 'Generated: three or four stones balanced on each other, alternating colour and ink.', draw: Cairn, inset: true },
  { key: 'drip', title: 'Drip', note: 'Generated: paint poured over the top edge and running down in two to four drips.', draw: Drip },
]

const NEW_IDEAS_3 = [
  { key: 'landscape', title: 'Landscape', note: 'Generated: two or three hill ridges — rolling or sharp — under a sun, in torn paper.', draw: Landscape },
  { key: 'sticker', title: 'Sticker', note: 'Generated: a die-cut sticker with a white border, a marker mark, and one corner peeling up.', draw: Sticker, inset: true },
  { key: 'tally', title: 'Tally', note: 'Generated: two to nine tally marks, counted in fives; the strike-through is in your colour.', draw: Tally, inset: true },
  { key: 'bubbles', title: 'Bubbles', note: 'Generated: four to seven drawn circles, a few filled with colour, big ones with a shine.', draw: Bubbles },
  { key: 'sparkline', title: 'Sparkline', note: 'Generated: a tiny hand-drawn chart on faint graph paper, ending in a coloured dot.', draw: Sparkline },
  { key: 'blocks', title: 'Blocks', note: 'One to four isometric cubes, stacked — two shaded sides in ink, the tops in colour or white.', draw: Blocks },
  { key: 'arches', title: 'Arches', note: 'Generated: three to five nested arches, colour and ink in turn, sometimes turned on their side.', draw: Arches },
  { key: 'planet', title: 'Planets', note: 'Generated: a striped planet, sometimes ringed, sometimes with a moon or two.', draw: Planet, inset: true },
  { key: 'terrazzo', title: 'Terrazzo', note: 'Generated: a dozen or more stone chips in colour, ink and white, scattered like a terrazzo floor.', draw: Terrazzo },
  { key: 'watercolour', title: 'Watercolour', note: 'Generated: a wet wash of colour with a darker dried edge, and a pencil outline that doesn’t quite match it.', draw: Watercolour },
]

const NEW_IDEAS_4 = [
  { key: 'halftone', title: 'Halftone', note: 'Generated: a newsprint dot screen — dots swell toward one spot or one side and shrink away.', draw: Halftone },
  { key: 'venn', title: 'Venn', note: 'Generated: two or three overlapping circles; the overlap is filled in ink.', draw: Venn, inset: true },
  { key: 'spirograph', title: 'Spirograph', note: 'Generated: one closed loop-the-loop curve in fine pen, like the toy.', draw: Spirograph },
  { key: 'mobile', title: 'Mobile', note: 'Generated: a little hanging sculpture — a bar, strings, and shapes that balance.', draw: Mobile },
  { key: 'bunting', title: 'Bunting', note: 'Generated: a sagging string of little paper flags in colour, ink and white.', draw: Bunting },
  { key: 'inkblot', title: 'Inkblot', note: 'Generated: a Rorschach blot, mirrored down the middle. Everyone sees something different.', draw: Inkblot, inset: true },
  { key: 'honeycomb', title: 'Honeycomb', note: 'Generated: a cluster of hex cells drawn in marker, a few filled.', draw: Honeycomb },
  { key: 'glyph', title: 'Glyphs', note: 'Generated: a letter from a made-up alphabet — strokes on a 3×3 grid, sometimes with an accent.', draw: Glyph, inset: true },
  { key: 'aura', title: 'Aura', note: 'Generated: soft blurred colour — your tone, a highlight, a shadow. No line at all.', draw: Aura },
  { key: 'burst', title: 'Burst', note: 'Generated: rays or wedges thrown out from one point, a few in your colour.', draw: Burst },
]

const NEW_IDEAS_5 = [
  { key: 'braid', title: 'Braid', note: 'Generated: two marker strands — ink and colour — twisting over and under each other.', draw: Braid },
  { key: 'longshadow', title: 'Long shadow', note: 'Generated: a flat ink shape casting a long diagonal shadow in your colour.', draw: LongShadow },
  { key: 'dice', title: 'Dice', note: 'Generated: one or two dice, rolled — white and coloured, tilted.', draw: Dice, inset: true },
  { key: 'chain', title: 'Chain', note: 'Generated: three or four links, flat and edge-on, interlocked at an angle.', draw: Chain },
  { key: 'pinwheel', title: 'Pinwheel', note: 'Generated: four to six paper blades, curled, in colour and ink, with a white pin.', draw: Pinwheel, inset: true },
  { key: 'nautilus', title: 'Nautilus', note: 'Generated: a spiral shell with its chamber walls, turning left or right.', draw: Nautilus, inset: true },
  { key: 'plaid', title: 'Plaid', note: 'Generated: see-through stripes crossing, darker where they meet, with a fine thread line.', draw: Plaid },
  { key: 'abacus', title: 'Abacus', note: 'Generated: beads slid along three wires — a little count of your own; one row in colour.', draw: Abacus, inset: true },
  { key: 'marbled', title: 'Marbled paper', note: 'Generated: veins of colour and ink, combed like marbled endpapers. Every one is unique.', draw: Marbled },
  { key: 'moire', title: 'Moiré', note: 'Generated: two fine patterns — rings or lines — laid over each other so they shimmer.', draw: Moire },
]

const VARIATIONS = {
  marks: [
    { name: 'Strong colour', look: 'strong', inset: true, draw: Marks },
    { name: 'Cropped — runs off the edge', draw: ({ n }) => <Crop n={n} s={1.75}><Marks n={n} /></Crop> },
    { name: 'Riso print — a colour copy, slightly off', inset: true, draw: ({ n, colour }) => <><g transform="translate(1.4 1.2)"><Tint color={colour.tone}><Marks n={n} /></Tint></g><Marks n={n} /></> },
  ],
  scribble: [
    { name: 'Fine pen', draw: ({ n }) => <Scribble n={n} width={1.3} /> },
    { name: 'On a pebble — the Duet move', look: 'bare', draw: ({ n, colour }) => <><path d={blobPath(rng(n + 55), 8.8, 1.5)} fill={toneFill(colour)} opacity={toneOpacity(colour)} /><g transform="translate(12 12) scale(0.78) translate(-12 -12)"><Scribble n={n} /></g></> },
    { name: 'Two lines — colour and ink', draw: ({ n, colour }) => <><Tint color={colour.tone}><Scribble n={n + 50} width={2.8} /></Tint><Scribble n={n} width={1.8} /></> },
  ],
  pebble: [
    { name: 'Ink pebble, paper mark', look: 'bare', draw: ({ n, colour }) => <Pebble n={n} colour={colour} blob="ink" mark="paper" /> },
    { name: 'Two pebbles', look: 'bare', draw: TwoPebbles },
    { name: 'Drawn pebble, coloured mark', look: 'bare', draw: ({ n, colour }) => <Pebble n={n} colour={colour} blob="outline" mark="tone" /> },
  ],
  cut: [
    { name: 'On a tile', look: 'tile', draw: CutPaper },
    { name: 'Three pieces — a paper strip', draw: ({ n, colour }) => <CutPaper n={n} colour={colour} third /> },
    { name: 'Ink shape, coloured dot', draw: ({ n, colour }) => <CutPaper n={n} colour={colour} inkBig /> },
  ],
  dabs: [
    { name: 'Two inks', inset: true, draw: ({ n, colour }) => <Dabs n={n} colour={colour} mode="mixed" /> },
    { name: 'Dashes', inset: true, draw: ({ n, colour }) => <Dabs n={n} colour={colour} mode="dash" /> },
    { name: 'One big dab and a dot', draw: BigDab },
  ],
  hatch: [
    { name: 'Coloured pencil', look: 'paper', draw: ({ n, colour }) => <Hatch n={n} colour={colour} tone /> },
    { name: 'With a marker outline', draw: ({ n, colour }) => <Hatch n={n} colour={colour} outline /> },
    { name: 'Negative — shade around the shape', draw: ({ n, colour }) => <Hatch n={n} colour={colour} negative /> },
  ],
  critter: [
    { name: 'On a pebble', look: 'bare', draw: CritterPebble },
    { name: 'Blushing', inset: true, draw: ({ n, colour }) => <Critter n={n} colour={colour} cheeks /> },
    { name: 'Strong colour', look: 'strong', inset: true, draw: Critter },
  ],
  sprig: [
    { name: 'Coloured, on paper', look: 'paper', inset: true, draw: ({ n, colour }) => <Tint color={colour.tone}><Sprig n={n} /></Tint> },
    { name: 'Strong colour', look: 'strong', inset: true, draw: Sprig },
    { name: 'Cropped — runs off the edge', draw: ({ n }) => <Crop n={n} s={1.6}><Sprig n={n} /></Crop> },
  ],
}

// ── The avatar ───────────────────────────────────────────────────────
const SIZES = { 16: 'size-4', 20: 'size-5', 24: 'size-6', 32: 'size-8', 40: 'size-10', 56: 'size-14' }
const SHAPE = { bare: '', tile: 'rounded-[28%] overflow-hidden' }

function SymbolAvatar({ spec, n, colour, size = 40 }) {
  const Draw = spec.draw
  const look = spec.look || 'wash'
  return (
    <span className={`${SIZES[size]} shrink-0 inline-flex items-center justify-center ${SHAPE[look] ?? 'rounded-full overflow-hidden'}`} style={LOOKS[look](colour)}>
      <svg viewBox="0 0 24 24" fill="currentColor" overflow="visible" className={spec.inset ? 'size-[80%]' : 'size-full'} aria-hidden="true">
        <Draw n={n} colour={colour} />
      </svg>
    </span>
  )
}

const PEOPLE = ['Sam Rivera', 'Ada Lin', 'Noor Haddad']
const colourFor = (offset) => (i) => COLOURS[(i * 3 + offset) % COLOURS.length]

function IdeaRow({ spec, offset }) {
  const ten = Array.from({ length: 10 }, (_, i) => i + offset)
  const colourOf = colourFor(offset)
  return (
    <div className="flex flex-col gap-[var(--gap-md)]">
      <div className="flex flex-wrap gap-[var(--gap-sm)]">
        {ten.map((n, i) => <SymbolAvatar key={n} spec={spec} n={n} colour={colourOf(i)} />)}
      </div>
      <div className="flex items-center gap-[var(--gap-lg)]">
        <div className="flex items-end gap-[var(--gap-sm)]">
          {[16, 20, 24, 32, 56].map((s) => <SymbolAvatar key={s} spec={spec} n={ten[0]} colour={colourOf(0)} size={s} />)}
        </div>
        <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-card)] px-3 py-2 flex items-center gap-[var(--gap-md)]">
          <span className="text-body text-[var(--text-primary)]">Launch email</span>
          <SymbolAvatar spec={spec} n={ten[1]} colour={colourOf(1)} size={16} />
        </div>
        <div className="flex flex-col">
          {PEOPLE.slice(0, 2).map((name, i) => (
            <div key={name} className="flex items-center gap-2 h-7">
              <SymbolAvatar spec={spec} n={ten[i + 2]} colour={colourOf(i + 2)} size={20} />
              <span className="text-footnote text-[var(--text-primary)]">{name}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// A variation: ten at 40px, then the first at 24 and 16 for scale.
function VariantRow({ spec, offset }) {
  const ten = Array.from({ length: 10 }, (_, i) => i + offset)
  const colourOf = colourFor(offset)
  return (
    <div className="flex items-end gap-[var(--gap-sm)]">
      {ten.map((n, i) => <SymbolAvatar key={n} spec={spec} n={n} colour={colourOf(i)} />)}
      <span className="w-[var(--gap-md)]" />
      <SymbolAvatar spec={spec} n={ten[0]} colour={colourOf(0)} size={24} />
      <SymbolAvatar spec={spec} n={ten[0]} colour={colourOf(0)} size={16} />
    </div>
  )
}

const ALL = [...IDEAS, ...NEW_IDEAS, ...NEW_IDEAS_2, ...NEW_IDEAS_3, ...NEW_IDEAS_4, ...NEW_IDEAS_5]
const numberOf = (idea) => ALL.indexOf(idea) + 1

function IdeaSection({ idea, offset }) {
  return (
    <section data-idea={idea.key} className="flex flex-col gap-[var(--gap-md)]">
      <div>
        <h2 className="font-heading text-heading text-[var(--text-primary)]">{numberOf(idea)}. {idea.title}</h2>
        <p className="mt-1 text-footnote text-[var(--text-secondary)] max-w-prose">{idea.note}</p>
      </div>
      <IdeaRow spec={idea} offset={offset} />
    </section>
  )
}

function VariationSection({ idea, offset }) {
  const num = numberOf(idea)
  return (
    <section data-idea={`${idea.key}-var`} className="flex flex-col gap-[var(--gap-md)]">
      <h2 className="font-heading text-heading text-[var(--text-primary)]">{num}. {idea.title}</h2>
      {[{ name: 'As in round 2', ...idea }, ...VARIATIONS[idea.key]].map((v, i) => (
        <div key={v.name} className="flex flex-col gap-1.5">
          <span className="font-mono text-caption text-[var(--text-secondary)]">{num}{'abcd'[i]} · {v.name}</span>
          <VariantRow spec={v} offset={offset} />
        </div>
      ))}
    </section>
  )
}

// ?view=print — every idea, one row each (light | dark), for the PDF.
// Rows never split across pages; each round starts a new page.
const PRINT_GROUPS = [
  { title: 'Round 2 · ideas 1–8', note: 'The first eight directions, redrawn in hand-made ink (felt marker, dry marker, pencil, torn paper).', items: IDEAS, kind: 'idea' },
  { title: 'Round 3 · variations of ideas 1–8', note: 'a = as in round 2; b, c, d = the same drawing with a new background, framing or print treatment.', items: IDEAS, kind: 'var' },
  { title: 'Round 3 · ideas 9–16', note: 'Eight new directions, each made a different way.', items: NEW_IDEAS, kind: 'idea' },
  { title: 'Round 4 · ideas 17–26', note: 'Ten more.', items: NEW_IDEAS_2, kind: 'idea' },
  { title: 'Round 5 · ideas 27–36', note: 'Ten more.', items: NEW_IDEAS_3, kind: 'idea' },
  { title: 'Round 6 · ideas 37–46', note: 'Ten more.', items: NEW_IDEAS_4, kind: 'idea' },
  { title: 'Round 7 · ideas 47–56', note: 'Ten more.', items: NEW_IDEAS_5, kind: 'idea' },
]
// ?view=shortlist — what the owner kept (16 Dec). ?view=shortlist&full=1 adds sizes, card and people.
const KEPT_VARIANTS = { marks: 'd', scribble: 'cd', pebble: 'a', cut: 'a', dabs: 'bcd', critter: 'bc', sprig: 'a' }
const KEPT_IDEAS = [9, 11, 12, 15, 16, 19, 20, 23, 24, 25, 28, 29, 30, 32, 34, 36, 38, 43, 48, 49, 52, 54]
// Owner picked the two-colour version (b) for these; 23 and 49 stay as they were.
const PICKED_TWO_TONE = ["5c", "8a", "9", "11", "19", "32"]
function shortlistRows(opts = {}) {
  const rows = []
  IDEAS.forEach((idea) => {
    const all = [{ name: '', ...idea }, ...VARIATIONS[idea.key]]
    ;[...(KEPT_VARIANTS[idea.key] || '')].forEach((l) => {
      const v = all['abcd'.indexOf(l)]
      rows.push({ id: `${numberOf(idea)}${l}`, title: v.name ? `${idea.title} · ${v.name}` : idea.title, spec: v })
    })
  })
  KEPT_IDEAS.forEach((n) => { const idea = ALL[n - 1]; rows.push({ id: `${n}`, title: idea.title, spec: idea }) })
  return rows
    .map((r) => (r.spec.look === "bare" ? { ...r, spec: { ...r.spec, look: "wash", inset: true } } : r))
    .map((r) => (opts.twoTone && PICKED_TWO_TONE.includes(r.id) ? { ...r, spec: { ...r.spec, draw: TWO_TONE.find((t) => t.id === r.id).draw } } : r))
}
// eslint-disable-next-line react-refresh/only-export-components
export const __shortlist = () => shortlistRows({ twoTone: true })
// eslint-disable-next-line react-refresh/only-export-components
export const __colours = COLOURS
function ShortlistView({ offset, full }) {
  const rows = shortlistRows({ twoTone: true })
  return (
    <div className="bg-[var(--surface-page)]">
      <div className="px-[var(--gap-xl)] pt-[40px] pb-[var(--gap-lg)] border-b border-[var(--border-default)]">
        <h1 className="font-heading text-[32px] text-[var(--text-primary)]">Profile pictures: your shortlist</h1>
        <p className="mt-1 text-footnote text-[var(--text-secondary)]">{rows.length} kept: {rows.length - KEPT_IDEAS.length} from ideas 1–8 (by variation) and {KEPT_IDEAS.length} from ideas 9–56. Numbers match the big PDF.</p>
      </div>
      {rows.map((r) => (
        <div key={r.id} className="flex" style={{ breakInside: 'avoid' }}>
          {['light', 'dark'].map((t) => (
            <div key={t} data-theme={t} data-idea className="flex-1 min-w-0 bg-[var(--surface-page)] px-[var(--gap-xl)] py-[var(--gap-md)] flex flex-col gap-1.5">
              <span className="font-mono text-caption text-[var(--text-secondary)]">{r.id} · {r.title}</span>
              {full ? <IdeaRow spec={r.spec} offset={offset} /> : <VariantRow spec={r.spec} offset={offset} />}
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

// ?view=picker — three ways the Settings → Profile picture picker could work.
// Static mockups (nothing saves); each drawn inside real settings rows.
const PICK_SWATCHES = COLOURS.map((c) => ({ value: c.name, color: c.bg, label: c.name }))
function pickSet(seed, count) {
  const rows = shortlistRows({ twoTone: true })
  const r = rng(seed)
  return Array.from({ length: count }, () => ({
    row: rows[Math.floor(r() * rows.length)],
    n: Math.floor(r() * 1000),
    colour: COLOURS[Math.floor(r() * COLOURS.length)],
  }))
}
const Pic = ({ p, size = 40 }) => <SymbolAvatar spec={p.row.spec} n={p.n} colour={p.colour} size={size} />
const MINE = { row: null, n: 6, colour: COLOURS[3] } // filled in below: 8a Sprigs, honey
function MockFrame({ children }) {
  return <div className="w-[560px] rounded-xl border border-[var(--border-default)] bg-[var(--surface-card)] px-6 pt-5 pb-6">{children}</div>
}
function NameRow() {
  return (
    <SettingsRow title="Full name">
      <div className="w-56"><Input variant="filled" defaultValue="Sam Rivera" /></div>
    </SettingsRow>
  )
}
function PickerA({ mine }) {
  return (
    <MockFrame>
      <SettingsSection title="Profile">
        <SettingsRow title="Picture" description="Shown on your cards and to teammates.">
          <div className="flex items-center gap-2">
            <Pic p={mine} />
            <Button variant="secondary" size="sm"><Shuffle size={20} />Shuffle</Button>
            <Tooltip content="Back to the last one"><Button variant="ghost" size="icon-sm" aria-label="Back"><ArrowCounterClockwise size={20} /></Button></Tooltip>
          </div>
        </SettingsRow>
        <SettingsRow title="Colour" description="The circle behind your picture.">
          <ColorSwatches ariaLabel="Picture colour" options={PICK_SWATCHES} value={mine.colour.name} onChange={() => {}} className="justify-end" />
        </SettingsRow>
        <NameRow />
      </SettingsSection>
    </MockFrame>
  )
}
function PickerB({ mine }) {
  return (
    <MockFrame>
      <SettingsSection title="Profile">
        <SettingsRow title="Picture" description="Click to change.">
          <div className="relative">
            <span className="block"><Pic p={mine} /></span>
            <div className={`absolute right-0 top-[52px] z-10 w-[320px] p-4 flex flex-col gap-4 ${PANEL_SURFACE}`}>
              <div className="flex items-center gap-4">
                <Pic p={mine} size={56} />
                <div className="flex flex-col gap-2 items-start">
                  <span className="text-body text-[var(--text-primary)]">{mine.row.title}</span>
                  <Button variant="secondary" size="sm"><Shuffle size={20} />Shuffle</Button>
                </div>
              </div>
              <Checkbox checked onCheckedChange={() => {}} label="Keep this style when shuffling" />
              <div className="flex flex-col gap-2">
                <span className="text-footnote text-[var(--text-secondary)]">Colour</span>
                <ColorSwatches ariaLabel="Picture colour" options={PICK_SWATCHES} value={mine.colour.name} onChange={() => {}} />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="ghost" size="sm">Cancel</Button>
                <Button variant="primary" size="sm">Save</Button>
              </div>
            </div>
          </div>
        </SettingsRow>
        <NameRow />
        <SettingsRow title="Display name"><div className="w-56"><Input variant="filled" defaultValue="Sam" /></div></SettingsRow>
        <div className="h-[150px]" />
      </SettingsSection>
    </MockFrame>
  )
}
function PickerC({ mine }) {
  const roll = pickSet(42, 12)
  roll[5] = mine
  return (
    <MockFrame>
      <SettingsSection title="Profile">
        <SettingsRow title="Picture" description="Click to change.">
          <div className="relative">
            <span className="block"><Pic p={mine} /></span>
            <div className={`absolute right-0 top-[52px] z-10 w-[344px] p-4 flex flex-col gap-4 ${PANEL_SURFACE}`}>
              <span className="text-footnote text-[var(--text-secondary)]">Pick one, or shuffle for twelve more</span>
              <div className="grid grid-cols-6 gap-3">
                {roll.map((p, i) => (
                  <span key={i} className={i === 5 ? 'rounded-full outline-1 outline-offset-2 outline-[var(--ink)]' : 'rounded-full'}><Pic p={p} /></span>
                ))}
              </div>
              <div className="flex justify-between gap-2">
                <Button variant="secondary" size="sm"><Shuffle size={20} />Shuffle all</Button>
                <Button variant="primary" size="sm">Use this one</Button>
              </div>
            </div>
          </div>
        </SettingsRow>
        <NameRow />
        <SettingsRow title="Display name"><div className="w-56"><Input variant="filled" defaultValue="Sam" /></div></SettingsRow>
        <div className="h-[110px]" />
      </SettingsSection>
    </MockFrame>
  )
}
const PICKERS = [
  { id: 'A', title: 'A · Shuffle in place', note: 'No panel. Shuffle rolls a new picture from all 33 styles; the arrow steps back to the last one. Colour is its own row. Fastest, least control.', C: PickerA },
  { id: 'B', title: 'B · A picker panel', note: 'Click your picture: a panel with a big preview, Shuffle, an option to keep the style while you shuffle, and the colours. Save or Cancel. Most control, one more click.', C: PickerB },
  { id: 'C', title: 'C · Pick from a roll', note: 'Click your picture: twelve random pictures at once; click the one you like, or shuffle all twelve. Feels like browsing; colour comes with each picture.', C: PickerC },
]
function PickerView() {
  const rows = shortlistRows({ twoTone: true })
  const mine = { ...MINE, row: rows.find((r) => r.id === '8a') }
  return (
    <div className="bg-[var(--surface-page)]">
      <div className="px-[var(--gap-xl)] pt-[40px] pb-[var(--gap-lg)] border-b border-[var(--border-default)]">
        <h1 className="font-heading text-[32px] text-[var(--text-primary)]">Profile picture picker: three ways</h1>
        <p className="mt-1 text-footnote text-[var(--text-secondary)]">Settings → General → Profile. These replace today’s icon picker and its 12-colour row. Pictures come from your 33.</p>
      </div>
      {PICKERS.map(({ id, title, note, C }) => (
        <div key={id} className="border-b border-[var(--border-default)]" style={{ breakInside: 'avoid' }}>
          <div className="px-[var(--gap-xl)] pt-[var(--gap-lg)]">
            <h2 className="font-heading text-heading text-[var(--text-primary)]">{title}</h2>
            <p className="mt-1 text-footnote text-[var(--text-secondary)] max-w-[900px]">{note}</p>
          </div>
          <div className="flex">
            {['light', 'dark'].map((t) => (
              <div key={t} data-theme={t} data-idea className="flex-1 min-w-0 bg-[var(--surface-page)] px-[var(--gap-xl)] py-[var(--gap-lg)]">
                <C mine={mine} />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

// ?view=picker2 — six more picker directions (D–I). Static mockups.
const Panel = ({ w = 344, children }) => <div className={`p-4 flex flex-col gap-4 ${PANEL_SURFACE}`} style={{ width: w }}>{children}</div>
const Hint = ({ children }) => <span className="text-footnote text-[var(--text-secondary)]">{children}</span>
const Ring = ({ on, children }) => <span className={`inline-flex rounded-full ${on ? 'outline-1 outline-offset-2 outline-[var(--ink)]' : ''}`}>{children}</span>
// The picture row, then the panel it opens drawn just below it.
function OpenRow({ mine, panel, note = 'Click to change.' }) {
  return (
    <MockFrame>
      <SettingsSection title="Profile">
        <SettingsRow title="Picture" description={note}><Pic p={mine} /></SettingsRow>
        <div className="flex justify-end pb-2">{panel}</div>
      </SettingsSection>
    </MockFrame>
  )
}
const same = (mine, patch) => ({ ...mine, ...patch })
const styleOf = (rows, id) => rows.find((r) => r.id === id)

function PickerD({ mine, rows }) {
  const reel = (items, label, locked) => (
    <div className="flex flex-col items-center gap-2">
      <Hint>{label}</Hint>
      <div className="flex flex-col items-center gap-2 rounded-xl bg-[var(--fill-secondary)] px-2 py-2">
        <span className="opacity-30"><Pic p={items[0]} size={32} /></span>
        <Pic p={items[1]} size={56} />
        <span className="opacity-30"><Pic p={items[2]} size={32} /></span>
      </div>
      <Button variant={locked ? 'secondary' : 'ghost'} size="icon-sm" aria-label={locked ? 'Unlock' : 'Lock'}>{locked ? <LockSimple size={20} /> : <LockSimpleOpen size={20} />}</Button>
    </div>
  )
  const C = COLOURS
  return (
    <OpenRow mine={mine} panel={
      <Panel w={344}>
        <div className="flex justify-between px-2">
          {reel([same(mine, { row: styleOf(rows, '9') }), mine, same(mine, { row: styleOf(rows, '52') })], 'Style', true)}
          {reel([same(mine, { n: 11 }), mine, same(mine, { n: 2 })], 'Drawing', false)}
          {reel([same(mine, { colour: C[2] }), mine, same(mine, { colour: C[4] })], 'Colour', false)}
        </div>
        <div className="flex justify-between gap-2">
          <Hint>Style is locked</Hint>
          <div className="flex gap-2"><Button variant="secondary" size="sm"><Shuffle size={20} />Spin</Button><Button variant="primary" size="sm">Save</Button></div>
        </div>
      </Panel>
    } />
  )
}
function PickerE({ mine, rows }) {
  const C = COLOURS
  const grid = [
    same(mine, { n: 21 }), same(mine, { n: 4 }), same(mine, { n: 13 }),
    same(mine, { colour: C[0] }), mine, same(mine, { colour: C[5] }),
    same(mine, { row: styleOf(rows, '7c') }), same(mine, { row: styleOf(rows, '3a') }), same(mine, { row: styleOf(rows, '12') }),
  ]
  return (
    <OpenRow mine={mine} panel={
      <Panel w={300}>
        <Hint>Click a neighbour to move it to the middle</Hint>
        <div className="grid grid-cols-3 gap-4 justify-items-center">
          {grid.map((p, i) => <Ring key={i} on={i === 4}><Pic p={p} size={56} /></Ring>)}
        </div>
        <div className="flex flex-col gap-0.5">
          <Hint>Top row: other drawings · Sides: other colours</Hint>
          <Hint>Bottom row: other styles</Hint>
        </div>
        <div className="flex justify-between"><Button variant="ghost" size="sm"><Shuffle size={20} />Somewhere new</Button><Button variant="primary" size="sm">Use this one</Button></div>
      </Panel>
    } />
  )
}
function PickerF({ mine }) {
  const past = pickSet(7, 7)
  return (
    <MockFrame>
      <SettingsSection title="Profile">
        <SettingsRow title="Picture" description="Shuffle as much as you like. Earlier rolls stay below.">
          <div className="flex items-center gap-2">
            <Pic p={mine} />
            <Button variant="secondary" size="sm"><Shuffle size={20} />Shuffle</Button>
          </div>
        </SettingsRow>
        <div className="flex items-center justify-end gap-2 pb-3">
          <Hint>Earlier</Hint>
          {past.map((p, i) => <span key={i} style={{ opacity: 1 - i * 0.1 }}><Pic p={p} size={24} /></span>)}
        </div>
        <SettingsRow title="Colour" description="The circle behind your picture.">
          <ColorSwatches ariaLabel="Picture colour" options={PICK_SWATCHES} value={mine.colour.name} onChange={() => {}} className="justify-end" />
        </SettingsRow>
      </SettingsSection>
    </MockFrame>
  )
}
function PickerG({ mine }) {
  const kept = pickSet(19, 3)
  return (
    <OpenRow mine={mine} panel={
      <Panel w={300}>
        <div className="relative h-[176px] flex justify-center">
          <div className="absolute top-3 w-[168px] h-[160px] rounded-xl bg-[var(--surface-hover)] rotate-6" />
          <div className="absolute top-1 w-[168px] h-[164px] rounded-xl bg-[var(--surface-hover)] -rotate-3" />
          <div className="absolute top-0 w-[168px] h-[168px] rounded-xl border border-[var(--border-default)] bg-[var(--surface-card)] flex flex-col items-center justify-center gap-2">
            <Pic p={mine} size={56} />
            <span className="text-body text-[var(--text-primary)]">{mine.row.title}</span>
          </div>
        </div>
        <div className="flex justify-center gap-6">
          <Button variant="secondary" size="icon-md" aria-label="Skip"><X size={20} /></Button>
          <Button variant="secondary" size="icon-md" aria-label="Keep"><Heart size={20} /></Button>
        </div>
        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
          <div className="flex items-center gap-2"><Hint>Kept</Hint>{kept.map((p, i) => <Ring key={i} on={i === 1}><Pic p={p} size={24} /></Ring>)}</div>
          <Button variant="primary" size="sm">Use</Button>
        </div>
      </Panel>
    } />
  )
}
function PickerH({ mine }) {
  const wall = pickSet(77, 30)
  wall[9] = mine
  const chips = ['All', 'Pebbles', 'Sprigs', 'Critters', 'Dabs', 'Planets', 'Cairn']
  return (
    <MockFrame>
      <div className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between"><h3 className="text-prose leading-5 font-semibold text-[var(--text-primary)]">Choose a picture</h3><Hint>Hundreds more as you scroll</Hint></div>
        <div className="flex gap-1.5 flex-wrap">
          {chips.map((c, i) => <span key={c} className={`h-7 px-3 inline-flex items-center rounded-full text-footnote ${i === 0 ? 'bg-[var(--color-mauve-cream)] text-[var(--text-primary)]' : 'bg-[var(--fill-secondary)] text-[var(--text-secondary)]'}`}>{c}</span>)}
        </div>
        <ColorSwatches ariaLabel="Colour filter" options={PICK_SWATCHES} value="" onChange={() => {}} />
        <div className="grid grid-cols-10 gap-2">
          {wall.map((p, i) => <Ring key={i} on={i === 9}><Pic p={p} /></Ring>)}
        </div>
        <div className="flex justify-end gap-2"><Button variant="ghost" size="sm">Cancel</Button><Button variant="primary" size="sm">Use this one</Button></div>
      </div>
    </MockFrame>
  )
}
function PickerI({ mine, rows }) {
  const strip = ['3a', '5d', '7c', '8a', '9', '12', '19'].map((id) => same(mine, { row: styleOf(rows, id), n: 3 }))
  return (
    <OpenRow mine={mine} panel={
      <Panel w={344}>
        <div className="flex items-center gap-3"><Pic p={mine} size={56} /><div className="flex flex-col"><span className="text-body text-[var(--text-primary)]">{mine.row.title}</span><Hint>Drawing 6 of 1,000</Hint></div></div>
        <div className="flex flex-col gap-2">
          <Hint>Style · 33</Hint>
          <div className="flex gap-2 overflow-hidden">{strip.map((p, i) => <Ring key={i} on={i === 3}><Pic p={p} size={32} /></Ring>)}</div>
        </div>
        <div className="flex flex-col gap-2">
          <Hint>Drawing</Hint>
          <div className="relative h-4 flex items-center">
            <div className="h-1 w-full rounded-full bg-[var(--fill-secondary)]" />
            <div className="absolute left-0 h-1 w-[30%] rounded-full bg-[var(--text-primary)]" />
            <div className="absolute left-[30%] -translate-x-1/2 size-4 rounded-full bg-[var(--surface-card)] border border-[var(--border-default)] shadow-sm" />
          </div>
        </div>
        <div className="flex flex-col gap-2"><Hint>Colour</Hint><ColorSwatches ariaLabel="Picture colour" options={PICK_SWATCHES} value={mine.colour.name} onChange={() => {}} /></div>
        <div className="flex justify-end gap-2"><Button variant="ghost" size="sm">Cancel</Button><Button variant="primary" size="sm">Save</Button></div>
      </Panel>
    } />
  )
}
const PICKERS_2 = [
  { id: 'D', title: 'D · Slot machine', note: 'Three reels: style, drawing, colour. Lock the reels you like (here, Style) and Spin moves only the others. Playful, and the locks give control without menus.', C: PickerD },
  { id: 'E', title: 'E · Neighbours', note: 'Your picture sits in the middle; around it, close relatives — other drawings above, other colours either side, other styles below. Click one and it moves to the middle with new neighbours. You wander toward one you love.', C: PickerE },
  { id: 'F', title: 'F · Roll history', note: 'Like A, but nothing is lost: every roll drops into a strip under it, newest first. Click an earlier one to go back. No panel at all.', C: PickerF },
  { id: 'G', title: 'G · Swipe deck', note: 'One picture at a time on a card: skip or keep. Kept ones collect in a tray; choose from the tray. Natural on a phone (swipe left, right).', C: PickerG },
  { id: 'H', title: 'H · The wall', note: 'A big dialog of pictures to browse, filtered by style and colour. No luck involved; good for people who want to look at everything.', C: PickerH },
  { id: 'I', title: 'I · Scrubbers', note: 'Steer instead of roll: scroll the styles, slide through that style’s drawings, tap a colour. Exact, but the least playful.', C: PickerI },
]
function PickerView2() {
  const rows = shortlistRows({ twoTone: true })
  const mine = { ...MINE, row: rows.find((r) => r.id === '8a') }
  return (
    <div className="bg-[var(--surface-page)]">
      <div className="px-[var(--gap-xl)] pt-[40px] pb-[var(--gap-lg)] border-b border-[var(--border-default)]">
        <h1 className="font-heading text-[32px] text-[var(--text-primary)]">Profile picture picker: six more ways</h1>
        <p className="mt-1 text-footnote text-[var(--text-secondary)]">Each shown open, inside Settings → Profile. Pictures come from your 33.</p>
      </div>
      {PICKERS_2.map(({ id, title, note, C }) => (
        <div key={id} className="border-b border-[var(--border-default)]" style={{ breakInside: 'avoid' }}>
          <div className="px-[var(--gap-xl)] pt-[var(--gap-lg)]">
            <h2 className="font-heading text-heading text-[var(--text-primary)]">{title}</h2>
            <p className="mt-1 text-footnote text-[var(--text-secondary)] max-w-[900px]">{note}</p>
          </div>
          <div className="flex">
            {['light', 'dark'].map((t) => (
              <div key={t} data-theme={t} data-idea className="flex-1 min-w-0 bg-[var(--surface-page)] px-[var(--gap-xl)] py-[var(--gap-lg)]">
                <C mine={mine} rows={rows} />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

// ?view=palettes — palette ideas for the picture circles. Proposals only: hex
// here is throwaway; the picked palette becomes tokens in index.css + DESIGN.md.
// dark: 'deep' = today's dark tokens; 'soft' = the picture keeps its light-mode
// colours in dark; 'dim' = soft, a little darker so it does not glare.
const pc = (name, bg, tone, neutral) => ({ name, bg, tone, strong: tone, strongFg: '#1B1B18', neutral })
// Today's light values as literals: the dark theme overrides the wash tokens
// globally, so a light-scoped picture inside dark would still get the deep ones.
const TODAY_LIGHT = [pc("Lime", "#EEF2D6", "#C2D64A"), pc("Mauve", "#E8DDE2", "#A8969E"), pc("Copper", "#F2D9C7", "#C27A4A"), pc("Honey", "#F5EDCF", "#D4A843"), pc("Mint", "#D6E8E0", "#A8BA32"), pc("Blue", "#DCEBF9", "#1A5DBA"), pc("Sand", "#EBEAE8", "#8E8E89", true)]
const PALETTES = [
  { id: 1, title: 'Today', note: 'As now: soft in light, deep in dark. For reference.', dark: 'deep', colours: COLOURS },
  { id: 2, title: 'Today’s colours, with a dark palette', note: 'Light as now. Dark: the same seven hues made mid-tone for the dark page: dusty, not deep, not pale.', dark: 'own', colours: TODAY_LIGHT, darkColours: [
    pc('Lime', '#A9B567', '#E3EBB3'), pc('Mauve', '#A6939D', '#E2D6DC'), pc('Copper', '#C08E6E', '#F0D3BF'), pc('Honey', '#C4A85E', '#F1E3B5'),
    pc('Mint', '#8DAA9C', '#D3E6DC'), pc('Blue', '#8FA6C0', '#D7E4F2'), pc('Sand', '#A3A19B', '#DEDCD6', true)] },
  { id: 4, title: 'Kolumn earth, with a dark palette', note: 'Blue and mint out (blue means focus and links in Kolumn); sage, clay, oat in. Dark: the same earth colours, mid-tone.', dark: 'own', colours: [
    pc('Lime', '#EEF2D6', '#C2D64A'), pc('Sage', '#DCE6D5', '#7F9A6E'), pc('Honey', '#F5EDCF', '#D4A843'), pc('Copper', '#F2D9C7', '#C27A4A'),
    pc('Clay', '#F0D9D3', '#C07A6C'), pc('Mauve', '#E8DDE2', '#A8969E'), pc('Oat', '#EDE7DA', '#A89C84', true)], darkColours: [
    pc('Lime', '#A9B567', '#E3EBB3'), pc('Sage', '#8FA284', '#D5E0CD'), pc('Honey', '#C4A85E', '#F1E3B5'), pc('Copper', '#C08E6E', '#F0D3BF'),
    pc('Clay', '#B8857A', '#EDD2CB'), pc('Mauve', '#A6939D', '#E2D6DC'), pc('Oat', '#ABA190', '#E6DFD1', true)] },
  { id: 5, title: 'Paper tints, with a dark palette', note: 'Very quiet, close to cream. Dark: greyed mid-tones, the calmest of the dark sets.', dark: 'own', colours: [
    pc('Fern', '#EEF0E2', '#A9B27A'), pc('Wheat', '#F3ECDC', '#C2A774'), pc('Peach', '#F3E5DC', '#C2937A'), pc('Heather', '#ECE6EA', '#A08F9C'),
    pc('Moss', '#E4EAE2', '#8A9A84'), pc('Flax', '#F0EEE4', '#ABA68E'), pc('Ash', '#ECEBE8', '#8E8E89', true)], darkColours: [
    pc('Fern', '#A3A78A', '#E0E3CF'), pc('Wheat', '#B3A68A', '#EAE1CC'), pc('Peach', '#B59D8E', '#EBDACF'), pc('Heather', '#A39AA0', '#E0D9DD'),
    pc('Moss', '#929D8F', '#D9E0D6'), pc('Flax', '#ABA897', '#E6E4D8'), pc('Ash', '#A09F9B', '#DDDCD8', true)] },
  { id: 6, title: 'Kolumn brights, with a dark palette', note: 'More colour, easiest to tell apart. Dark: rich mid-tones; the most colourful dark set.', dark: 'own', colours: [
    pc('Lime', '#E4EEA9', '#9FB52A'), pc('Marigold', '#F6E1A1', '#D19A1F'), pc('Apricot', '#F7CFAD', '#DA7838'), pc('Rose', '#F4CDC8', '#CC5F55'),
    pc('Plum', '#E2D0E2', '#92608F'), pc('Sage', '#D3E3CB', '#5E8B54'), pc('Stone', '#E3E1DB', '#7E7D77', true)], darkColours: [
    pc('Lime', '#B4C24C', '#E6EEAE'), pc('Marigold', '#D2A93C', '#F5E2A6'), pc('Apricot', '#D68E5C', '#F7D3B5'), pc('Rose', '#CC7F77', '#F3CEC9'),
    pc('Plum', '#A9809F', '#E6D2E3'), pc('Sage', '#7FA174', '#D2E3CA'), pc('Stone', '#9D9B95', '#E0DED9', true)] },
  { id: 7, title: 'Riso inks, with a dark palette', note: 'Print-shop inks, softened. Dark: the inks at full strength, like riso on black paper.', dark: 'own', colours: [
    pc('Yellow', '#F8EDB0', '#E5B620'), pc('Pink', '#F8D5DC', '#E0607E'), pc('Teal', '#CFE6E3', '#3B8C87'), pc('Orange', '#F8D8C0', '#E27735'),
    pc('Lilac', '#E4DCF0', '#8A73B8'), pc('Green', '#DDECCB', '#62A040'), pc('Grey', '#E7E5E1', '#8E8E89', true)], darkColours: [
    pc('Yellow', '#D9BE52', '#F8EDB0'), pc('Pink', '#D9849A', '#F8D5DC'), pc('Teal', '#6FA6A1', '#CFE6E3'), pc('Orange', '#DB8E5C', '#F8D8C0'),
    pc('Lilac', '#9F8DC4', '#E4DCF0'), pc('Green', '#84B067', '#DDECCB'), pc('Grey', '#A3A19D', '#E7E5E1', true)] },
]
const PAL_SAMPLES = ['8a', '3a', '7c', '19', '25', '34', '52']
function PalPic({ p, colour, size, theme, dark }) {
  const keepLight = theme === 'dark' && dark !== 'deep'
  return (
    <span data-theme={keepLight ? 'light' : undefined} className="inline-flex" style={keepLight && dark === 'dim' ? { filter: 'brightness(0.84)' } : undefined}>
      <SymbolAvatar spec={p.spec} n={5} colour={colour} size={size} />
    </span>
  )
}
function PaletteView() {
  const rows = shortlistRows({ twoTone: true })
  const samples = PAL_SAMPLES.map((id) => rows.find((r) => r.id === id))
  return (
    <div className="bg-[var(--surface-page)]">
      <div className="px-[var(--gap-xl)] pt-[40px] pb-[var(--gap-lg)] border-b border-[var(--border-default)]">
        <h1 className="font-heading text-[32px] text-[var(--text-primary)]">Profile pictures: palette ideas</h1>
        <p className="mt-1 text-footnote text-[var(--text-secondary)]">Seven colours each, one picture per colour, at 40px and 20px. Each idea now has its own dark palette (right), made for the dark page. Idea 3 is gone: 2 replaces it.</p>
      </div>
      {PALETTES.map((pal) => (
        <div key={pal.id} className="border-b border-[var(--border-default)]" style={{ breakInside: 'avoid' }}>
          <div className="px-[var(--gap-xl)] pt-[var(--gap-lg)]">
            <h2 className="font-heading text-heading text-[var(--text-primary)]">{pal.id} · {pal.title}</h2>
            <p className="mt-1 text-footnote text-[var(--text-secondary)]">{pal.note}</p>
          </div>
          <div className="flex">
            {['light', 'dark'].map((t) => (
              <div key={t} data-theme={t} data-idea className="flex-1 min-w-0 bg-[var(--surface-page)] px-[var(--gap-xl)] py-[var(--gap-lg)] flex flex-col gap-3">
                <div className="flex gap-3">
                  {(t === "dark" && pal.darkColours ? pal.darkColours : pal.colours).map((c, ci) => (
                    <div key={c.name} className="w-[56px] flex flex-col items-center gap-1">
                      <PalPic p={samples[ci]} colour={c} size={40} theme={t} dark={pal.dark} />
                      <span className="font-mono text-caption text-[var(--text-secondary)]">{c.name}</span>
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  {(t === "dark" && pal.darkColours ? pal.darkColours : pal.colours).map((c, i) => <PalPic key={c.name} p={samples[(i + 3) % 7]} colour={c} size={20} theme={t} dark={pal.dark} />)}
                  <span className="ml-2 text-footnote text-[var(--text-secondary)]">at 20px, as in a list</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

// ?view=initials — teammates' initials, drawn as marker strokes (no font),
// in designs borrowed from the sheet. Each glyph: [width, path] on a 12-high box.
const GLYPHS = {
  A: [8, 'M0 12L4 0L8 12M1.5 7.5L6.5 7.5'],
  B: [8, 'M0 0L0 12M0 0L4.5 0Q7.5 0 7.5 3Q7.5 6 4.5 6L0 6M4.5 6Q8 6 8 9Q8 12 4.5 12L0 12'],
  C: [8, 'M6.6 1.4A4 6 0 1 0 6.6 10.6'],
  D: [8, 'M0 0L0 12L3.5 12Q8 12 8 6Q8 0 3.5 0Z'],
  E: [7.5, 'M7.5 0L0 0L0 12L7.5 12M0 6L6 6'],
  F: [7.5, 'M7.5 0L0 0L0 12M0 6L6 6'],
  G: [8, 'M6.6 1.4A4 6 0 1 0 7.94 7L4.5 7'],
  H: [8, 'M0 0L0 12M8 0L8 12M0 6L8 6'],
  I: [5, 'M2.5 0L2.5 12M0 0L5 0M0 12L5 12'],
  J: [7, 'M7 0L7 8.5Q7 12 3.8 12Q1 12 0.3 9.5'],
  K: [8, 'M0 0L0 12M8 0L0 7.5M2.8 5L8 12'],
  L: [7.5, 'M0 0L0 12L7.5 12'],
  M: [9, 'M0 12L0 0L4.5 8L9 0L9 12'],
  N: [8, 'M0 12L0 0L8 12L8 0'],
  O: [8, 'M4 0A4 6 0 1 0 4 12A4 6 0 1 0 4 0'],
  P: [8, 'M0 12L0 0L4.5 0Q8 0 8 3.25Q8 6.5 4.5 6.5L0 6.5'],
  Q: [8.5, 'M4 0A4 6 0 1 0 4 12A4 6 0 1 0 4 0M5 8.5L8.5 12.5'],
  R: [8, 'M0 12L0 0L4.5 0Q8 0 8 3.25Q8 6.5 4.5 6.5L0 6.5M4 6.5L8 12'],
  S: [8, 'M7.5 1.8Q6.5 0 4 0Q0.5 0 0.5 3.1Q0.5 5.6 4 6Q8 6.4 8 9Q8 12 4 12Q1.2 12 0 10'],
  T: [8, 'M0 0L8 0M4 0L4 12'],
  U: [8, 'M0 0L0 8Q0 12 4 12Q8 12 8 8L8 0'],
  V: [8, 'M0 0L4 12L8 0'],
  W: [10, 'M0 0L2.5 12L5 3.5L7.5 12L10 0'],
  X: [8, 'M0 0L8 12M8 0L0 12'],
  Y: [8, 'M0 0L4 6L8 0M4 6L4 12'],
  Z: [8, 'M0 0L8 0L0 12L8 12'],
}
const GAP = 2.4
// The letters as stroked paths, centred in the 24 box. fit scales them down.
function Letters({ text, h = 11, maxW = 15, sw = 1.9, fit = 1, dash, color, dx = 0, dy = 0 }) {
  const gl = [...text].map((ch) => GLYPHS[ch])
  const total = gl.reduce((a, [w]) => a + w, 0) + GAP * (gl.length - 1)
  const s = Math.min(h / 12, maxW / total) * fit
  let x = 0
  return (
    <g transform={`translate(${(12 - (total * s) / 2 + dx).toFixed(2)} ${(12 - 6 * s + dy).toFixed(2)}) scale(${s.toFixed(3)})`} style={color ? { color } : undefined}>
      {gl.map(([w, d], i) => {
        const el = <path key={i} d={d} transform={`translate(${x} 0)`} {...STROKE} strokeWidth={sw / s} strokeDasharray={dash ? dash.map((v) => v / s).join(' ') : undefined} />
        x += w + GAP
        return el
      })}
    </g>
  )
}
// Where the first letter's pen first touches down, in 24-box coordinates.
function penStart(text, h = 11, maxW = 15) {
  const gl = [...text].map((ch) => GLYPHS[ch])
  const total = gl.reduce((a, [w]) => a + w, 0) + GAP * (gl.length - 1)
  const s = Math.min(h / 12, maxW / total)
  const [px, py] = gl[0][1].match(/M([\d.]+) ([\d.]+)/).slice(1).map(Number)
  return [12 - (total * s) / 2 + px * s, 12 - 6 * s + py * s]
}
const seedOf = (text) => [...text].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7)
const INITIAL_DESIGNS = [
  { id: 1, title: 'Marker letters', note: 'Just the letters, in marker. The closest to today, minus the typeface.', draw: ({ text }) => <g filter="url(#ink-felt)"><Letters text={text} /></g> },
  { id: 2, title: 'Monogram doodle (from 15)', note: 'Marker letters plus one doodle in colour: underline, dot, ring or tick.', draw: ({ text, colour }) => {
    const r = rng(seedOf(text))
    const deco = pick(r, ['underline', 'dot', 'ring', 'tick'])
    return (<>
      {deco === 'dot' && <circle cx="17.4" cy="7.4" r="2.6" fill={toneFill(colour)} />}
      {deco === 'ring' && <Tint color={colour.tone}><g filter="url(#ink-felt)"><ellipse cx="12" cy="12" rx="9" ry="8.2" {...STROKE} strokeWidth="1.5" transform="rotate(-12 12 12)" /></g></Tint>}
      <g filter="url(#ink-felt)"><Letters text={text} fit={deco === 'ring' ? 0.82 : 0.9} dy={deco === 'underline' ? -1 : 0} /></g>
      {deco === 'underline' && <Tint color={colour.tone}><g filter="url(#ink-felt)"><path d="M6.5 19.4q5.5-1.8 11 .2" {...STROKE} strokeWidth="1.8" /></g></Tint>}
      {deco === 'tick' && <Tint color={colour.tone}><g filter="url(#ink-felt)"><path d="M16.6 4.6l1 1.4 2.4-2.6" {...STROKE} strokeWidth="1.6" /></g></Tint>}
    </>)
  } },
  { id: 3, title: 'Riso print (from 1d)', note: 'The letters printed twice: a colour copy, slightly off, under the ink.', draw: ({ text, colour }) => (
    <g filter="url(#ink-felt)"><Letters text={text} color={colour.tone} dx={0.9} dy={0.8} sw={2.4} /><Letters text={text} /></g>
  ) },
  { id: 4, title: 'On a pebble (from 3a / 7b)', note: 'A coloured pebble behind the letters.', draw: ({ text, colour }) => (<>
    <path d={blobPath(rng(seedOf(text)), 8.2, 1.4)} fill={toneFill(colour)} opacity={toneOpacity(colour)} />
    <g filter="url(#ink-felt)"><Letters text={text} fit={0.85} /></g>
  </>) },
  { id: 5, title: 'Linocut (from 19b)', note: 'A block printed in colour, the letters carved out of it.', draw: ({ text, colour }) => (
    <g filter="url(#ink-felt)"><path d={blobPath(rng(seedOf(text)), 9.2, 1.1)} fill={colour.tone} /><Letters text={text} color="var(--av-bg)" fit={0.85} sw={2.1} /></g>
  ) },
  { id: 6, title: 'Stitched (from 11b)', note: 'The letters sewn in coloured thread, with a knot where the needle went in.', draw: ({ text, colour }) => {
    const [kx, ky] = penStart(text, 11 * 0.9)
    return (<g filter="url(#ink-felt)"><Letters text={text} color={colour.tone} dash={[1, 1.5]} sw={1.6} fit={0.9} /><circle cx={kx} cy={ky} r="1.3" /></g>)
  } },
  { id: 7, title: 'Dotted (from 5b)', note: 'The letters drawn in marker dots; the first dot in colour.', draw: ({ text, colour }) => {
    const [kx, ky] = penStart(text, 11 * 0.9)
    return (<g filter="url(#ink-felt)"><Letters text={text} dash={[0.01, 2.3]} sw={1.9} fit={0.9} /><circle cx={kx} cy={ky} r="1.25" fill={colour.tone} /></g>)
  } },
  { id: 8, title: 'Cut paper (from 4a)', note: 'Marker letters over a torn strip of coloured paper.', draw: ({ text, colour }) => {
    const turn = between(rng(seedOf(text)), -14, 14)
    return (<>
      <g filter="url(#ink-paper)"><rect x="2.5" y="8.6" width="19" height="6.8" fill={colour.tone} opacity="0.8" transform={`rotate(${turn.toFixed(1)} 12 12)`} /></g>
      <g filter="url(#ink-felt)"><Letters text={text} fit={0.9} /></g>
    </>)
  } },
  { id: 9, title: 'Stamp (from 28)', note: 'A coloured ring stamped around the letters.', draw: ({ text, colour }) => (
    <g filter="url(#ink-felt)"><circle cx="12" cy="12" r="9.1" fill="none" stroke={colour.tone} strokeWidth="1.5" /><Letters text={text} fit={0.74} /></g>
  ) },
]
function InitialPic({ design, text, colour, size = 32 }) {
  const Draw = design.draw
  return (
    <span className={`${SIZES[size]} shrink-0 inline-flex rounded-full overflow-hidden`} style={LOOKS.wash(colour)}>
      <svg viewBox="0 0 24 24" fill="currentColor" overflow="visible" className="size-full" aria-hidden="true"><Draw text={text} colour={colour} /></svg>
    </span>
  )
}
const AZ = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']
const PAIRS = [['Sam Rivera', 'SR'], ['Ada Lin', 'AL'], ['Noor Haddad', 'NH'], ['Kofi Mensah', 'KM'], ['Wen Zhou', 'WZ'], ['Jo Black', 'JB'], ['Maya Quinn', 'MQ']]
function InitialsBlock({ design, theme }) {
  const col = (i) => COLOURS[(i * 3) % COLOURS.length]
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-13 gap-2 w-max">
        {AZ.map((L, i) => design ? <InitialPic key={L} design={design} text={L} colour={col(i)} /> : <Avatar key={L} name={`${L} `} size="lg" />)}
      </div>
      <div className="flex items-center gap-2">
        {PAIRS.map(([, t], i) => design ? <InitialPic key={t} design={design} text={t} colour={col(i + 2)} /> : <Avatar key={t} name={PAIRS[i][0]} size="lg" />)}
        <span className="w-3" />
        {PAIRS.map(([, t], i) => design ? <InitialPic key={t} design={design} text={t} colour={col(i + 2)} size={20} /> : <Avatar key={t} name={PAIRS[i][0]} size="sm" />)}
      </div>
      <div className="flex gap-6">
        <div className="flex flex-col">
          {PAIRS.slice(0, 3).map(([name, t], i) => (
            <div key={t} className="flex items-center gap-2 h-7">
              {design ? <InitialPic design={design} text={t} colour={col(i + 2)} size={20} /> : <Avatar name={name} size="sm" />}
              <span className="text-footnote text-[var(--text-primary)]">{name}</span>
            </div>
          ))}
        </div>
        <div className="self-center rounded-lg border border-[var(--border-default)] bg-[var(--surface-card)] px-3 py-2 flex items-center gap-3">
          <span className="text-body text-[var(--text-primary)]">Launch email</span>
          <span className="flex -space-x-1">
            {PAIRS.slice(3, 5).map(([name, t], i) => design ? <InitialPic key={t} design={design} text={t[0]} colour={col(i + 5)} size={16} /> : <Avatar key={t} name={name} size="xs" />)}
          </span>
        </div>
      </div>
      <span className="sr-only">{theme}</span>
    </div>
  )
}
function InitialsView() {
  const rows = [{ id: 0, title: 'Today', note: 'Clash Grotesk initials on a colour picked from the name. For reference.', draw: null }, ...INITIAL_DESIGNS]
  return (
    <div className="bg-[var(--surface-page)]">
      <div className="px-[var(--gap-xl)] pt-[40px] pb-[var(--gap-lg)] border-b border-[var(--border-default)]">
        <h1 className="font-heading text-[32px] text-[var(--text-primary)]">Teammates’ initials: designs from the sheet</h1>
        <p className="mt-1 text-footnote text-[var(--text-secondary)]">Letters drawn as marker strokes, no font. Each: A–Z at 32px; two-letter initials at 32 and 20px; a people list at 20px; a card at 16px (one letter, as today).</p>
      </div>
      {rows.map((d) => (
        <div key={d.id} className="border-b border-[var(--border-default)]" style={{ breakInside: 'avoid' }}>
          <div className="px-[var(--gap-xl)] pt-[var(--gap-lg)]">
            <h2 className="font-heading text-heading text-[var(--text-primary)]">{d.id ? `${d.id} · ` : ''}{d.title}</h2>
            <p className="mt-1 text-footnote text-[var(--text-secondary)]">{d.note}</p>
          </div>
          <div className="flex">
            {['light', 'dark'].map((t) => (
              <div key={t} data-theme={t} data-idea className="flex-1 min-w-0 bg-[var(--surface-page)] px-[var(--gap-xl)] py-[var(--gap-lg)]">
                <InitialsBlock design={d.draw ? d : null} theme={t} />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

// ?view=twotone — the shortlist entries drawn in one colour (circle + ink only),
// each next to a version with a second colour added.
const TWO_TONE = [
  { id: '5c', how: 'every other dash in colour', draw: ({ n, colour }) => <Dabs n={n} colour={colour} mode="dashmix" /> },
  { id: '8a', how: 'flower or leaf in colour, stem in ink', draw: (p) => <Sprig {...p} split /> },
  { id: '9', how: 'the line and the big star in colour', draw: (p) => <Constellation {...p} tinted /> },
  { id: '11', how: 'thread in colour, knots in ink', draw: (p) => <Stitches {...p} tinted /> },
  { id: '19', how: 'block printed in colour, carved lines in ink', draw: (p) => <Linocut {...p} tinted /> },
  { id: '23', how: 'every other petal in colour', draw: (p) => <Kaleidoscope {...p} tinted /> },
  { id: '32', how: 'top face always in colour', draw: (p) => <Blocks {...p} tinted /> },
  { id: '49', how: 'the single die always in colour', draw: (p) => <Dice {...p} tinted /> },
]
function TwoToneView({ offset }) {
  const rows = shortlistRows()
  return (
    <div className="bg-[var(--surface-page)]">
      <div className="px-[var(--gap-xl)] pt-[40px] pb-[var(--gap-lg)] border-b border-[var(--border-default)]">
        <h1 className="font-heading text-[32px] text-[var(--text-primary)]">Profile pictures: adding a second colour</h1>
        <p className="mt-1 text-footnote text-[var(--text-secondary)]">The {TWO_TONE.length} shortlist entries drawn in one colour. a = as now, b = with a second colour. Same draws in both, so they compare one to one. Keep a or b.</p>
      </div>
      {TWO_TONE.map((t) => {
        const row = rows.find((r) => r.id === t.id)
        const pair = [
          { tag: 'a', name: 'as now', spec: row.spec },
          { tag: 'b', name: t.how, spec: { ...row.spec, draw: t.draw } },
        ]
        return (
          <div key={t.id} className="flex border-b border-[var(--border-default)]" style={{ breakInside: 'avoid' }}>
            {['light', 'dark'].map((theme) => (
              <div key={theme} data-theme={theme} data-idea className="flex-1 min-w-0 bg-[var(--surface-page)] px-[var(--gap-xl)] py-[var(--gap-lg)] flex flex-col gap-[var(--gap-md)]">
                <h2 className="font-heading text-heading text-[var(--text-primary)]">{t.id} · {row.title}</h2>
                {pair.map((v) => (
                  <div key={v.tag} className="flex flex-col gap-1.5">
                    <span className="font-mono text-caption text-[var(--text-secondary)]">{t.id}·{v.tag} — {v.name}</span>
                    <VariantRow spec={v.spec} offset={offset} />
                  </div>
                ))}
              </div>
            ))}
          </div>
        )
      })}
    </div>
  )
}

// ?view=inks — ten ways to draw the same symbols. Every marker ink inside a
// <WithInk> (felt, dry, pencil, wet) is swapped for the one shown; torn paper
// and blur are left alone because they are part of the idea, not the pen.
const R = { filterUnits: 'userSpaceOnUse', x: -6, y: -6, width: 36, height: 36 }
const grain = (freq, oct, seed, a, b, from = 'w') => (<>
  <feTurbulence type="fractalNoise" baseFrequency={freq} numOctaves={oct} seed={seed} result="g" />
  <feColorMatrix in="g" type="matrix" values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${a} 0 0 0 ${b}`} result="gm" />
  <feComposite in={from} in2="gm" operator="in" />
</>)
const wobble = (freq, oct, seed, scale, inp = 'SourceGraphic') => (<>
  <feTurbulence type="fractalNoise" baseFrequency={freq} numOctaves={oct} seed={seed} result="n" />
  <feDisplacementMap in={inp} in2="n" scale={scale} xChannelSelector="R" yChannelSelector="G" result="w" />
</>)
const INKS = [
  { key: 'clean', name: 'Clean vector', note: 'No texture at all. Crisp, like an icon.' },
  { key: 'felt', name: 'Felt marker', note: 'A soft, wobbly edge. What the shortlist uses now.', f: wobble(0.22, 2, 4, 1.7) },
  { key: 'dry', name: 'Dry marker', note: 'Felt marker running out: the same edge with small gaps.', f: <>{wobble(0.22, 2, 4, 1.7)}{grain(1.6, 2, 9, -4, 3.1)}</> },
  { key: 'pencil', name: 'Pencil', note: 'A thin, grainy graphite line.', f: <>{wobble(0.5, 2, 2, 0.7)}{grain(2.4, 1, 5, -3, 2.0)}</> },
  { key: 'brush', name: 'Brush pen', note: 'Slow, loose curves, like one brush stroke.', f: wobble(0.12, 3, 11, 2.6) },
  { key: 'ballpoint', name: 'Ballpoint', note: 'A steady hand: barely any wobble, a faint skip.', f: <>{wobble(0.7, 2, 3, 1)}{grain(3, 1, 8, -2.6, 2.5)}</> },
  { key: 'crayon', name: 'Crayon', note: 'Waxy and coarse: paper shows through in patches.', f: <>{wobble(0.3, 2, 6, 1.4)}{grain(0.9, 2, 13, -3.2, 2.4)}</> },
  { key: 'chalk', name: 'Chalk', note: 'Dusty and broken, more gaps than dry marker.', f: <>{wobble(0.25, 2, 12, 2)}{grain(2, 3, 21, -5, 3)}</> },
  { key: 'stamp', name: 'Rubber stamp', note: 'Pressed on: solid, with uneven pale patches.', f: <>{wobble(0.4, 2, 15, 1)}{grain(0.35, 2, 17, -3, 2.6)}</> },
  { key: 'bleed', name: 'Ink bleed', note: 'Ink soaking into paper: corners swell and round off.', f: <>
    <feGaussianBlur in="SourceGraphic" stdDeviation="0.28" result="b" />
    <feColorMatrix in="b" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 14 -4.2" result="t" />
    {wobble(0.3, 2, 4, 1.2, 't')}
  </> },
]
function InkSetDefs() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true"><defs>
      {INKS.filter((i) => i.f).map((i) => <filter key={i.key} id={`inkx-${i.key}`} {...R}>{i.f}</filter>)}
    </defs></svg>
  )
}
function WithInk({ ink, children }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    ref.current.querySelectorAll('[filter]').forEach((el) => {
      if (!/#ink-(felt|dry|pencil|wet)\)/.test(el.getAttribute('filter'))) return
      if (ink === 'clean') el.removeAttribute('filter')
      else el.setAttribute('filter', `url(#inkx-${ink})`)
    })
  })
  return <div ref={ref}>{children}</div>
}
const INK_SAMPLES = ['3a', '5d', '7c', '8a', '9', '12', '19', '25', '32', '52']
function InkSheet({ offset }) {
  const rows = shortlistRows()
  const samples = INK_SAMPLES.map((id) => rows.find((r) => r.id === id))
  const colourOf = colourFor(offset)
  return (
    <div className="bg-[var(--surface-page)]">
      <InkSetDefs />
      <div className="px-[var(--gap-xl)] pt-[40px] pb-[var(--gap-lg)] border-b border-[var(--border-default)]">
        <h1 className="font-heading text-[32px] text-[var(--text-primary)]">Profile pictures: ten inks</h1>
        <p className="mt-1 text-footnote text-[var(--text-secondary)]">The same ten shortlist symbols in each ink ({INK_SAMPLES.join(', ')}). Pick one and the whole shortlist gets redrawn in it.</p>
      </div>
      {INKS.map((ink, k) => (
        <div key={ink.key} className="flex" style={{ breakInside: 'avoid' }}>
          {['light', 'dark'].map((t) => (
            <div key={t} data-theme={t} data-idea className="flex-1 min-w-0 bg-[var(--surface-page)] px-[var(--gap-xl)] py-[var(--gap-md)] flex flex-col gap-1.5">
              <span className="font-mono text-caption text-[var(--text-secondary)]">{k + 1} · {ink.name} — {ink.note}</span>
              <WithInk ink={ink.key}>
                <div className="flex items-end gap-[var(--gap-sm)]">
                  {samples.map((s, i) => <SymbolAvatar key={s.id} spec={s.spec} n={offset + i} colour={colourOf(i)} />)}
                  <span className="w-[var(--gap-md)]" />
                  <SymbolAvatar spec={samples[2].spec} n={offset + 2} colour={colourOf(2)} size={24} />
                  <SymbolAvatar spec={samples[2].spec} n={offset + 2} colour={colourOf(2)} size={16} />
                </div>
              </WithInk>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

// ?view=colours — only the background colours, light and dark.
function Hex({ v }) {
  const ref = useRef(null)
  const [hex, setHex] = useState('')
  useEffect(() => {
    const c = getComputedStyle(ref.current).backgroundColor.match(/\d+/g).slice(0, 3)
    setHex('#' + c.map((n) => (+n).toString(16).padStart(2, '0')).join('').toUpperCase())
  }, [v])
  return (<><span ref={ref} className="hidden" style={{ background: v }} />{hex}</>)
}
function ColourSwatches() {
  const col = (theme) => (
    <div key={theme} data-theme={theme} className="flex-1 bg-[var(--surface-page)] px-[56px] py-[48px]">
      <p className="font-mono text-caption text-[var(--text-secondary)] mb-[32px]">{theme}</p>
      <div className="grid grid-cols-7 gap-[24px]">
        {COLOURS.map((c) => (
          <div key={c.name} className="flex flex-col items-center gap-[10px]">
            <div className="size-[64px] rounded-full" style={{ background: c.bg }} />
            <p className="text-body text-[var(--text-primary)]">{c.name}</p>
            <p className="font-mono text-caption text-[var(--text-secondary)]"><Hex v={c.bg} /></p>
          </div>
        ))}
      </div>
    </div>
  )
  return (
    <div>
      <div className="px-[56px] pt-[40px] pb-[24px] bg-[var(--surface-page)]">
        <h1 className="font-heading text-[28px] text-[var(--text-primary)]">Profile pictures: background colours today</h1>
        <p className="mt-1 text-footnote text-[var(--text-secondary)]">The circle behind every symbol. Dark swaps each soft wash for a deep one.</p>
      </div>
      <div data-idea className="flex">{['light', 'dark'].map(col)}</div>
    </div>
  )
}

function PrintView({ offset }) {
  const cell = (theme, child) => (
    <div key={theme} data-theme={theme} className="flex-1 min-w-0 bg-[var(--surface-page)] px-[var(--gap-xl)] py-[var(--gap-lg)]">{child}</div>
  )
  return (
    <div className="bg-[var(--surface-page)]">
      <div className="h-[1100px] flex flex-col justify-center gap-[var(--gap-lg)] px-[120px]" style={{ breakAfter: 'page' }}>
        <p className="font-mono text-caption text-[var(--text-secondary)]">Kolumn · profile pictures · 16 December 2026</p>
        <h1 className="font-heading text-[56px] leading-tight text-[var(--text-primary)]">Every idea, in one place</h1>
        <p className="text-body text-[var(--text-secondary)] max-w-prose">
          56 ideas and 24 variations, each shown in light and dark: ten draws at 40px, the first draw at 16, 20, 24, 32 and 56px,
          one on a card and two in a people list. Everything is generated from a seed, so any one of these can be stored as a number.
        </p>
        <ol className="mt-[var(--gap-md)] flex flex-col gap-1">
          <li className="text-body text-[var(--text-primary)]">Round 1 · the first three directions (screenshot)</li>
          <li className="text-body text-[var(--text-primary)]">Round 2 · the four inks (screenshot)</li>
          {PRINT_GROUPS.map((g) => <li key={g.title} className="text-body text-[var(--text-primary)]">{g.title}</li>)}
        </ol>
      </div>
      {PRINT_GROUPS.map((g) => (
        <div key={g.title}>
          <div className="px-[var(--gap-xl)] pt-[var(--gap-xl)] pb-[var(--gap-md)] border-b border-[var(--border-default)]" style={{ breakBefore: 'page' }}>
            <h1 className="font-heading text-[32px] text-[var(--text-primary)]">{g.title}</h1>
            <p className="mt-1 text-footnote text-[var(--text-secondary)]">{g.note}</p>
          </div>
          {g.items.map((idea) => (
            <div key={idea.key} className="flex" style={{ breakInside: 'avoid' }}>
              {['light', 'dark'].map((t) => cell(t, g.kind === 'var'
                ? <VariationSection idea={idea} offset={offset} />
                : <IdeaSection idea={idea} offset={offset} />))}
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

function ThemeColumn({ theme, offset, view, half }) {
  return (
    <div data-theme={theme} className="flex-1 min-w-0 bg-[var(--surface-page)] p-[var(--gap-xl)] flex flex-col gap-[var(--gap-xl)]">
      <p className="font-mono text-caption text-[var(--text-secondary)]">{theme}</p>
      {(view === 'old' || !view) && half(IDEAS).map((idea) => <IdeaSection key={idea.key} idea={idea} offset={offset} />)}
      {(view === 'new' || !view) && half(NEW_IDEAS).map((idea) => <IdeaSection key={idea.key} idea={idea} offset={offset} />)}
      {(view === "new2" || !view) && half(NEW_IDEAS_2).map((idea) => <IdeaSection key={idea.key} idea={idea} offset={offset} />)}
      {(view === "new3" || !view) && half(NEW_IDEAS_3).map((idea) => <IdeaSection key={idea.key} idea={idea} offset={offset} />)}
      {(view === "new4" || !view) && half(NEW_IDEAS_4).map((idea) => <IdeaSection key={idea.key} idea={idea} offset={offset} />)}
      {(view === "new5" || !view) && half(NEW_IDEAS_5).map((idea) => <IdeaSection key={idea.key} idea={idea} offset={offset} />)}
      {(view === 'var' || !view) && half(IDEAS).map((idea) => <VariationSection key={idea.key} idea={idea} offset={offset} />)}
    </div>
  )
}

export default function AvatarSymbolsSandbox() {
  const [offset, setOffset] = useState(0)
  const params = new URLSearchParams(window.location.search)
  const view = params.get('view')
  const part = params.get('part')
  const half = (list) => (part === '1' ? list.slice(0, list.length / 2) : part === '2' ? list.slice(list.length / 2) : list)
  if (view === "picker2") return <><InkDefs /><PickerView2 /></>
  if (view === "palettes") return <><InkDefs /><PaletteView /></>
  if (view === "initials") return <><InkDefs /><InitialsView /></>
  if (view === "picker") return <><InkDefs /><PickerView /></>
  if (view === "twotone") return <><InkDefs /><TwoToneView offset={offset} /></>
  if (view === "inks") return <><InkDefs /><InkSheet offset={offset} /></>
  if (view === "shortlist") return <><InkDefs /><ShortlistView offset={offset} full={params.has("full")} /></>
  if (view === "colours") return <ColourSwatches />
  if (view === "print") return <><InkDefs /><PrintView offset={offset} /></>
  return (
    <div className="min-h-screen bg-[var(--surface-page)]">
      <InkDefs />
      <div className="flex items-center justify-between px-[var(--gap-xl)] py-[var(--gap-md)] border-b border-[var(--border-default)]">
        <h1 className="font-heading text-heading text-[var(--text-primary)]">Profile pictures: round 7</h1>
        <Button variant="secondary" size="sm" onClick={() => setOffset(Math.floor(Math.random() * 1000))}>
          <Shuffle /> Shuffle
        </Button>
      </div>
      <div className="flex">
        <ThemeColumn theme="light" offset={offset} view={view} half={half} />
        <ThemeColumn theme="dark" offset={offset} view={view} half={half} />
      </div>
    </div>
  )
}
