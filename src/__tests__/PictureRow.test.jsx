import { describe, test, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('../store/profilePictureStore', async () => {
  const { create } = await import('zustand')
  const useProfilePictureStore = create((set) => ({
    picture: null,
    saved: null,
    loaded: false,
    setPicture: vi.fn(async (p) => { set({ picture: p }); return { ok: true } }),
  }))
  return { useProfilePictureStore }
})
vi.mock('../utils/toast', () => ({
  showToast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}))
vi.mock('../components/ui/profilePicture/drawsInColour', () => ({ drawsInColour: vi.fn(() => true) }))

import PictureRow from '../components/settings/PictureRow'
import { useProfilePictureStore } from '../store/profilePictureStore'
import { useAuthStore } from '../store/authStore'
import { showToast } from '../utils/toast'

const START = { style: '3a', seed: 5, colour: 'Lime' }

function setStore(extra = {}) {
  const setPicture = vi.fn(async (p) => { useProfilePictureStore.setState({ picture: p }); return { ok: true } })
  useProfilePictureStore.setState({ picture: START, saved: START, loaded: true, setPicture, ...extra })
  return setPicture
}

describe('PictureRow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAuthStore.setState({ profile: { id: 'u1', display_name: 'Dula Hassan' } })
  })

  test('shows the exact title, description and Shuffle button', () => {
    setStore()
    render(<PictureRow />)
    expect(screen.getByText('Picture')).toBeTruthy()
    expect(screen.getByText('Only you see this.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Shuffle' })).toBeEnabled()
    expect(screen.queryByText('Earlier')).toBeNull()
  })

  test('while the picture is not there yet, Shuffle is disabled', () => {
    setStore({ picture: null, loaded: false })
    render(<PictureRow />)
    expect(screen.getByRole('button', { name: 'Shuffle' })).toBeDisabled()
  })

  test('Shuffle saves a picture of another style, with no success toast', async () => {
    const setPicture = setStore()
    render(<PictureRow />)
    await userEvent.click(screen.getByRole('button', { name: 'Shuffle' }))
    expect(setPicture).toHaveBeenCalledTimes(1)
    expect(setPicture.mock.calls[0][0].style).not.toBe(START.style)
    expect(showToast.success).not.toHaveBeenCalled()
    expect(showToast.info).not.toHaveBeenCalled()
  })

  test('after 10 shuffles the strip holds 8, newest first', async () => {
    const setPicture = setStore()
    render(<PictureRow />)
    for (let i = 0; i < 10; i++) {
      await userEvent.click(screen.getByRole('button', { name: 'Shuffle' }))
    }
    const rolls = setPicture.mock.calls.map((c) => c[0])
    const previous = [START, ...rolls.slice(0, 9)] // what was current before each roll
    const expected = previous.slice(-8).reverse()
    const items = screen.getAllByRole('button', { name: 'Use this earlier picture' })
    expect(items).toHaveLength(8)
    // Click each in turn is destructive; instead check order via the next click below.
    await userEvent.click(items[0])
    expect(setPicture.mock.calls.at(-1)[0]).toEqual(expected[0])
  })

  test('clicking an earlier picture makes it current and the replaced one goes first', async () => {
    const setPicture = setStore()
    render(<PictureRow />)
    for (let i = 0; i < 4; i++) {
      await userEvent.click(screen.getByRole('button', { name: 'Shuffle' }))
    }
    const rolls = setPicture.mock.calls.map((c) => c[0])
    const before = [START, ...rolls.slice(0, 3)].reverse() // strip, newest first
    const current = rolls[3]
    expect(screen.getAllByRole('button', { name: 'Use this earlier picture' })).toHaveLength(4)

    await userEvent.click(screen.getAllByRole('button', { name: 'Use this earlier picture' })[2])
    expect(setPicture.mock.calls.at(-1)[0]).toEqual(before[2])
    // Strip: still 4 (one left, the old current joined at the front)
    expect(screen.getAllByRole('button', { name: 'Use this earlier picture' })).toHaveLength(4)
    // Front of the strip is now the replaced current: clicking it restores it
    await userEvent.click(screen.getAllByRole('button', { name: 'Use this earlier picture' })[0])
    expect(setPicture.mock.calls.at(-1)[0]).toEqual(current)
  })
})

describe('ProfileSection rows', () => {
  test('has no Avatar or Color row any more', async () => {
    const { default: ProfileSection } = await import('../components/settings/ProfileSection')
    setStore()
    render(<ProfileSection />)
    expect(screen.queryByText('Avatar')).toBeNull()
    expect(screen.queryByText('Color')).toBeNull()
    expect(screen.getByText('Picture')).toBeTruthy()
    expect(screen.getByLabelText('Full name')).toBeTruthy()
    expect(screen.queryByRole('group', { name: 'Profile color' })).toBeNull()
  })
})
