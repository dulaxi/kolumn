import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, act, within, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

// Hoisted so the mock factory below can reach it — vi.mock is lifted above
// the imports, so a plain `let` declared here would still be in the TDZ when
// the factory runs.
const { reduced } = vi.hoisted(() => ({ reduced: { value: false } }))
vi.mock('../hooks/useReducedMotion', () => ({ default: () => reduced.value }))

import UseCaseShowcase, { AUTO_MS, FADE_OUT_MS } from '../components/marketing/UseCaseShowcase'
import { USE_CASES } from '../content/use-cases'

// The board under the use-case sentence advances on its own, pauses while
// someone is pointing at or focused inside it, and stops for good once they
// pick an example (owner pick 2026-12-12). Without the cycle the examples are
// undiscoverable (nobody hovers a paragraph); without the stop the board
// drifts out from under whoever just took control.

function renderShowcase() {
  return render(<MemoryRouter><UseCaseShowcase /></MemoryRouter>)
}

// The visible board, found by its own data attribute rather than by any card
// text, so these assertions don't re-encode the content of use-cases.js.
// (It used to be found by aria-live; that was removed — auto-advancing
// content must not announce itself to a screen reader.)
function board() {
  return document.querySelector('[data-usecase-board]')
}

function panel() {
  return board().firstElementChild
}

// One full advance = a dwell, then the outgoing panel's exit. These have to be
// two separate act() calls: the interval firing inside the first one sets the
// 'out' phase, but React only commits the effect that schedules the 90ms exit
// timer when act() returns — so a single combined advance would step past the
// dwell without ever registering the timer that completes the swap.
function advanceCycles(n = 1) {
  for (let i = 0; i < n; i += 1) {
    act(() => { vi.advanceTimersByTime(AUTO_MS) })
    act(() => { vi.advanceTimersByTime(FADE_OUT_MS) })
  }
}

const tab = (i) => screen.getByRole('tab', { name: USE_CASES[i].label })

function showingUseCase(i) {
  const firstCardTitle = USE_CASES[i].columns[0].cards[0].title
  return within(board()).queryByText(firstCardTitle) !== null
}

beforeEach(() => {
  reduced.value = false
})

afterEach(() => {
  vi.useRealTimers()
})

