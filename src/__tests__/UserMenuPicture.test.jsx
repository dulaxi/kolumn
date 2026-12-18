import { describe, it, expect, afterEach, beforeEach } from 'vitest'
import { render, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import UserMenu from '../components/layout/UserMenu'
import { useAuthStore } from '../store/authStore'
import { useProfilePictureStore } from '../store/profilePictureStore'

// The picture is an <svg viewBox="0 0 24 24"> inside ProfilePicture.
const pictureIn = (el) => el.querySelector('svg[viewBox="0 0 24 24"]')
const MINE = { style: '1d', seed: 3, colour: 'Lime' }

const renderMenu = (variant) =>
  render(<MemoryRouter><UserMenu variant={variant} /></MemoryRouter>)

afterEach(() => cleanup())
beforeEach(() => {
  useAuthStore.setState({ user: { id: 'u1' }, profile: { id: 'u1', display_name: 'Maya Lin', email: 'm@x.co' } })
  useProfilePictureStore.setState({ picture: null, loaded: false })
})

describe('UserMenu picture', () => {
  it('shows a neutral placeholder, not initials, while the picture is null', () => {
    const { container } = renderMenu('sidebar')
    expect(pictureIn(container)).toBeNull()
    expect(container.textContent).not.toMatch(/\bML\b/)
    expect(container.querySelector('svg')).not.toBeNull() // the User icon
  })

  it('draws the picture at 20px in the sidebar variant', () => {
    useProfilePictureStore.setState({ picture: MINE, loaded: true })
    const { container } = renderMenu('sidebar')
    expect(pictureIn(container).parentElement.style.width).toBe('20px')
  })

  it('draws the picture at 36px in the header variant', () => {
    useProfilePictureStore.setState({ picture: MINE, loaded: true })
    const { container } = renderMenu('header')
    expect(pictureIn(container).parentElement.style.width).toBe('36px')
  })
})
