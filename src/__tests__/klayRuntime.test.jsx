import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, act, cleanup } from '@testing-library/react'
import PixelKlay from '../components/klay/PixelKlay'
import { ANIMATIONS, LIVE_ANIMATIONS } from '../components/klay/scenes'
import { composeFrame, blink, PALETTE } from '../components/klay/engine'
import { BASE, SINK } from '../components/klay/poses'
import useReducedMotion from '../hooks/useReducedMotion'

vi.mock('../hooks/useReducedMotion', () => ({ default: vi.fn(() => false) }))

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
  useReducedMotion.mockReturnValue(false)
})

// The rendered svg as a sorted list of "x,y,fill" cells in fine pixels.
const cellsOf = (container, px) =>
  [...container.querySelectorAll('svg rect')]
    .map((r) => `${+r.getAttribute('x') / px},${+r.getAttribute('y') / px},${r.getAttribute('fill')}`)
    .sort()

// The expected cells for a composed frame grid.
const cellsOfGrid = (grid) => {
  const out = []
  grid.forEach((row, y) => [...row].forEach((ch, x) => PALETTE[ch] && out.push(`${x},${y},${PALETTE[ch]}`)))
  return out.sort()
}

const step = (ms) =>
  act(() => {
    vi.advanceTimersByTime(ms)
  })

describe('registry', () => {
  it('no placeholders remain and only live names plus idle are registered', () => {
    expect(Object.keys(ANIMATIONS).sort()).toEqual([...LIVE_ANIMATIONS, 'idle'].sort())
    for (const [name, anim] of Object.entries(ANIMATIONS)) expect(anim.placeholder, name).toBeUndefined()
  })

  it('every live name is registered', () => {
    expect(LIVE_ANIMATIONS).toHaveLength(24)
    for (const name of LIVE_ANIMATIONS) expect(ANIMATIONS[name], name).toBeDefined()
    expect(ANIMATIONS.idle).toBeDefined()
  })

  it('tier badges carry a playOnce rest config pointing at one of their frames', () => {
    for (const name of ['tier-free', 'tier-pro', 'tier-team']) {
      const { playOnce, frames } = ANIMATIONS[name]
      expect(playOnce.blinkEveryMs).toEqual([4000, 6000])
      expect(playOnce.restFrom).toBeGreaterThanOrEqual(0)
      expect(playOnce.restFrom).toBeLessThan(frames.length)
    }
  })
})

