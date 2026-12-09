import { describe, test, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import PresenceBar from '../components/board/PresenceBar'
import { usePresenceStore } from '../store/presenceStore'
import { useAuthStore } from '../store/authStore'

const people = ['Maya Chen', 'Jon Park', 'Ava Rossi', 'Me Myself']

beforeEach(() => {
  useAuthStore.setState({ profile: { id: 'me' } })
  usePresenceStore.setState({
    members: people.map((name, i) => ({ user_id: i === 3 ? 'me' : `u${i}`, name, color: null })),
  })
})

describe('PresenceBar', () => {
  test('shows a count of the others, not a stack of avatars', () => {
    render(<PresenceBar />)
    expect(screen.getByRole('button', { name: /3 here/ })).toBeInTheDocument()
    expect(screen.queryByText('Maya Chen')).toBeNull()
  })

  test('the count opens a list of who is here, without you', async () => {
    render(<PresenceBar />)
    await userEvent.click(screen.getByRole('button', { name: /3 here/ }))
    expect(screen.getByText('On this board now')).toBeInTheDocument()
    for (const n of ['Maya Chen', 'Jon Park', 'Ava Rossi']) expect(screen.getByText(n)).toBeInTheDocument()
    expect(screen.queryByText('Me Myself')).toBeNull()
  })

  test('renders nothing when you are alone', () => {
    usePresenceStore.setState({ members: [{ user_id: 'me', name: 'Me Myself' }] })
    const { container } = render(<PresenceBar />)
    expect(container).toBeEmptyDOMElement()
  })
})
