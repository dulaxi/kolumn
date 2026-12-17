import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useNow } from '../hooks/useNow'

const T0 = Date.parse('2026-12-15T12:00:00Z')

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(T0)
})
afterEach(() => vi.useRealTimers())

describe('useNow', () => {
  it('returns the time now and moves on every interval', () => {
    const { result } = renderHook(() => useNow(30000))
    expect(result.current).toBe(T0)
    act(() => { vi.advanceTimersByTime(29999) })
    expect(result.current).toBe(T0)
    act(() => { vi.advanceTimersByTime(1) })
    expect(result.current).toBe(T0 + 30000)
  })

  it('catches up at once when the tab comes back into view', () => {
    const { result } = renderHook(() => useNow(30000))
    vi.setSystemTime(T0 + 5000)
    act(() => { document.dispatchEvent(new Event('visibilitychange')) })
    expect(result.current).toBe(T0 + 5000)
  })

  it('clears its timer on unmount', () => {
    const { unmount } = renderHook(() => useNow(30000))
    expect(vi.getTimerCount()).toBe(1)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('runs no timer while the interval is null (off), and starts when it is set', () => {
    const { result, rerender } = renderHook(({ ms }) => useNow(ms), { initialProps: { ms: null } })
    expect(result.current).toBe(T0)
    expect(vi.getTimerCount()).toBe(0)
    // Turned on later, it catches up at once rather than a tick late.
    vi.setSystemTime(T0 + 60000)
    rerender({ ms: 1000 })
    expect(result.current).toBe(T0 + 60000)
    expect(vi.getTimerCount()).toBe(1)
    act(() => { vi.advanceTimersByTime(1000) })
    expect(result.current).toBe(T0 + 61000)
  })
})