describe('PixelKlay rendering', () => {
  it('unknown names fall back to idle', () => {
    const { container } = render(<PixelKlay animation="nope" px={2} />)
    const expected = cellsOfGrid(composeFrame(ANIMATIONS.idle, ANIMATIONS.idle.frames[0]))
    expect(container.querySelectorAll('rect')).toHaveLength(expected.length)
    expect(cellsOf(container, 2)).toEqual(expected)
  })

  it.each(['constructor', 'toString'])('Object.prototype name %s renders idle without throwing', (name) => {
    const { container } = render(<PixelKlay animation={name} px={2} />)
    const expected = cellsOfGrid(composeFrame(ANIMATIONS.idle, ANIMATIONS.idle.frames[0]))
    expect(cellsOf(container, 2)).toEqual(expected)
  })

  it('every composed frame fills the fixed canvas exactly', () => {
    // Pure and cheap: covers every frame of every animation.
    for (const [name, anim] of Object.entries(ANIMATIONS))
      anim.frames.forEach((f, i) => {
        const grid = composeFrame(anim, f)
        expect(grid, `${name} frame ${i}`).toHaveLength(anim.h)
        for (const row of grid) expect(row, `${name} frame ${i}`).toHaveLength(anim.w)
      })
  })

  it('svg size is the canvas, sampled on the first two frames of every animation', () => {
    vi.useFakeTimers()
    const px = 3
    for (const [name, anim] of Object.entries(ANIMATIONS)) {
      const { container, unmount } = render(<PixelKlay animation={name} px={px} />)
      for (const f of anim.frames.slice(0, 2)) {
        const svg = container.querySelector('svg')
        expect(svg, name).toHaveAttribute('width', String(anim.w * px))
        expect(svg, name).toHaveAttribute('height', String(anim.h * px))
        step(f.ms)
      }
      unmount()
    }
  })

  it('renders one rect per coloured pixel of the composed frame', () => {
    const { container } = render(<PixelKlay animation="tap" px={4} />)
    const anim = ANIMATIONS.tap
    const grid = composeFrame(anim, anim.frames[0])
    const coloured = grid.join('').replace(/\./g, '').length
    expect(container.querySelectorAll('rect')).toHaveLength(coloured)
    expect(cellsOf(container, 4)).toEqual(cellsOfGrid(grid))
    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('role', 'img')
    expect(svg).toHaveAttribute('aria-label', 'Klay')
    expect(svg.style.shapeRendering.toLowerCase()).toBe('crispedges')
  })

  it('stays on frame 0 while paused', () => {
    vi.useFakeTimers()
    const { container } = render(<PixelKlay animation="idle" paused />)
    const before = container.querySelector('svg').innerHTML
    step(5000)
    step(5000)
    expect(container.querySelector('svg').innerHTML).toBe(before)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('does not crash when animation switches to a shorter sequence mid-loop', () => {
    vi.useFakeTimers()
    const { container, rerender } = render(<PixelKlay animation="idle" />)
    // Each advance is its own act() so the passive-effect flush (which
    // schedules the *next* setTimeout) lands before the next advance.
    // Walk idx to the last idle frame, then switch to tap mid-loop.
    const n = ANIMATIONS.idle.frames.length
    expect(n).toBeGreaterThan(1)
    for (let i = 0; i < n - 1; i++) step(ANIMATIONS.idle.frames[i].ms)
    rerender(<PixelKlay animation="tap" />)
    const expected = cellsOfGrid(composeFrame(ANIMATIONS.tap, ANIMATIONS.tap.frames[0]))
    expect(cellsOf(container, 3)).toEqual(expected)
    step(5000)
    expect(container.querySelector('svg')).toBeInTheDocument()
    expect(container.querySelectorAll('rect').length).toBeGreaterThan(0)
  })
})

describe('PixelKlay playOnce', () => {
  const klayHasEyes = (container) =>
    [...container.querySelectorAll('rect')].some((r) => r.getAttribute('fill') === PALETTE.k)

  it('playOnce plays to restFrom, then blinks on the rest pose', () => {
    vi.useFakeTimers()
    // Deterministic draw: rest delay lands at the top of the band, the blink
    // at the top of 120–160ms.
    vi.spyOn(Math, 'random').mockReturnValue(0.999)
    const anim = ANIMATIONS['tier-free']
    const { restFrom, blinkEveryMs } = anim.playOnce
    const rest = cellsOfGrid(composeFrame(anim, anim.frames[restFrom]))
    const { container } = render(<PixelKlay animation="tier-free" playOnce />)
    for (let i = 0; i < restFrom; i++) step(anim.frames[i].ms)
    expect(cellsOf(container, 3)).toEqual(rest)

    step(blinkEveryMs[1])
    expect(klayHasEyes(container)).toBe(false)
    const restKlay = anim.frames[restFrom].klay
    const blinkFrame = { ...anim.frames[restFrom], klay: { ...restKlay, pose: blink(restKlay.pose) } }
    expect(cellsOf(container, 3)).toEqual(cellsOfGrid(composeFrame(anim, blinkFrame)))

    step(119) // still within the shortest blink (120ms)
    expect(klayHasEyes(container)).toBe(false)
    step(41) // past the longest blink (160ms)
    expect(cellsOf(container, 3)).toEqual(rest)
  })

  it('playOnce runs the action frames once before resting (restFrom > 0, default config)', () => {
    vi.useFakeTimers()
    vi.spyOn(Math, 'random').mockReturnValue(0)
    // No playOnce field → rests on the last frame, blinks every 4000–6000ms.
    ANIMATIONS.__test = {
      w: 24,
      h: 30,
      frames: [
        { klay: { pose: SINK, x: 0 }, ms: 300, beat: 'act' },
        { klay: { pose: BASE, x: 0, lift: 2 }, ms: 300, beat: 'act' },
        { klay: { pose: BASE, x: 0 }, ms: 300, beat: 'hold' },
      ],
    }
    try {
      const anim = ANIMATIONS.__test
      const { container } = render(<PixelKlay animation="__test" playOnce />)
      expect(cellsOf(container, 3)).toEqual(cellsOfGrid(composeFrame(anim, anim.frames[0])))
      step(300)
      step(300)
      const rest = cellsOfGrid(composeFrame(anim, anim.frames[2]))
      expect(cellsOf(container, 3)).toEqual(rest)
      step(3999) // never loops back to frame 0, no blink before the band
      expect(cellsOf(container, 3)).toEqual(rest)
      step(1)
      expect(klayHasEyes(container)).toBe(false)
      step(120)
      expect(cellsOf(container, 3)).toEqual(rest)
    } finally {
      delete ANIMATIONS.__test
    }
  })

  it('rest blink leaves eyed layers unchanged (no mauve outside Klay)', () => {
    vi.useFakeTimers()
    vi.spyOn(Math, 'random').mockReturnValue(0)
    // Klay on the left 24 columns; an eyed layer with `k` to his right.
    const layer = { art: ['cccc', 'ckkc', 'SSSS'], x: 26, y: 20, eyes: true }
    ANIMATIONS.__eyes = {
      w: 32,
      h: 28,
      frames: [{ klay: { pose: BASE, x: 0 }, layers: [layer], ms: 300, beat: 'hold' }],
    }
    try {
      const { container } = render(<PixelKlay animation="__eyes" playOnce />)
      const layerCells = () => cellsOf(container, 3).filter((c) => +c.split(',')[0] >= 24)
      const before = layerCells()
      expect(before.some((c) => c.endsWith(PALETTE.k))).toBe(true)
      step(4000) // rest blink fires
      expect(klayHasEyes(container)).toBe(true) // layer's k survives
      const klayCells = cellsOf(container, 3).filter((c) => +c.split(',')[0] < 24)
      expect(klayCells.some((c) => c.endsWith(PALETTE.k))).toBe(false) // Klay blinked
      expect(layerCells()).toEqual(before)
      const mauve = [PALETTE.m, PALETTE.M]
      expect(layerCells().some((c) => mauve.some((m) => c.endsWith(m)))).toBe(false)
    } finally {
      delete ANIMATIONS.__eyes
    }
  })

  it('playOnce + reduced motion renders the rest frame with no timers', () => {
    vi.useFakeTimers()
    useReducedMotion.mockReturnValue(true)
    const anim = ANIMATIONS['tier-free']
    const { container } = render(<PixelKlay animation="tier-free" playOnce />)
    expect(cellsOf(container, 3)).toEqual(cellsOfGrid(composeFrame(anim, anim.frames[anim.playOnce.restFrom])))
    expect(vi.getTimerCount()).toBe(0)
  })

  it('reduced motion without playOnce shows frame 0, even if it switches on mid-blink', () => {
    vi.useFakeTimers()
    const anim = ANIMATIONS.idle
    const blinkAt = anim.frames.findIndex((f) => f.beat === 'blink')
    expect(blinkAt).toBeGreaterThan(0)
    const { container, rerender } = render(<PixelKlay animation="idle" />)
    for (let i = 0; i < blinkAt; i++) step(anim.frames[i].ms)
    expect(cellsOf(container, 3)).toEqual(cellsOfGrid(composeFrame(anim, anim.frames[blinkAt]))) // mid-blink
    useReducedMotion.mockReturnValue(true)
    rerender(<PixelKlay animation="idle" />)
    expect(cellsOf(container, 3)).toEqual(cellsOfGrid(composeFrame(anim, anim.frames[0])))
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('PixelKlay whole-pixel placement', () => {
  // Owner rule: sprites sit on whole CSS px. A centred sprite that lands on
  // x 747.5 (the 1280px dashboard case) is nudged by the leftover fraction.
  // The mocked rect is the layout position plus the transform in force, as
  // a real browser reports it; `layout` can move after mount.
  let layout
  const at = (left, top) => {
    layout = { left, top }
    return vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function () {
      const m = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(this.style?.transform ?? '')
      const [dx, dy] = m ? [+m[1], +m[2]] : [0, 0]
      return { left: layout.left + dx, top: layout.top + dy, width: 72, height: 84, right: 0, bottom: 0, x: 0, y: 0 }
    })
  }
  const nudgeOf = (svg) => {
    const m = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(svg.style.transform)
    return m ? [+m[1], +m[2]] : [0, 0]
  }
  const resize = () => act(() => { window.dispatchEvent(new Event('resize')) })

  it('nudges a half-pixel sprite onto the grid', () => {
    at(747.5, 300.25)
    const { container } = render(<PixelKlay animation="tap" />)
    expect(container.querySelector('svg').style.transform).toBe('translate(0.5px, -0.25px)')
  })

  it('leaves a whole-pixel sprite alone', () => {
    at(748, 300)
    const { container } = render(<PixelKlay animation="tap" />)
    expect(container.querySelector('svg').style.transform).toBe('')
  })

  it('re-measures from the un-nudged layout, so the nudge never builds up', () => {
    at(747.5, 300.5)
    const { container } = render(<PixelKlay animation="tap" />)
    const svg = container.querySelector('svg')
    for (const [left, top] of [[748, 301], [748.5, 300.5], [748.3, 299.7], [749.6, 302.5], [750, 302]]) {
      layout = { left, top }
      resize()
      const [nx, ny] = nudgeOf(svg)
      expect(Math.abs(nx), `x at ${left}`).toBeLessThanOrEqual(0.5)
      expect(Math.abs(ny), `y at ${top}`).toBeLessThanOrEqual(0.5)
      expect(Number.isInteger(Math.round((left + nx) * 1000) / 1000), `x at ${left}`).toBe(true)
      expect(Number.isInteger(Math.round((top + ny) * 1000) / 1000), `y at ${top}`).toBe(true)
    }
    expect(nudgeOf(svg)).toEqual([0, 0]) // back on a whole position: no leftover nudge
  })

  it('re-measures on a transition only when it ends on one of his ancestors', () => {
    at(747.5, 300)
    const { container } = render(
      <div id="anc">
        <PixelKlay animation="tap" />
      </div>
    )
    const sibling = document.body.appendChild(document.createElement('div'))
    const svg = container.querySelector('svg')
    layout = { left: 748.25, top: 300 }
    act(() => { sibling.dispatchEvent(new Event('transitionend', { bubbles: true })) })
    expect(nudgeOf(svg)).toEqual([0.5, 0]) // unrelated element: ignored
    act(() => { container.querySelector('#anc').dispatchEvent(new Event('transitionend', { bubbles: true })) })
    expect(nudgeOf(svg)).toEqual([-0.25, 0])
    sibling.remove()
  })

  it('snap={false} opts out (KlayJourney: a travelling sprite)', () => {
    at(747.5, 300)
    const { container } = render(<PixelKlay animation="tap" snap={false} />)
    expect(container.querySelector('svg').style.transform).toBe('')
  })
})
