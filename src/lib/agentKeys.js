// Personal agent keys: `kol_` + 43 base64url chars (256 bits). Only the SHA-256
// hex hash is stored; the mcp edge function hashes the presented key the same way
// (supabase/functions/mcp/auth.ts) — keep the two in step.

const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')

export async function hashAgentKey(key) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key))
  return toHex(digest)
}

export async function generateAgentKey() {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  const key = 'kol_' + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return { key, prefix: key.slice(0, 12), hash: await hashAgentKey(key) }
}

export function mcpUrl(supabaseUrl) {
  return `${supabaseUrl}/functions/v1/mcp`
}

export function setupSnippets(url, key) {
  return {
    claudeCode: `claude mcp add --transport http kolumn ${url} --header "Authorization: Bearer ${key}"`,
    codex: `[mcp_servers.kolumn]\nurl = "${url}"\nbearer_token_env_var = "KOLUMN_KEY"`,
    codexEnv: `export KOLUMN_KEY=${key}`,
    instruction: 'Track this work in Kolumn: start a session, plan cards, keep them updated, and flag any card that needs me.',
  }
}
