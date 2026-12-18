import { describe, test, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('../store/profilePictureStore', async () => {
  const { create } = await import('zustand')
  const useProfilePictureStore = create((set) => ({
    picture: null,
    saved: null,
    loaded: false,
    ensurePicture: vi.fn(async () => {}),
    setPicture: vi.fn(async (p) => { set({ picture: p }); return { ok: true } }),
  }))
  return { useProfilePictureStore }
})
vi.mock('../utils/toast', () => ({
  showToast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}))
vi.mock('../components/ui/profilePicture/drawsInColour', () => ({ drawsInColour: vi.fn(() => true) }))
vi.mock('../lib/profilePicture', async (orig) => {
  const m = await orig()
  return { ...m, rollPicture: vi.fn(m.rollPicture) }
})

import PictureRow from '../components/settings/PictureRow'
import { useProfilePictureStore } from '../store/profilePictureStore'
import { useAuthStore } from '../store/authStore'
import { showToast } from '../utils/toast'
import { rollPicture, isPicture } from '../lib/profilePicture'

const START = { style: '3a', seed: 5, colour: 'Lime' }

function setStore(extra = {}) {
  const setPicture = vi.fn(async (p) => { useProfilePictureStore.setState({ picture: p }); return { ok: true } })
  useProfilePictureStore.setState({
    picture: START, saved: START, loaded: true, setPicture, ensurePicture: vi.fn(async () => {}), ...extra,
  })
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
    // The front of the strip is the newest earlier picture.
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

describe('PictureRow never gets stuck', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAuthStore.setState({ profile: { id: 'u1', display_name: 'Dula Hassan' } })
  })

  test('asks for the picture on mount, so a failed load is retried when the row comes back', async () => {
    let attempts = 0
    // Like the store: the first load fails (nothing changes), the retry lands.
    const ensurePicture = vi.fn(async () => {
      attempts += 1
      if (attempts > 1) useProfilePictureStore.setState({ picture: START, saved: START, loaded: true })
    })
    setStore({ picture: null, saved: null, loaded: false, ensurePicture })
    const first = render(<PictureRow />)
    await waitFor(() => expect(ensurePicture).toHaveBeenCalledTimes(1))
    expect(screen.getByRole('button', { name: 'Shuffle' })).toBeDisabled()
    first.unmount()

    render(<PictureRow />)
    await waitFor(() => expect(ensurePicture).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Shuffle' })).toBeEnabled())
  })

  test('a stored row the app cannot draw: Shuffle is enabled and saves a fresh picture', async () => {
    const setPicture = setStore({ picture: null, saved: null, loaded: true })
    render(<PictureRow />)
    const btn = screen.getByRole('button', { name: 'Shuffle' })
    expect(btn).toBeEnabled()
    await userEvent.click(btn)
    expect(setPicture).toHaveBeenCalledTimes(1)
    expect(isPicture(setPicture.mock.calls[0][0])).toBe(true)
    expect(rollPicture.mock.calls[0][0].current).toBeUndefined()
    // Nothing was there before, so nothing joins the strip.
    expect(screen.queryAllByRole('button', { name: 'Use this earlier picture' })).toHaveLength(0)
  })

  test('an entry hidden from the strip does not shift which picture a click picks', async () => {
    const B = { style: '9', seed: 1, colour: 'Mint' }
    const C = { style: '12', seed: 2, colour: 'Blue' }
    rollPicture.mockReturnValueOnce(B).mockReturnValueOnce(C).mockReturnValueOnce(B)
    const setPicture = setStore()
    render(<PictureRow />)
    for (let i = 0; i < 3; i++) await userEvent.click(screen.getByRole('button', { name: 'Shuffle' }))
    // Rolled B, C, then B again: the stored strip is [C, B, START] but B is current,
    // so the strip shows [C, START].
    const items = screen.getAllByRole('button', { name: 'Use this earlier picture' })
    expect(items).toHaveLength(2)
    await userEvent.click(items[1])
    expect(setPicture.mock.calls.at(-1)[0]).toEqual(START)
  })
})

describe('PictureRow when a save fails', () => {
  const stripButtons = () => screen.queryAllByRole('button', { name: 'Use this earlier picture' })
  // Like the real store: on failure the picture goes back to what was saved.
  const failing = (gate) => vi.fn(async (p) => {
    useProfilePictureStore.setState({ picture: p }) // optimistic, as the store does
    if (gate) await gate
    useProfilePictureStore.setState({ picture: useProfilePictureStore.getState().saved })
    return { ok: false }
  })
  beforeEach(() => {
    vi.clearAllMocks()
    useAuthStore.setState({ profile: { id: 'u1', display_name: 'Dula Hassan' } })
  })

  test('a failed Shuffle leaves the strip as it was', async () => {
    setStore({ setPicture: failing() })
    render(<PictureRow />)
    await userEvent.click(screen.getByRole('button', { name: 'Shuffle' }))
    await waitFor(() => expect(useProfilePictureStore.getState().setPicture).toHaveBeenCalled())
    expect(stripButtons()).toHaveLength(0)
    expect(screen.queryByRole('group', { name: 'Earlier' })).toBeNull()
  })

  test('a failed earlier-pick leaves the strip as it was', async () => {
    setStore()
    render(<PictureRow />)
    await userEvent.click(screen.getByRole('button', { name: 'Shuffle' }))
    await userEvent.click(screen.getByRole('button', { name: 'Shuffle' }))
    const current = useProfilePictureStore.getState().picture
    expect(stripButtons()).toHaveLength(2)
    useProfilePictureStore.setState({ saved: current, setPicture: failing() })
    await userEvent.click(stripButtons()[1])
    await waitFor(() => expect(useProfilePictureStore.getState().setPicture).toHaveBeenCalledWith(START))
    expect(useProfilePictureStore.getState().picture).toEqual(current)
    expect(stripButtons()).toHaveLength(2)
    // order restored: the next click on the second button still asks for START
    await userEvent.click(stripButtons()[1])
    expect(useProfilePictureStore.getState().setPicture).toHaveBeenLastCalledWith(START)
  })

  test('three quick shuffles sharing one failed save restore the strip from before the first', async () => {
    let release
    const gate = new Promise((r) => { release = r })
    setStore({ setPicture: failing(gate) })
    render(<PictureRow />)
    const btn = screen.getByRole('button', { name: 'Shuffle' })
    await userEvent.click(btn)
    await userEvent.click(btn)
    await userEvent.click(btn)
    expect(stripButtons().length).toBeGreaterThan(0)
    release()
    await waitFor(() => expect(stripButtons()).toHaveLength(0))
  })

  test('the current picture is never also in the strip', async () => {
    setStore({ setPicture: failing() })
    render(<PictureRow />)
    await userEvent.click(screen.getByRole('button', { name: 'Shuffle' }))
    await waitFor(() => expect(useProfilePictureStore.getState().setPicture).toHaveBeenCalled())
    expect(stripButtons()).toHaveLength(0)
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
