import { describe, it, expect, afterEach, beforeEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import PersonAvatar from '../components/PersonAvatar'
import CardVisual from '../components/board/CardVisual'
import { isSelf } from '../utils/isSelf'
import { useAuthStore } from '../store/authStore'
import { useProfilePictureStore } from '../store/profilePictureStore'

// The drawing is an <svg viewBox="0 0 24 24"> inside ProfilePicture; initials
// are text. A picture is how you see yourself; teammates see initials.
const pictureIn = (el) => el.querySelector('svg[viewBox="0 0 24 24"]')
const MINE = { style: '1d', seed: 3, colour: 'Lime' }
const ME = { id: 'me-id', display_name: 'Maya Lin' }

afterEach(() => cleanup())
beforeEach(() => {
  useAuthStore.setState({ user: { id: ME.id }, profile: ME })
  useProfilePictureStore.setState({ picture: MINE, loaded: true })
})

describe('isSelf', () => {
  it('matches by id when the entry has one', () => {
    expect(isSelf({ id: 'me-id', name: 'Someone else' }, ME)).toBe(true)
    expect(isSelf({ id: 'other', name: 'Maya Lin' }, ME)).toBe(false)
  })
  it('falls back to a trimmed, case-insensitive name match', () => {
    expect(isSelf({ name: '  maya lin ' }, ME)).toBe(true)
    expect(isSelf({ id: null, name: 'Maya' }, ME)).toBe(false)
  })
  it('is false without a profile or a name', () => {
    expect(isSelf({ name: 'Maya Lin' }, null)).toBe(false)
    expect(isSelf({ name: '' }, { id: 'x', display_name: '' })).toBe(false)
    expect(isSelf({}, ME)).toBe(false)
  })
})

describe('PersonAvatar', () => {
  it('shows me my picture, at the Avatar size in px', () => {
    const { container } = render(<PersonAvatar name="Maya Lin" id="me-id" size="lg" />)
    expect(pictureIn(container)).not.toBeNull()
    expect(container.firstChild.style.width).toBe('32px')
    expect(screen.queryByText('ml')).toBeNull()
  })

  it('matches me by name when there is no id', () => {
    const { container } = render(<PersonAvatar name="maya lin" size="xs" />)
    expect(pictureIn(container)).not.toBeNull()
    expect(container.firstChild.style.width).toBe('16px')
  })

  it('shows a teammate with my initial their initials', () => {
    const { container } = render(<PersonAvatar name="Mark Lee" id="mark-id" />)
    expect(pictureIn(container)).toBeNull()
    expect(screen.getByText('ml')).toBeInTheDocument()
  })

  it('shows me initials while my picture has not loaded', () => {
    useProfilePictureStore.setState({ picture: null, loaded: false })
    const { container } = render(<PersonAvatar name="Maya Lin" id="me-id" />)
    expect(pictureIn(container)).toBeNull()
    expect(screen.getByText('ml')).toBeInTheDocument()
  })

  it('shows me initials, not an empty circle, for a picture it cannot draw', () => {
    useProfilePictureStore.setState({ picture: { style: 'nope', seed: 3, colour: 'Lime' } })
    const { container } = render(<PersonAvatar name="Maya Lin" id="me-id" />)
    expect(pictureIn(container)).toBeNull()
    expect(screen.getByText('ml')).toBeInTheDocument()
  })
})

describe('CardVisual assignees', () => {
  const card = { id: 'c1', title: 'Ship it', completed: false, labels: [], checklist: [], assignees: ['Maya Lin', 'Mark Lee'], assignee_refs: [{ name: 'Maya Lin', id: 'me-id' }, { name: 'Mark Lee', id: 'mark-id' }] }

  it('draws my picture when handed one, initials for the teammate', () => {
    const { container } = render(<CardVisual card={card} profile={ME} picture={MINE} />)
    const row = screen.getByText(/^Assigned to/).nextElementSibling
    expect(pictureIn(row)).not.toBeNull()
    expect(row.textContent).toBe('ml')
    expect(container.querySelectorAll('svg[viewBox="0 0 24 24"]')).toHaveLength(1)
  })

  it('without a picture (marketing pages) everyone is initials', () => {
    render(<CardVisual card={card} profile={ME} />)
    const row = screen.getByText(/^Assigned to/).nextElementSibling
    expect(pictureIn(row)).toBeNull()
    expect(row.textContent).toBe('mlml')
  })

  it('an undrawable picture falls back to initials', () => {
    render(<CardVisual card={card} profile={ME} picture={{ style: 'nope', seed: 1, colour: 'Lime' }} />)
    const row = screen.getByText(/^Assigned to/).nextElementSibling
    expect(pictureIn(row)).toBeNull()
    expect(row.textContent).toBe('mlml')
  })

  it('a ghost moved by me shows my picture; by a teammate, initials', () => {
    const ghostCard = { id: 'c2', title: 'Moved', completed: false, labels: [], checklist: [] }
    const { container } = render(<CardVisual card={ghostCard} profile={ME} picture={MINE} ghost={{ moverName: 'Maya Lin', moverId: 'me-id', when: 'now' }} />)
    expect(pictureIn(container)).not.toBeNull()
    cleanup()
    const other = render(<CardVisual card={ghostCard} profile={ME} picture={MINE} ghost={{ moverName: 'Mark Lee', moverId: 'mark-id', when: 'now' }} />)
    expect(pictureIn(other.container)).toBeNull()
  })
})
