import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { render, screen, cleanup, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AgentKeysList from '../components/settings/AgentKeysList'
import { useAgentStore } from '../store/agentStore'

let fetchKeys, revokeKey
beforeEach(() => {
  fetchKeys = vi.fn(async () => true)
  revokeKey = vi.fn(async (id) => {
    useAgentStore.setState((s) => ({ keys: { ...s.keys, [id]: { ...s.keys[id], revoked_at: '2026-12-15T00:00:00Z' } } }))
  })
  useAgentStore.setState({
    fetchKeys,
    revokeKey,
    keys: {
      k1: { id: 'k1', name: 'Laptop', prefix: 'kol_abcd1234', created_at: '2026-12-01T00:00:00Z', last_used_at: null, revoked_at: null },
      k2: { id: 'k2', name: 'Desktop', prefix: 'kol_wxyz9876', created_at: '2026-12-02T00:00:00Z', last_used_at: '2026-12-10T09:00:00Z', revoked_at: null },
    },
  })
})
afterEach(cleanup)

describe('AgentKeysList', () => {
  it('fetches keys on mount and lists name, prefix and last used', async () => {
    render(<AgentKeysList />)
    expect(fetchKeys).toHaveBeenCalled()
    expect(await screen.findByText('Laptop')).toBeTruthy()
    expect(screen.getByText('kol_abcd1234…')).toBeTruthy()
    expect(screen.getByText('Never')).toBeTruthy()
    expect(screen.getByText(/Dec 10, 2026/)).toBeTruthy()
  })

  it('Revoke removes the row once the store confirms', async () => {
    render(<AgentKeysList />)
    await screen.findByText('Laptop')
    await userEvent.click(screen.getByRole('button', { name: 'Key actions for Laptop' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Revoke' }))
    expect(revokeKey).toHaveBeenCalledWith('k1')
    await waitFor(() => expect(screen.queryByText('Laptop')).toBeNull())
    expect(screen.getByText('Desktop')).toBeTruthy()
  })

  it('shows placeholders while loading, not the empty line', () => {
    fetchKeys.mockReturnValue(new Promise(() => {}))
    useAgentStore.setState({ keys: {} })
    const { container } = render(<AgentKeysList />)
    expect(screen.queryByText(/No agent keys yet/)).toBeNull()
    expect(container.querySelectorAll('.animate-skeleton').length).toBe(2)
  })

  it('a failed load says so, and Retry loads again', async () => {
    fetchKeys.mockResolvedValueOnce(false)
    useAgentStore.setState({ keys: {} })
    render(<AgentKeysList />)
    expect(await screen.findByText("Couldn't load your agent keys.")).toBeTruthy()
    expect(screen.queryByText(/No agent keys yet/)).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(fetchKeys).toHaveBeenCalledTimes(2)
    expect(await screen.findByText(/No agent keys yet/)).toBeTruthy()
  })
})
