// What an agent's card shows, as pure functions of the card row (snake_case,
// as stored). No store, no network.

export const KIND_ICON = {
  code: 'Code', bug: 'Bug', design: 'PaintBrush', tests: 'TestTube',
  docs: 'FileText', research: 'MagnifyingGlass', config: 'Wrench', deploy: 'RocketLaunch',
}

// Same rule as the edge function's labels.ts.
export const isPathLabel = (text) => text.includes('/') || text.includes('.')

// Seconds the card has been worked on: banked time plus the open stretch.
export function agentSeconds(card, now = Date.now()) {
  const since = card.agent_doing_since ? Date.parse(card.agent_doing_since) : null
  const open = since ? Math.max(0, Math.floor((now - since) / 1000)) : 0
  return (card.agent_work_seconds || 0) + open
}

const minutes = (secs) => Math.max(1, Math.ceil(secs / 60))

export function timeChip(card, role, live, now = Date.now()) {
  const secs = agentSeconds(card, now)
  if (role === 'todo') {
    return card.agent_estimate_min ? { icon: 'Clock', text: `~${card.agent_estimate_min} min`, mono: false } : null
  }
  if (role === 'doing' && live) {
    const mm = Math.floor(secs / 60)
    const ss = String(secs % 60).padStart(2, '0')
    return { icon: 'Timer', text: `${String(mm).padStart(2, '0')}:${ss}`, mono: true }
  }
  if ((role === 'doing' || role === 'done') && secs > 0) {
    return { icon: 'Timer', text: `${minutes(secs)} min`, mono: false }
  }
  return null
}

export function testsChip(card, role) {
  const t = card.agent_tests
  if (t && t.failed > 0) return { tone: 'fail', text: `${t.failed} failing` }
  if (t) return { tone: 'pass', text: `${t.passed || 0}/${(t.passed || 0) + (t.failed || 0)}` }
  if (role === 'done' && Array.isArray(card.agent_files) && card.agent_files.length > 0) {
    return { tone: 'none', text: 'No tests' }
  }
  return null
}

export function receipt(card) {
  const files = Array.isArray(card.agent_files) ? card.agent_files : []
  const links = card.agent_links || {}
  if (!files.length && !links.pr && !links.commit) return null
  const out = {
    files: files.length,
    added: files.reduce((n, f) => n + (f.added || 0), 0),
    removed: files.reduce((n, f) => n + (f.removed || 0), 0),
  }
  if (links.pr) out.pr = links.pr.number
  if (links.commit) out.commit = links.commit.sha
  return out
}

export const ringFor = (card) => (card.agent_failed ? 'failed' : card.agent_needs_you ? 'needs-you' : null)
