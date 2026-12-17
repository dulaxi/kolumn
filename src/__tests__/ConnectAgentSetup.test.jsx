import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import ConnectAgentSetup from '../components/agents/ConnectAgentSetup'
import AgentConnectPage from '../pages/AgentConnectPage'
import { HeaderSlotProvider } from '../components/layout/headerSlot'
import { useAgentStore } from '../store/agentStore'

vi.mock('../lib/env', () => ({ env: { supabaseUrl: 'https://x.supabase.co', supabaseAnonKey: 'anon' } }))

const KEY = 'kol_secretsecretsecret'
const WARN = 'Copy it below now. You won’t see it again once you leave this page.'
let createKey
beforeEach(() => {
  createKey = vi.fn().mockResolvedValue(KEY)
  useAgentStore.setState({ createKey, keys: {} })
})
afterEach(cleanup)

describe('ConnectAgentSetup', () => {
  it('shows three steps; the later two wait for a key', () => {
    render(<ConnectAgentSetup />)
    for (const name of ['Create a key', 'Add Kolumn to your agent', 'Tell your agent']) {
      expect(screen.getByRole('region', { name })).toBeTruthy()
    }
    expect(screen.getByLabelText('Name')).toHaveValue('My agent')
    expect(document.body.textContent).not.toContain('claude mcp add')
  })

  it('creates the key, then shows only the chosen tool and the sentence', async () => {
    render(<ConnectAgentSetup footer={<p>FOOT</p>} />)
    await userEvent.click(screen.getByRole('button', { name: 'Create key' }))
    expect(createKey).toHaveBeenCalledWith('My agent')
    expect(await screen.findByText(WARN)).toBeTruthy()
    expect(screen.getByText('Key “My agent” created')).toBeTruthy()
    expect(document.body.textContent).toContain('https://x.supabase.co/functions/v1/mcp')
    expect(document.body.textContent).toContain(KEY)
    expect(document.body.textContent).not.toContain(`export KOLUMN_KEY=${KEY}`)
    expect(screen.getAllByRole('button', { name: /copy/i }).length).toBe(2)
    expect(screen.getByText('FOOT')).toBeTruthy()

    await userEvent.click(screen.getByRole('tab', { name: 'Codex' }))
    expect(document.body.textContent).toContain(`export KOLUMN_KEY=${KEY}`)
    expect(document.body.textContent).not.toContain('claude mcp add')
    expect(screen.getByText('Add to ~/.codex/config.toml')).toBeTruthy()
  })

  it('keeps every place the key appears out of analytics and replays', async () => {
    render(<ConnectAgentSetup />)
    await userEvent.click(screen.getByRole('button', { name: 'Create key' }))
    await screen.findByText(WARN)
    for (const tab of ['Claude Code', 'Codex']) {
      await userEvent.click(screen.getByRole('tab', { name: tab }))
      const holders = [...document.body.querySelectorAll('*')].filter((el) => el.children.length === 0 && el.textContent.includes(KEY))
      expect(holders.length).toBeGreaterThan(0)
      for (const el of holders) {
        expect(el.closest('.ph-no-capture')).not.toBeNull()
        expect(el.closest('.sentry-mask')).not.toBeNull()
      }
    }
  })

  it('forgets the key when the page is left', async () => {
    const { unmount } = render(<ConnectAgentSetup />)
    await userEvent.click(screen.getByRole('button', { name: 'Create key' }))
    await screen.findByText(WARN)
    unmount()
    render(<ConnectAgentSetup />)
    expect(document.body.textContent).not.toContain(KEY)
    expect(screen.getByRole('button', { name: 'Create key' })).toBeTruthy()
    expect(JSON.stringify(useAgentStore.getState().keys)).not.toContain(KEY)
  })

  it('stays on the form when the key could not be created, and needs a name', async () => {
    createKey.mockResolvedValue(null)
    render(<ConnectAgentSetup />)
    await userEvent.click(screen.getByRole('button', { name: 'Create key' }))
    expect(screen.getByRole('button', { name: 'Create key' })).toBeTruthy()
    await userEvent.clear(screen.getByLabelText('Name'))
    expect(screen.getByRole('button', { name: 'Create key' })).toBeDisabled()
  })
})

describe('AgentConnectPage', () => {
  it('has a way back to Agents and the setup', () => {
    render(
      <MemoryRouter initialEntries={['/agents/connect']}>
        <HeaderSlotProvider><AgentConnectPage /></HeaderSlotProvider>
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: 'Agents' }).getAttribute('href')).toBe('/agents')
    expect(screen.getByRole('button', { name: 'Create key' })).toBeTruthy()
  })
})
