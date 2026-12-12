import { describe, test, expect, afterEach, vi, beforeEach } from 'vitest'
import { render, screen, cleanup, act, fireEvent } from '@testing-library/react'
import Tooltip from '../components/ui/Tooltip'

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  vi.useRealTimers()
  cleanup()
})

describe('Tooltip', () => {
  test('does not render content at rest', () => {
    render(<Tooltip content="Hint"><button type="button">trigger</button></Tooltip>)
    expect(screen.queryByRole('tooltip')).toBe(null)
  })

  test('shows content after the delay on hover', () => {
    render(<Tooltip content="Hint" delay={300}><button type="button">trigger</button></Tooltip>)
    fireEvent.mouseEnter(screen.getByText('trigger'))
    // Before the delay elapses, no tooltip
    expect(screen.queryByRole('tooltip')).toBe(null)
    act(() => { vi.advanceTimersByTime(310) })
    expect(screen.getByRole('tooltip').textContent).toContain('Hint')
  })

  test('hides content on mouseleave after the exit animation window', () => {
    render(<Tooltip content="Hint" delay={50}><button type="button">trigger</button></Tooltip>)
    const trigger = screen.getByText('trigger')
    fireEvent.mouseEnter(trigger)
    act(() => { vi.advanceTimersByTime(60) })
    expect(screen.getByRole('tooltip')).toBeTruthy()
    fireEvent.mouseLeave(trigger)
    // Deferred unmount: still in the DOM while the fade-out plays
    expect(screen.getByRole('tooltip')).toBeTruthy()
    act(() => { vi.advanceTimersByTime(130) })
    expect(screen.queryByRole('tooltip')).toBe(null)
  })

  test('re-hovering during the exit cancels it and keeps the tooltip up', () => {
    render(<Tooltip content="Hint" delay={50}><button type="button">trigger</button></Tooltip>)
    const trigger = screen.getByText('trigger')
    fireEvent.mouseEnter(trigger)
    act(() => { vi.advanceTimersByTime(60) })
    fireEvent.mouseLeave(trigger)
    fireEvent.mouseEnter(trigger)
    // Past the exit window — the cancelled exit must not have unmounted it
    act(() => { vi.advanceTimersByTime(200) })
    expect(screen.getByRole('tooltip')).toBeTruthy()
  })

  test('disabled=true suppresses the tooltip entirely', () => {
    render(<Tooltip content="Hint" disabled><button type="button">trigger</button></Tooltip>)
    fireEvent.mouseEnter(screen.getByText('trigger'))
    act(() => { vi.advanceTimersByTime(500) })
    expect(screen.queryByRole('tooltip')).toBe(null)
  })

  test('null content suppresses the tooltip', () => {
    render(<Tooltip content={null}><button type="button">trigger</button></Tooltip>)
    fireEvent.mouseEnter(screen.getByText('trigger'))
    act(() => { vi.advanceTimersByTime(500) })
    expect(screen.queryByRole('tooltip')).toBe(null)
  })

  test('escapes overflow ancestors — tip is portaled out of the trigger subtree', () => {
    render(
      <div style={{ overflow: 'hidden', width: 40 }}>
        <Tooltip content="A very long assignee name" delay={50}>
          <button type="button">trigger</button>
        </Tooltip>
      </div>,
    )
    const trigger = screen.getByText('trigger')
    fireEvent.mouseEnter(trigger)
    act(() => { vi.advanceTimersByTime(60) })
    const tip = screen.getByRole('tooltip')
    // The tip must NOT live inside the trigger's wrapper — an in-place
    // absolute tip gets clipped by any overflow ancestor (kanban cards).
    expect(trigger.parentElement.contains(tip)).toBe(false)
    expect(document.body.contains(tip)).toBe(true)
  })

  test('forwards focus events through to the child', () => {
    const onFocus = vi.fn()
    render(
      <Tooltip content="Hint" delay={50}>
        <button type="button" onFocus={onFocus}>trigger</button>
      </Tooltip>,
    )
    fireEvent.focus(screen.getByText('trigger'))
    expect(onFocus).toHaveBeenCalled()
  })

  // A tap fires pointerdown, then the browser's compatibility mouseenter
  // and focus: none of them may raise the tip on a touch screen.
  test('a touch tap never shows it; a mouse hover afterwards still does', () => {
    render(<Tooltip content="Hint" delay={50}><button type="button">trigger</button></Tooltip>)
    const trigger = screen.getByText('trigger')
    fireEvent.pointerDown(trigger, { pointerType: 'touch' })
    fireEvent.mouseEnter(trigger)
    fireEvent.focus(trigger)
    act(() => { vi.advanceTimersByTime(200) })
    expect(screen.queryByRole('tooltip')).toBe(null)
    fireEvent.mouseLeave(trigger)
    fireEvent.pointerEnter(trigger, { pointerType: 'mouse' })
    fireEvent.mouseEnter(trigger)
    act(() => { vi.advanceTimersByTime(60) })
    expect(screen.getByRole('tooltip')).toBeTruthy()
  })

  // The tip would sit on top of the menu its trigger just opened.
  test('hides while its trigger is expanded, and stays down when it collapses', () => {
    const tip = (expanded) => (
      <Tooltip content="Hint" delay={50}><button type="button" aria-haspopup="menu" aria-expanded={expanded}>trigger</button></Tooltip>
    )
    const { rerender } = render(tip(false))
    const trigger = screen.getByText('trigger')
    fireEvent.mouseEnter(trigger)
    act(() => { vi.advanceTimersByTime(60) })
    expect(screen.getByRole('tooltip')).toBeTruthy()
    rerender(tip(true))
    expect(screen.queryByRole('tooltip')).toBe(null)
    rerender(tip(false))
    act(() => { vi.advanceTimersByTime(200) })
    expect(screen.queryByRole('tooltip')).toBe(null)
    // Same node throughout: the trigger never remounts.
    expect(screen.getByText('trigger')).toBe(trigger)
  })

  // A disclosure (an inline field, not a popup) keeps its tip while open.
  test('an expanded trigger without aria-haspopup still shows its tip', () => {
    render(<Tooltip content="Search" delay={50}><button type="button" aria-expanded>trigger</button></Tooltip>)
    fireEvent.mouseEnter(screen.getByText('trigger'))
    act(() => { vi.advanceTimersByTime(60) })
    expect(screen.getByRole('tooltip')).toHaveTextContent('Search')
  })
})

describe('Tooltip — claude.ai style (2026-12-09)', () => {
  test('13px regular, small shadow, no arrow; shows a shortcut when given', () => {
    render(<Tooltip content="Search" shortcut="⌘K" delay={0}><button type="button">t</button></Tooltip>)
    fireEvent.mouseEnter(screen.getByRole('button'))
    act(() => { vi.advanceTimersByTime(10) })
    const tip = screen.getByRole('tooltip')
    expect(tip.className).toContain('text-footnote')
    expect(tip.className).toContain('font-normal')
    expect(tip.className).toContain('shadow-sm')
    expect(tip.querySelector('[aria-hidden]')).toBeNull()
    expect(tip).toHaveTextContent('Search⌘K')
  })
})
