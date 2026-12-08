import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup, act } from '@testing-library/react'
import { createRef, useRef } from 'react'
import KlayJourney from '../components/klay/KlayJourney'
import KlayStatic from '../components/klay/KlayStatic'
import useReducedMotion from '../hooks/useReducedMotion'

vi.mock('../hooks/useReducedMotion', () => ({ default: vi.fn(() => false) }))

afterEach(() => {
  cleanup()
  useReducedMotion.mockReturnValue(false)
})

const SCENES = ['converse', 'tick-sweep', 'handshake']

function Harness({ journey, canvas, scenes = SCENES }) {
  const containerRef = useRef(null)
  const stationRefs = useRef([createRef(), createRef(), createRef()]).current
  return (
    <div ref={containerRef} style={{ position: 'relative' }}>
      {stationRefs.map((ref, i) => (
        <div key={i} ref={ref} data-station={i} />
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

  it('wraps in two jump-start halves: off the right edge, then in from the left', () => {
    vi.useFakeTimers()
    try {
      const { container } = render(<Harness canvas={{ w: 44, h: 36 }} journey={{ station: 0, phase: 'travel', reduced: false }} />)
      const sprite = () => container.querySelector('[data-klay-box]').parentElement
      expect(sprite().style.transition).toContain('steps(4, jump-start)') // first half: out
      act(() => { vi.advanceTimersByTime(600) })
      expect(sprite().style.transition).not.toContain('steps(') // the snap
      act(() => { vi.advanceTimersByTime(50) }) // two animation frames
      expect(sprite().style.transition).toContain('steps(4, jump-start)') // second half: in
    } finally {
      vi.useRealTimers()
    }
  })

  it('glides in jump-start steps, so the last footfall lands before the scene starts (no arrival slide)', () => {
    const { container } = render(<Harness canvas={{ w: 44, h: 36 }} journey={{ station: 1, phase: 'travel', reduced: false }} />)
    const sprite = container.querySelector('[data-klay-box]').parentElement
    expect(sprite.style.transition).toContain('steps(8, jump-start)')
  })

  // honey (#D4A843) is the reply bubble's edge: on converse's last frame,
  // absent from its first (Klay alone).
  const honey = (c) => c.querySelectorAll('[data-klay-scene] rect[fill="#D4A843"]').length
  const play = (ms) => { for (let t = 0; t < ms; t += 50) act(() => { vi.advanceTimersByTime(50) }) }

  it('plays the station scene once and holds its last frame until he leaves (no loop restart)', () => {
    vi.useFakeTimers()
    try {
      const { container } = render(<Harness canvas={{ w: 44, h: 36 }} journey={{ station: 0, phase: 'perform', reduced: false }} />)
      expect(honey(container)).toBe(0) // frame 0: Klay alone
      play(4000) // converse's loop is 3990 ms
      const held = honey(container)
      expect(held).toBeGreaterThan(0)
      play(1000) // a looping scene would be on its early frames (no reply) by now
      expect(honey(container)).toBe(held)
    } finally {
      vi.useRealTimers()
    }
  })

  it('reduced motion stays parked on the paused first frame', () => {
    vi.useFakeTimers()
    // The journey's `reduced` and PixelKlay's own hook read the same
    // preference. With both on, only KlayJourney's `!reduced` guard keeps
    // playOnce off — drop it and PixelKlay jumps to converse's rest (last)
    // frame, bubbles and all, so this test fails.
    useReducedMotion.mockReturnValue(true)
    try {
      const { container } = render(<Harness canvas={{ w: 44, h: 36 }} journey={{ station: 0, phase: 'perform', reduced: true }} />)
      play(5000)
      expect(container.querySelector('[data-klay-scene]').dataset.klayScene).toBe('converse')
      expect(honey(container)).toBe(0)
    } finally {
      vi.useRealTimers()
    }
  })

  it('parks on whole page pixels, exactly where KlayStatic snaps the station props', () => {
    // The 1280px upsell case: station boxes centred to fractional positions
    // (x 296.16, y 433.80) inside a fractionally placed container.
    const STATION = (i) => ({ left: 296.15625 + 299.33 * i, top: 433.796875 })
    const CONTAINER = { left: 190.25, top: 120.5 }
    const spy = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function () {
      const m = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(this.style?.transform ?? '')
      const [dx, dy] = m ? [+m[1], +m[2]] : [0, 0]
      const station = this.dataset?.station ?? this.closest?.('[data-static]')?.dataset.static
      const base = station != null ? STATION(+station) : this.dataset?.station === undefined && this.style?.position === 'relative' ? CONTAINER : { left: 0, top: 0 }
      return { left: base.left + dx, top: base.top + dy, width: 88, height: 72, right: 0, bottom: 0, x: 0, y: 0 }
    })
    try {
      for (const station of [0, 1, 2]) {
        const { container, unmount } = render(<Harness canvas={{ w: 44, h: 36 }} journey={{ station, phase: 'perform', reduced: false }} />)
        const sprite = container.querySelector('[data-klay-box]').parentElement
        const pageX = CONTAINER.left + parseFloat(sprite.style.left)
        const pageY = CONTAINER.top + parseFloat(sprite.style.top)
        expect(pageX).toBe(Math.round(STATION(station).left))
        expect(pageY).toBe(Math.round(STATION(station).top))
        unmount()
        // The station's resting props, drawn at the station box, snap to the same spot.
        const { container: s } = render(<div data-static={station}><KlayStatic layers={[]} w={44} h={36} px={2} /></div>)
        const svg = s.querySelector('svg')
        const r = svg.getBoundingClientRect()
        expect(r.left).toBeCloseTo(pageX, 6)
        expect(r.top).toBeCloseTo(pageY, 6)
      }
    } finally {
      spy.mockRestore()
    }
  })
})
