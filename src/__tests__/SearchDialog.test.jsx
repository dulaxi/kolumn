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

  it('shows the Change type hint, ink tabs and ink 20px row icons', () => {
    open()
    expect(screen.getByText('Change type')).toBeTruthy()
    for (const t of screen.getAllByRole('tab')) {
      expect(t.className).toContain('text-[var(--text-primary)]')
      expect(t.className).not.toContain('text-[var(--text-secondary)]')
    }
    const row = screen.getByText('Launch plan').closest('button')
    const icon = row.querySelector('span')
    expect(icon.className).toContain('text-[var(--text-primary)]')
    expect(icon.className).not.toContain('text-muted')
  })
})
