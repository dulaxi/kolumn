import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, act } from '@testing-library/react'
import Skeleton from '../components/ui/Skeleton'
import { resetSkeletonClock } from '../components/ui/skeletonClock'
import { OVERLAY_EXIT_MS, SKELETON_WAIT_MS } from '../constants/motion'

// Row 9 fix round 1: the 500ms skeleton wait runs from ONE shared start, so a
// multi-stage load (auth shell → lazy page shell → board skeleton) doesn't
// restart it at every stage.

const t0 = new Date('2026-12-10T12:00:00Z').getTime()
const now = () => Date.now() - t0

// A skeleton is visible from (mount time + its --skeleton-wait).
function mountStage(key) {
  const mountedAt = now()
  const view = render(<Skeleton data-stage={key} />)
  const el = view.container.querySelector('[data-stage]')
  const wait = parseFloat(el.style.getPropertyValue('--skeleton-wait'))
  return { view, visibleAt: mountedAt + wait, wait }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(t0)
  resetSkeletonClock()
})
afterEach(() => {
  resetSkeletonClock()
  vi.useRealTimers()
})

describe('shared skeleton wait', () => {
  it('three sequential 300ms stages show a skeleton from t≈500ms', () => {
    const shown = []
    let prev = null
    for (const k of ['auth', 'page', 'board']) {
      const stage = mountStage(k)
      prev?.view.unmount()
      prev = stage
      shown.push(stage.visibleAt)
      act(() => { vi.advanceTimersByTime(300) })
    }
    // auth: 0 + 500 (unmounted at 300, never seen); page: 300 + 200 = 500;
    // board: 600 + 0 = 600 → visible as soon as it mounts.
    expect(shown).toEqual([500, 500, 600])
    prev.view.unmount()
  })

  it('a single fast load (300ms) never shows a skeleton', () => {
    const stage = mountStage('only')
    expect(stage.wait).toBe(SKELETON_WAIT_MS)
    act(() => { vi.advanceTimersByTime(300) })
    stage.view.unmount()
    expect(now()).toBeLessThan(stage.visibleAt)
  })

  it('a stage handoff within the grace keeps the start', () => {
    const a = mountStage('a')
    act(() => { vi.advanceTimersByTime(200) })
    a.view.unmount()
    act(() => { vi.advanceTimersByTime(OVERLAY_EXIT_MS - 20) })
    const b = mountStage('b')
    expect(b.wait).toBe(SKELETON_WAIT_MS - 200 - (OVERLAY_EXIT_MS - 20))
    b.view.unmount()
  })

  it('after everything unmounts and the grace passes, a new load waits the full 500ms', () => {
    const a = mountStage('a')
    act(() => { vi.advanceTimersByTime(400) })
    a.view.unmount()
    act(() => { vi.advanceTimersByTime(OVERLAY_EXIT_MS + 10) })
    const b = mountStage('b')
    expect(b.wait).toBe(SKELETON_WAIT_MS)
    b.view.unmount()
  })

  it('skeletons mounted together share the same wait; the ai tone has none', () => {
    const view = render(<><Skeleton data-x="1" /><Skeleton data-x="2" /><Skeleton tone="ai" data-x="3" /></>)
    const [a, b, c] = view.container.querySelectorAll('[data-x]')
    expect(a.style.getPropertyValue('--skeleton-wait')).toBe(`${SKELETON_WAIT_MS}ms`)
    expect(b.style.getPropertyValue('--skeleton-wait')).toBe(`${SKELETON_WAIT_MS}ms`)
    expect(c.style.getPropertyValue('--skeleton-wait')).toBe('')
    view.unmount()
  })

  it('the JS mirror matches the CSS token', async () => {
    const fs = await import('fs')
    const css = fs.readFileSync('src/index.css', 'utf8')
    expect(css).toContain(`--dur-skeleton-wait: ${SKELETON_WAIT_MS}ms;`)
  })
})
