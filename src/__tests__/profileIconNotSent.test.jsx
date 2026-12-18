import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, cleanup } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'

// What teammates receive (spec 2026-12-17): board presence and a card's
// last_move carry your name and colour, never an icon, never a picture.
vi.mock('../components/board/BoardView', () => ({ default: () => null }))
vi.mock('../components/board/PresenceBar', () => ({ default: () => null }))
vi.mock('../components/board/CardDetailPanel', () => ({ default: () => null }))
vi.mock('../components/board/BoardSelector', () => ({ default: () => null }))
vi.mock('../store/boardStore/helpers', async (orig) => ({ ...(await orig()), logActivity: vi.fn() }))

import BoardsPage from '../pages/BoardsPage'
import { useBoardStore } from '../store/boardStore'
import { useAuthStore } from '../store/authStore'
import { usePresenceStore } from '../store/presenceStore'
import { useProfilePictureStore } from '../store/profilePictureStore'

const ME = { id: 'me', display_name: 'Maya', color: 'bg-[var(--color-copper)]', icon: 'Star' }

beforeEach(() => {
  useAuthStore.setState({ user: { id: 'me' }, profile: ME })
  useProfilePictureStore.setState({ picture: { style: '1d', seed: 3, colour: 'Lime' }, loaded: true })
})
afterEach(() => cleanup())

describe('nothing about your picture or icon reaches teammates', () => {
  it('the board presence payload has no icon or picture', () => {
    const joinBoard = vi.fn()
    usePresenceStore.setState({ joinBoard, leaveBoard: vi.fn() })
    useBoardStore.setState({
      loading: false,
      activeBoardId: 'b1',
      boards: { b1: { id: 'b1', name: 'One', owner_id: 'me', project_id: null } },
      columns: {},
      cards: {},
      setActiveBoard: (id) => useBoardStore.setState({ activeBoardId: id }),
    })
    render(
      <MemoryRouter initialEntries={['/boards?board=b1']}>
        <Routes><Route path="/boards" element={<BoardsPage />} /></Routes>
      </MemoryRouter>,
    )
    expect(joinBoard).toHaveBeenCalled()
    const self = joinBoard.mock.calls.at(-1)[1]
    expect(self).toEqual({ user_id: 'me', name: 'Maya', color: ME.color })
  })

  it('a card move record has no icon or picture', () => {
    useBoardStore.setState({
      columns: { a: { id: 'a', title: 'To do' }, b: { id: 'b', title: 'Doing' } },
      cards: { c1: { id: 'c1', column_id: 'b', position: 0, title: 'Fix' } },
    })
    useBoardStore.getState().logCardMove('c1', 'a', 'b', 1, 0)
    const lm = useBoardStore.getState().cards.c1.last_move
    expect(lm.moved_by_name).toBe('Maya')
    expect(lm.moved_by_color).toBe(ME.color)
    expect(Object.keys(lm).filter((k) => /icon|picture/.test(k))).toEqual([])
  })
})
