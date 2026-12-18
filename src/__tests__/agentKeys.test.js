import { describe, it, expect } from 'vitest'
import { generateAgentKey, hashAgentKey, mcpUrl, setupSnippets } from '../lib/agentKeys'

describe('agentKeys', () => {
  it('hashes to the shared SHA-256 hex', async () => {
    expect(await hashAgentKey('kol_test')).toBe('7f97a7d3dc9c72772558c944822d7e0eb113bb2a3f37d9e7a5206566ae9d385f')
  })

  it('generates a well-formed key with matching prefix and hash', async () => {
    const { key, prefix, hash } = await generateAgentKey()
    expect(key).toMatch(/^kol_[A-Za-z0-9_-]{43}$/)
    expect(prefix).toBe(key.slice(0, 12))
    expect(hash).toBe(await hashAgentKey(key))
    const other = await generateAgentKey()
    expect(other.key).not.toBe(key)
  })

  it('builds the mcp url', () => {
    expect(mcpUrl('https://x.supabase.co')).toBe('https://x.supabase.co/functions/v1/mcp')
  })

  it('builds setup snippets', () => {
    const url = 'https://x.supabase.co/functions/v1/mcp'
    const s = setupSnippets(url, 'kol_K')
    expect(s.claudeCode).toBe(`claude mcp add --transport http kolumn ${url} --header "Authorization: Bearer kol_K"`)
    expect(s.codex).toBe(`[mcp_servers.kolumn]\nurl = "${url}"\nbearer_token_env_var = "KOLUMN_KEY"`)
    expect(s.codexEnv).toBe('export KOLUMN_KEY=kol_K')
    expect(s.instruction).toBe('Track this work in Kolumn: start a session, plan cards, keep them updated, and flag any card that needs me.')
  })
})
