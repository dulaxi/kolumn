import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../lib/supabase', () => {
  const { createMockSupabase } = require('./mocks/supabase')
  return { supabase: createMockSupabase() }
})
vi.mock('../utils/logger', () => ({ logError: vi.fn() }))

import SearchDialog from '../components/SearchDialog'
import { scopeStep } from '../utils/searchScope'
import { useBoardStore } from '../store/boardStore'

const caret = (value, at, end = at) => ({ value, selectionStart: at, selectionEnd: end })

describe('scopeStep — ← / → change type only at the caret edge', () => {
  it('switches on an empty query in both directions', () => {
    expect(scopeStep('ArrowLeft', caret('', 0))).toBe(-1)
    expect(scopeStep('ArrowRight', caret('', 0))).toBe(1)
  })
  it('leaves the caret alone inside text or over a selection', () => {
    expect(scopeStep('ArrowLeft', caret('launch', 3))).toBe(0)
    expect(scopeStep('ArrowRight', caret('launch', 3))).toBe(0)
    expect(scopeStep('ArrowRight', caret('launch', 0, 6))).toBe(0)
  })
  it('switches at the matching edge of typed text', () => {
    expect(scopeStep('ArrowRight', caret('launch', 6))).toBe(1)
    expect(scopeStep('ArrowLeft', caret('launch', 0))).toBe(-1)
    expect(scopeStep('ArrowLeft', caret('launch', 6))).toBe(0)
  })
})

describe('SearchDialog', () => {
  beforeEach(() => {
    useBoardStore.setState({
      boards: { b1: { id: 'b1', name: 'Launch plan', icon: 'rocket' } },
      cards: {},
      ensureAllCardsLoaded: () => {},
    })
  })

  const open = () => render(<MemoryRouter><SearchDialog open onClose={() => {}} /></MemoryRouter>)
  const selected = () => screen.getAllByRole('tab').find((t) => t.getAttribute('aria-selected') === 'true').textContent

  it('arrow keys walk the scope tabs and stop at the ends', () => {
    open()
    const input = screen.getByLabelText('Search boards and cards')
    expect(selected()).toBe('All')
    fireEvent.keyDown(input, { key: 'ArrowRight' })
    expect(selected()).toBe('Boards')
    fireEvent.keyDown(input, { key: 'ArrowRight' })
    fireEvent.keyDown(input, { key: 'ArrowRight' })
    expect(selected()).toBe('Cards')
    fireEvent.keyDown(input, { key: 'ArrowLeft' })
    expect(selected()).toBe('Boards')
  })

  // Audit DS11 (owner pick B, 2026-12-13): the scope switch is the Tabs
  // primitive and results are ListRows (32px, 16px ink icon well).
  it('shows the Change type hint, Tabs scope switch and ListRow results', () => {
    open()
    expect(screen.getByText('Change type')).toBeTruthy()
    const tabs = screen.getAllByRole('tab')
    expect(tabs.map((t) => t.textContent)).toEqual(['All', 'Boards', 'Cards'])
    expect(tabs[0].getAttribute('aria-selected')).toBe('true')
    const row = screen.getByText('Launch plan').closest('[role=option]')
    expect(row.className).toContain('min-h-8')
    const well = row.querySelector('span')
    expect(well.className).toContain('w-4 h-4')
    expect(well.className).toContain('text-[var(--text-primary)]')
  })
})

// Audit A4/A19: the field is a combobox over a listbox; ↑ ↓ move
// aria-activedescendant (focus stays in the field) and the result count or
// empty line is read out by the app's live region.
describe('SearchDialog combobox', () => {
  beforeEach(() => {
    useBoardStore.setState({
      boards: {
        b1: { id: 'b1', name: 'Launch plan', icon: 'rocket' },
        b2: { id: 'b2', name: 'Hiring', icon: 'users' },
      },
      cards: {},
      ensureAllCardsLoaded: () => {},
    })
  })

  it('wires combobox, listbox and options', () => {
    render(<MemoryRouter><SearchDialog open onClose={() => {}} /></MemoryRouter>)
    const input = screen.getByRole('combobox', { name: 'Search boards and cards' })
    const listbox = screen.getByRole('listbox', { name: 'Search results' })
    expect(input).toHaveAttribute('aria-controls', listbox.id)
    expect(input).toHaveAttribute('aria-expanded', 'true')
    const options = screen.getAllByRole('option')
    expect(options).toHaveLength(2)
    expect(options[0]).toHaveAttribute('aria-selected', 'true')
    expect(options[0]).toHaveAttribute('tabindex', '-1')
    expect(input).toHaveAttribute('aria-activedescendant', options[0].id)

    fireEvent.keyDown(input, { key: 'ArrowDown' })
    expect(input).toHaveAttribute('aria-activedescendant', options[1].id)
    expect(options[1]).toHaveAttribute('aria-selected', 'true')
    expect(options[0]).toHaveAttribute('aria-selected', 'false')
  })

  it('collapses with no results and announces the count and the empty line', async () => {
    vi.useFakeTimers()
    try {
      render(<MemoryRouter><SearchDialog open onClose={() => {}} /></MemoryRouter>)
      const region = () => document.getElementById('kolumn-announcer')
      await vi.advanceTimersByTimeAsync(400)
      expect(region()).toHaveAttribute('role', 'status')
      expect(region()).toHaveAttribute('aria-live', 'polite')
      expect(region().textContent).toBe('2 results')

      const input = screen.getByRole('combobox')
      fireEvent.change(input, { target: { value: 'zzz' } })
      await vi.advanceTimersByTimeAsync(400)
      expect(input).toHaveAttribute('aria-expanded', 'false')
      expect(input).not.toHaveAttribute('aria-activedescendant')
      expect(screen.queryByRole('listbox')).toBeNull()
      expect(region().textContent).toBe('No results found')
    } finally {
      vi.useRealTimers()
    }
  })

  // Audit DS10: ↓ past the visible results brings the picked row into view.
  it('scrolls the picked result into view as the arrows move', () => {
    useBoardStore.setState({
      boards: { b1: { id: 'b1', name: 'Launch plan', icon: 'rocket' }, b2: { id: 'b2', name: 'Launch party', icon: 'rocket' } },
    })
    const spy = vi.fn()
    Element.prototype.scrollIntoView = spy
    try {
      render(<MemoryRouter><SearchDialog open onClose={() => {}} /></MemoryRouter>)
      const input = screen.getByRole('combobox')
      fireEvent.change(input, { target: { value: 'launch' } })
      spy.mockClear()
      fireEvent.keyDown(input, { key: 'ArrowDown' })
      expect(spy).toHaveBeenCalledWith({ block: 'nearest' })
      expect(spy.mock.contexts.at(-1)).toHaveTextContent('Launch party')
    } finally {
      delete Element.prototype.scrollIntoView
    }
  })
})
