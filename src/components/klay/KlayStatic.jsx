import { useMemo } from 'react'
import { PALETTE, composeFrame } from './engine'

/**
 * KlayStatic — renders prop layers ([{ art, x, y }], the same shape scene
 * frames use) as a still SVG on a `w×h` fine-pixel canvas, so static props
 * line up exactly with where an animated scene on the same canvas draws them.
 * Decorative by definition: a station's resting props while Klay is away.
 */
export default function KlayStatic({ layers = [], w, h, px = 3, className = '' }) {
  const grid = useMemo(() => composeFrame({ w, h }, { klay: null, layers }), [layers, w, h])
  const rects = []
  grid.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const fill = PALETTE[row[x]]
      if (fill) rects.push(<rect key={`${x}-${y}`} x={x * px} y={y * px} width={px} height={px} fill={fill} />)
    }
  })
  return (
    <svg
      aria-hidden="true"
      className={className}
      width={w * px}
      height={h * px}
      style={{ shapeRendering: 'crispEdges', display: 'block' }}
    >
      {rects}
    </svg>
  )
}
