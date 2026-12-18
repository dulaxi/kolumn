/* eslint-disable react-refresh/only-export-components -- shared drawing helpers and the style registry, not a refreshed module */
import { between, rng, toPath } from './random'

// Inks: SVG filters that make clean vector lines look hand-made.
export function InkDefs() {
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

export const STROKE = { fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round' }

// Scale a drawing up and nudge it, so it runs off the avatar's edge.
export function Crop({ n, s = 1.7, children }) {
  const r = rng(n + 77)
  const dx = between(r, -3, 3)
  const dy = between(r, -3, 3)
  return <g transform={`translate(${(12 + dx).toFixed(2)} ${(12 + dy).toFixed(2)}) scale(${s}) translate(-12 -12)`}>{children}</g>
}
export const Tint = ({ color, children }) => <g style={{ color }}>{children}</g>

export function blobPath(r, R, wob, cx = 12, cy = 12) {
  const a = [r() * wob, r() * wob * 0.6, r() * wob * 0.35]
  const p = [r() * 6.28, r() * 6.28, r() * 6.28]
  return blobAt(cx, cy, R, a, p)
}
export function blobAt(cx, cy, R, a, p) {
  const pts = []
  for (let i = 0; i < 90; i++) {
    const th = (i / 90) * Math.PI * 2
    const rad = R + a[0] * Math.cos(2 * th + p[0]) + a[1] * Math.cos(3 * th + p[1]) + a[2] * Math.cos(5 * th + p[2])
    pts.push([cx + rad * Math.cos(th), cy + rad * Math.sin(th)])
  }
  return toPath(pts, true)
}
