import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup, act } from '@testing-library/react'
import { createRef, useRef } from 'react'
import KlayJourney from '../components/klay/KlayJourney'

afterEach(cleanup)

const SCENES = ['converse', 'tick-sweep', 'handshake']

function Harness({ journey, canvas, scenes = SCENES }) {
  const containerRef = useRef(null)
  const stationRefs = useRef([createRef(), createRef(), createRef()]).current
  return (
    <div ref={containerRef} style={{ position: 'relative' }}>
      {stationRefs.map((ref, i) => (
        <div key={i} ref={ref} />
      ))}
      <KlayJourney
        journey={journey}
        containerRef={containerRef}
        stationRefs={stationRefs}
        scenes={scenes}
        canvas={canvas}
        label="Klay demonstrating Kolumn Pro features"
      />
    </div>
  )
}

describe('KlayJourney', () => {
  it('renders an accessible Klay sprite while performing', () => {
    render(<Harness journey={{ station: 0, phase: 'perform', reduced: false }} />)
    expect(screen.getByRole('img', { name: 'Klay demonstrating Kolumn Pro features' })).toBeInTheDocument()
  })

  it('renders while traveling (walk phase)', () => {
    render(<Harness journey={{ station: 1, phase: 'travel', reduced: false }} />)
    expect(screen.getByRole('img', { name: 'Klay demonstrating Kolumn Pro features' })).toBeInTheDocument()
  })

  it('renders when reduced motion parks the journey', () => {
    render(<Harness journey={{ station: 0, phase: 'perform', reduced: true }} />)
    expect(screen.getByRole('img', { name: 'Klay demonstrating Kolumn Pro features' })).toBeInTheDocument()
  })

  it('bottom-centres each scene in the station canvas so Klay keeps one floor', () => {
    const canvas = { w: 44, h: 36 }
    const { container, rerender } = render(<Harness canvas={canvas} journey={{ station: 0, phase: 'perform', reduced: false }} />)
    const box = container.querySelector('[data-klay-box]')
    expect(box.style.width).toBe('132px')
    expect(box.style.height).toBe('108px')
    // converse fills the box
    let scene = container.querySelector('[data-klay-scene]')
    expect([scene.style.left, scene.style.top]).toEqual(['0px', '0px'])
    // the 24×28 walk sits bottom-centred: x (44-24)/2, y 36-28 (in Klay px ×3)
    rerender(<Harness canvas={canvas} journey={{ station: 1, phase: 'travel', reduced: false }} />)
    scene = container.querySelector('[data-klay-scene="scurry"]')
    expect([scene.style.left, scene.style.top]).toEqual(['30px', '24px'])
  })

  it('wraps off-left by the whole station box, not just the widest scene', () => {
    vi.useFakeTimers()
    try {
      // scenes narrower (24) than the box (44): the snap must clear 44 × px
      const { container } = render(
        <Harness canvas={{ w: 44, h: 36 }} scenes={['scurry', 'scurry', 'scurry']} journey={{ station: 0, phase: 'travel', reduced: false }} />
      )
      act(() => { vi.advanceTimersByTime(600) })
      const sprite = container.querySelector('[data-klay-box]').parentElement
      expect(sprite.style.left).toBe(`${-(44 * 3) - 8}px`)
    } finally {
      vi.useRealTimers()
    }
  })

  it('glides in jump-start steps, so the last footfall lands before the scene starts (no arrival slide)', () => {
    const { container } = render(<Harness canvas={{ w: 44, h: 36 }} journey={{ station: 1, phase: 'travel', reduced: false }} />)
    const sprite = container.querySelector('[data-klay-box]').parentElement
    expect(sprite.style.transition).toContain('steps(8, jump-start)')
  })
})
