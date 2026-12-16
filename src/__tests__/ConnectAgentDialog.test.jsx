import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ConnectAgentDialog from '../components/agents/ConnectAgentDialog'
import { useAgentStore } from '../store/agentStore'

vi.mock('../lib/env', () => ({ env: { supabaseUrl: 'https://x.supabase.co', supabaseAnonKey: 'anon' } }))

const KEY = 'kol_secretsecretsecret'
let createKey
beforeEach(() => {
  createKey = vi.fn().mockResolvedValue(KEY)
  useAgentStore.setState({ createKey, keys: {} })
})
afterEach(cleanup)

describe('ConnectAgentDialog', () => {
  it('names the key, shows it once with four snippets and a warning, then Done', async () => {
    const onClose = vi.fn()
    render(<ConnectAgentDialog open onClose={onClose} />)
    expect(screen.getByLabelText('Key name')).toHaveValue('My agent')
    await userEvent.click(screen.getByRole('button', { name: 'Create key' }))
    expect(createKey).toHaveBeenCalledWith('My agent')
    expect(await screen.findByText("Copy this key now. You won't see it again.")).toBeTruthy()
    expect(screen.getAllByRole('button', { name: /copy/i }).length).toBe(4)
    expect(document.body.textContent).toContain('https://x.supabase.co/functions/v1/mcp')
    expect(document.body.textContent).toContain(KEY)
    expect(screen.getByText('Codex shell profile')).toBeTruthy()
    expect(document.body.textContent).toContain(`export KOLUMN_KEY=${KEY}`)
    await userEvent.click(screen.getByRole('button', { name: 'Done' }))
    expect(onClose).toHaveBeenCalled()
  })

  it('keeps every place the key appears out of analytics and replays', async () => {
    render(<ConnectAgentDialog open onClose={() => {}} />)
    await userEvent.click(screen.getByRole('button', { name: 'Create key' }))
    await screen.findByText("Copy this key now. You won't see it again.")
    const holders = [...document.body.querySelectorAll('*')].filter((el) => el.children.length === 0 && el.textContent.includes(KEY))
    expect(holders.length).toBeGreaterThan(0)
    for (const el of holders) {
      expect(el.closest('.ph-no-capture')).not.toBeNull()
      expect(el.closest('.sentry-mask')).not.toBeNull()
    }
  })

  it('never shows the key again after closing and reopening', async () => {
    const { rerender } = render(<ConnectAgentDialog open onClose={() => {}} />)
    await userEvent.click(screen.getByRole('button', { name: 'Create key' }))
    await screen.findByText("Copy this key now. You won't see it again.")
    rerender(<ConnectAgentDialog open={false} onClose={() => {}} />)
    rerender(<ConnectAgentDialog open onClose={() => {}} />)
    expect(document.body.textContent).not.toContain(KEY)
    expect(screen.getByRole('button', { name: 'Create key' })).toBeTruthy()
    expect(JSON.stringify(useAgentStore.getState().keys)).not.toContain(KEY)
  })

  it('stays on the form when the key could not be created', async () => {
    createKey.mockResolvedValue(null)
    render(<ConnectAgentDialog open onClose={() => {}} />)
    await userEvent.click(screen.getByRole('button', { name: 'Create key' }))
    expect(screen.getByRole('button', { name: 'Create key' })).toBeTruthy()
  })
})