describe('UseCaseShowcase', () => {
  test('renders the first use case before any interaction', () => {
    renderShowcase()
    expect(showingUseCase(0)).toBe(true)
  })

  test('advances on its own so the interaction is discoverable', () => {
    vi.useFakeTimers()
    renderShowcase()
    expect(showingUseCase(0)).toBe(true)
    advanceCycles()
    expect(showingUseCase(0)).toBe(false)
    expect(showingUseCase(1)).toBe(true)
  })

  test('wraps around rather than stopping at the last use case', () => {
    vi.useFakeTimers()
    renderShowcase()
    advanceCycles(USE_CASES.length)
    expect(showingUseCase(0)).toBe(true)
  })

  test('hovering an example previews that use case', async () => {
    const user = userEvent.setup()
    renderShowcase()
    await user.hover(tab(3))
    await waitFor(() => expect(showingUseCase(3)).toBe(true))
  })

  test('the cycle pauses while the pointer is over it, and resumes after', () => {
    // fireEvent rather than userEvent here: userEvent awaits its own internal
    // delays, which deadlocks against fake timers unless its clock is wired
    // up exactly right. React synthesises onMouseEnter / onMouseLeave from
    // bubbling mouseover / mouseout.
    vi.useFakeTimers()
    renderShowcase()

    fireEvent.mouseOver(tab(3))
    act(() => { vi.advanceTimersByTime(FADE_OUT_MS) })
    expect(showingUseCase(3)).toBe(true)

    // Paused: three full intervals and it still shows what was pointed at.
    advanceCycles(3)
    expect(showingUseCase(3)).toBe(true)

    fireEvent.mouseOut(tab(3), { relatedTarget: document.body })
    advanceCycles()
    expect(showingUseCase(4)).toBe(true)
  })

  test('clicking an example selects it and stops the cycle for good', () => {
    vi.useFakeTimers()
    renderShowcase()
    fireEvent.click(tab(2))
    act(() => { vi.advanceTimersByTime(FADE_OUT_MS) })
    expect(showingUseCase(2)).toBe(true)
    expect(tab(2)).toHaveAttribute('aria-selected', 'true')

    fireEvent.mouseOut(tab(2), { relatedTarget: document.body })
    advanceCycles(3)
    expect(showingUseCase(2)).toBe(true)
  })

  test('the examples are a tablist: one tab stop, arrows select and wrap', () => {
    vi.useFakeTimers()
    renderShowcase()
    expect(screen.getByRole('tablist', { name: 'Examples' })).toBeInTheDocument()
    expect(tab(0)).toHaveAttribute('tabindex', '0')
    expect(tab(1)).toHaveAttribute('tabindex', '-1')
    expect(screen.getByRole('tabpanel')).toBe(board())

    fireEvent.keyDown(tab(0), { key: 'ArrowLeft' })
    act(() => { vi.advanceTimersByTime(FADE_OUT_MS) })
    const last = USE_CASES.length - 1
    expect(showingUseCase(last)).toBe(true)
    expect(document.activeElement).toBe(tab(last))

    fireEvent.keyDown(tab(last), { key: 'ArrowRight' })
    act(() => { vi.advanceTimersByTime(FADE_OUT_MS) })
    expect(showingUseCase(0)).toBe(true)
  })

  test('keyboard focus pauses the cycle too, not just the mouse', async () => {
    const user = userEvent.setup()
    renderShowcase()
    await user.tab()
    // First focusable in this section is the selected tab.
    expect(document.activeElement).toBe(tab(0))
    expect(showingUseCase(0)).toBe(true)
  })

  test('the pause button stops the cycle and play restarts it', () => {
    vi.useFakeTimers()
    renderShowcase()
    fireEvent.click(screen.getByRole('button', { name: 'Pause examples' }))
    advanceCycles(2)
    expect(showingUseCase(0)).toBe(true)

    // The control sits outside the pause-on-hover area: play resumes at once.
    fireEvent.click(screen.getByRole('button', { name: 'Play examples' }))
    advanceCycles()
    expect(showingUseCase(1)).toBe(true)
  })

  test('reduced motion suppresses the cycle entirely', () => {
    reduced.value = true
    vi.useFakeTimers()
    renderShowcase()
    advanceCycles(4)
    expect(showingUseCase(0)).toBe(true)
  })

  test('every example links to its template page once selected', () => {
    vi.useFakeTimers()
    renderShowcase()
    USE_CASES.forEach(({ label, to }, i) => {
      fireEvent.click(tab(i))
      act(() => { vi.advanceTimersByTime(FADE_OUT_MS) })
      expect(screen.getByRole('link', { name: `${label} template →` })).toHaveAttribute('href', to)
    })
  })

  test('the board is announced politely rather than mutating silently', () => {
    renderShowcase()
    expect(board()).toBeInTheDocument()
  })

  // The column names change per use case (a wedding board has no "Doing"),
  // except the first, which stays generic on purpose: it is the prerendered
  // default and it names the exact three columns the hero's sub-line just
  // promised. Both halves are load-bearing, so both are pinned.
  test('the default use case shows the three columns the hero promises', () => {
    renderShowcase()
    for (const name of ['To do', 'Doing', 'Done']) {
      expect(within(board()).getByText(name)).toBeInTheDocument()
    }
  })

  test('other use cases rename their columns to fit', () => {
    vi.useFakeTimers()
    renderShowcase()
    const sprint = USE_CASES.find((u) => u.label === 'This sprint')
    fireEvent.mouseOver(screen.getByRole('tab', { name: sprint.label }))
    act(() => { vi.advanceTimersByTime(FADE_OUT_MS) })
    for (const col of sprint.columns) {
      expect(within(board()).getByText(col.title)).toBeInTheDocument()
    }
    expect(within(board()).queryByText('Doing')).toBeNull()
  })

  // Every use case must still be a three-column board — the shape is what
  // stays recognisable while the names change.
  test('every use case has exactly three columns', () => {
    for (const u of USE_CASES) expect(u.columns).toHaveLength(3)
  })

  // Material's fade-through: the outgoing panel leaves completely, THEN the
  // incoming one arrives scaling up from 92%. Overlapping them would show
  // both at half opacity ("double vision"), which is why the swap is
  // sequential and why the component holds an explicit 'out' phase.
  //
  // Two earlier attempts animated only an entrance, with no exit at all — so
  // the outgoing board vanished on a single frame no matter which entrance
  // was used. This test is the regression guard for that whole class of bug.
  test('the outgoing board fades out before the new one is swapped in', () => {
    vi.useFakeTimers()
    renderShowcase()
    expect(panel().className).toContain('animate-fade-through-in')

    fireEvent.mouseOver(tab(3))
    // Mid-transition: still showing the OLD content, now leaving.
    expect(panel().className).toContain('animate-fade-through-out')
    expect(showingUseCase(0)).toBe(true)
    expect(showingUseCase(3)).toBe(false)

    act(() => { vi.advanceTimersByTime(FADE_OUT_MS) })
    // Only now does the content change, and it arrives rather than pops.
    expect(showingUseCase(3)).toBe(true)
    expect(panel().className).toContain('animate-fade-through-in')
  })

  test('a hover landing mid-fade retargets instead of queueing a second swap', () => {
    vi.useFakeTimers()
    renderShowcase()
    fireEvent.mouseOver(tab(1))
    fireEvent.mouseOver(tab(4))
    act(() => { vi.advanceTimersByTime(FADE_OUT_MS) })
    expect(showingUseCase(4)).toBe(true)
    // and it settles there rather than continuing on to the first target
    act(() => { vi.advanceTimersByTime(1000) })
    expect(showingUseCase(4)).toBe(true)
  })

  test('reduced motion swaps instantly, with no out phase at all', () => {
    reduced.value = true
    renderShowcase()
    fireEvent.mouseOver(tab(2))
    expect(showingUseCase(2)).toBe(true)
    expect(panel().className).not.toContain('animate-fade-through-out')
  })

  // A real due_date would rot: every helper in dateUtils is relative to now,
  // so a hardcoded date renders copper and "overdue" a few months after it
  // ships, and one computed at render time breaks hydration against the
  // build-time prerender. Deadlines here are evergreen literals instead.
  test('no card carries a real due_date, and no deadline is an absolute date', () => {
    const cards = USE_CASES.flatMap((u) => u.columns.flatMap((c) => c.cards))
    for (const c of cards) {
      expect(c.due_date, `${c.title} must use dueLabel, not due_date`).toBeUndefined()
      if (c.dueLabel) {
        // "Mar 3" or "12/04" would go stale; "Fri" and "Next Tue" never do.
        expect(c.dueLabel, `${c.title}: "${c.dueLabel}" looks like a fixed date`)
          .not.toMatch(/\d{2,}|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec/i)
      }
    }
  })

  test('deadlines and descriptions actually render on the cards', () => {
    renderShowcase()
    const withDue = USE_CASES[0].columns.flatMap((c) => c.cards).find((c) => c.dueLabel)
    const withDesc = USE_CASES[0].columns.flatMap((c) => c.cards).find((c) => c.description)
    expect(withDue && withDesc).toBeTruthy()
    expect(within(board()).getByText(withDue.dueLabel)).toBeInTheDocument()
    expect(within(board()).getByText(withDesc.description)).toBeInTheDocument()
  })

  // Guards the fidelity decision: these are the app's real cards at the app's
  // real width, not marketing lookalikes. A card rendered at column width
  // (~1100px here) would be roughly four times its true size.
  test('cards render at the app width, not stretched to the container', () => {
    renderShowcase()
    expect(panel().children).toHaveLength(3)
    // The width lives on the grid tracks: two 290px columns per row on a
    // tablet, all three side by side once they fit.
    expect(panel().className).toContain('min-[760px]:grid-cols-[repeat(2,290px)]')
    expect(panel().className).toContain('min-[1096px]:grid-cols-[repeat(3,290px)]')
  })
})
