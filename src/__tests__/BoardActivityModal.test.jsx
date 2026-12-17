import { describe, test, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'

vi.mock('../lib/supabase', () => {
  const { createMockSupabase } = require('./mocks/supabase')
  return { supabase: createMockSupabase() }
})
vi.mock('../utils/logger', () => ({ logError: vi.fn() }))

import BoardActivityModal from '../components/board/BoardActivityModal'
import { useBoardStore } from '../store/boardStore'

const TODAY = new Date().toISOString()
const OLD = '2026-01-05T10:00:00Z'

const ROWS = [
  { id: 'a1', card_id: 'c1', board_id: 'b1', actor_name: 'Sarah', action: 'moved', detail: 'Backlog → Done', meta: { card_title: 'Redo hero', card_icon: 'rocket' }, created_at: TODAY },
  { id: 'a2', card_id: null, board_id: 'b1', actor_name: 'Dulaxi', action: 'deleted', detail: null, meta: { card_title: 'Old card', card_icon: null }, created_at: OLD },
  { id: 'a3', card_id: 'c2', board_id: 'b1', actor_name: 'Sarah', action: 'label_added', detail: 'bug', meta: { card_title: 'Fix login', card_icon: null }, created_at: OLD },
]

describe('BoardActivityModal', () => {
  beforeEach(() => {
    useBoardStore.setState({
      boardActivity: { b1: ROWS },
      fetchBoardActivity: vi.fn().mockResolvedValue(ROWS.length),
    })
  })

  const renderModal = () => render(<BoardActivityModal boardId="b1" onClose={() => {}} />)

  test('groups rows by day with Today and dated headers', () => {
    renderModal()
    expect(screen.getByText('Today')).toBeInTheDocument()
    expect(screen.getByText('Jan 5')).toBeInTheDocument()
  })

  test('an agent\'s review ask wears Eye and a question Hand, as in its timeline', () => {
    useBoardStore.setState({
      boardActivity: {
        b1: [
          { id: 'q', card_id: 'c1', board_id: 'b1', actor_name: 'Claude Code', action: 'asked', detail: 'Which API?', meta: { card_title: 'Fix', kind: 'question' }, created_at: TODAY },
          { id: 'r', card_id: 'c2', board_id: 'b1', actor_name: 'Claude Code', action: 'asked', detail: 'Tone?', meta: { card_title: 'FAQ', kind: 'review' }, created_at: TODAY },
        ],
      },
    })
    renderModal()
    // The dialog is portalled: read the type glyphs from the page. Two
    // different glyphs for the two asks.
    const glyphs = [...document.body.querySelectorAll('.w-7 svg')].map((svg) => svg.innerHTML)
    expect(glyphs).toHaveLength(2)
    expect(glyphs[0]).not.toBe(glyphs[1])
  })

  test('renders actor, verb, card title and detail', () => {
    renderModal()
    expect(screen.getAllByText('Sarah', { exact: false })).toHaveLength(2)
    expect(screen.getByText('Redo hero')).toBeInTheDocument()
    expect(screen.getByText('Backlog → Done')).toBeInTheDocument()
  })

  test('deleted-card rows are not clickable; live rows dispatch open-card', () => {
    const spy = vi.fn()
    window.addEventListener('kolumn:open-card', spy)
    renderModal()
    fireEvent.click(screen.getByText('Redo hero'))
    expect(spy).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByText('Old card'))
    expect(spy).toHaveBeenCalledTimes(1) // unchanged — dead chip
    window.removeEventListener('kolumn:open-card', spy)
  })

  test('type chips filter the list', () => {
    renderModal()
    fireEvent.click(screen.getByRole('button', { name: 'Labels' }))
    expect(screen.getByText('Fix login')).toBeInTheDocument()
    expect(screen.queryByText('Redo hero')).toBeNull()
  })
})
