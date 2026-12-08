import { describe, it, expect, afterEach } from 'vitest'
import { render, cleanup } from '@testing-library/react'
import KlayStatic from '../components/klay/KlayStatic'
import { PALETTE } from '../components/klay/engine'

afterEach(cleanup)

describe('KlayStatic', () => {
  it('renders one rect per coloured pixel of its layers, on a w×h canvas', () => {
    const px = 2
    const layers = [
      { art: ['hh..c'], x: 3, y: 3 },
      { art: ['.s'], x: 3, y: 4 },
    ]
    const { container } = render(<KlayStatic layers={layers} w={24} h={30} px={px} />)
    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('width', String(24 * px))
    expect(svg).toHaveAttribute('height', String(30 * px))
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    const rects = [...svg.querySelectorAll('rect')]
    expect(rects).toHaveLength(4) // h,h,c + s — dots skipped
    const s = rects.find((r) => r.getAttribute('fill') === PALETTE.s)
    expect(s).toHaveAttribute('x', String(4 * px))
    expect(s).toHaveAttribute('y', String(4 * px))
  })

  it('clips art that falls outside the canvas', () => {
    const { container } = render(<KlayStatic layers={[{ art: ['hh'], x: 23, y: 0 }]} w={24} h={28} />)
    expect(container.querySelectorAll('rect')).toHaveLength(1)
  })

  it('renders an empty canvas for no layers', () => {
    const { container } = render(<KlayStatic layers={[]} w={24} h={28} px={3} />)
    expect(container.querySelector('svg')).toHaveAttribute('width', '72')
    expect(container.querySelectorAll('rect')).toHaveLength(0)
  })
})
