#!/usr/bin/env node
// Smoke test for the live MCP endpoint.
//   node scripts/mcp-smoke.mjs <mcp-url> <kol_key>
// Optional, for the checks that need the user's own data (set both):
//   KOLUMN_USER_TOKEN  the key owner's Supabase access token
//   SUPABASE_ANON_KEY  the project's anon key
// With them the script also checks the not-your-board guard and the removed
// Done column, and deletes every board it made. Secrets come only from
// arguments/env; nothing is printed or stored. SMOKE_KEEP=1 skips the cleanup.

const [url, key] = process.argv.slice(2)
if (!url || !key) {
  console.error('usage: node scripts/mcp-smoke.mjs <mcp-url> <kol_key>')
  process.exit(2)
}
const token = process.env.KOLUMN_USER_TOKEN
const anon = process.env.SUPABASE_ANON_KEY
const rest = token && anon ? new URL(url).origin + '/rest/v1' : null
const restHeaders = rest
  ? { apikey: anon, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
  : null

let failed = 0
const check = (name, ok, detail = '') => {
  if (!ok) failed++
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${!ok && detail ? `  -> ${detail}` : ''}`)
}

let nextId = 1
async function post(body, auth = key) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', ...(auth ? { Authorization: `Bearer ${auth}` } : {}) },
    body: JSON.stringify(body),
  })
  const text = await res.text()
  let json = null
  try { json = JSON.parse(text) } catch { /* not json */ }
  return { status: res.status, json, headers: res.headers }
}
const rpc = (method, params) => post({ jsonrpc: '2.0', id: nextId++, method, params })

// Calls a tool; returns { isError, text, data } where data is the parsed text if JSON.
async function tool(name, args) {
  const r = await rpc('tools/call', { name, arguments: args })
  const res = r.json?.result
  const text = res?.content?.[0]?.text ?? ''
  let data = null
  try { data = JSON.parse(text) } catch { /* plain message */ }
  return { isError: res?.isError === true, text, data, status: r.status }
}

async function restCall(method, path, body, prefer) {
  const res = await fetch(`${rest}/${path}`, { method, headers: { ...restHeaders, ...(prefer ? { Prefer: prefer } : {}) }, body: body ? JSON.stringify(body) : undefined })
  const text = await res.text()
  if (!res.ok) throw new Error(`REST ${method} ${path}: ${res.status} ${text.slice(0, 200)}`)
  return text ? JSON.parse(text) : null
}

const boardsToDelete = []
try {
  // --- protocol
  const init = await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'smoke', version: '0' } })
  check('initialize', init.status === 200 && init.json?.result?.serverInfo?.name === 'kolumn', JSON.stringify(init.json))

  const note = await post({ jsonrpc: '2.0', method: 'notifications/initialized' })
  check('notification answers 202', note.status === 202, String(note.status))

  const list = await rpc('tools/list')
  const names = (list.json?.result?.tools ?? []).map((t) => t.name).sort()
  const want = ['get_session', 'list_projects', 'plan_cards', 'set_status', 'start_session', 'update_card']
  check('tools/list has the 6 tools', JSON.stringify(names) === JSON.stringify(want), names.join(','))

  // --- the happy path
  const s = await tool('start_session', { title: 'Smoke test', tool: 'other', boards: [{ name: 'Smoke board' }] })
  const sessionId = s.data?.session_id
  const board = s.data?.boards?.[0]
  check('start_session makes one board', !s.isError && !!sessionId && s.data.boards.length === 1 && !!board?.columns?.done, s.text)
  if (board) boardsToDelete.push(board.id)
  if (!sessionId || !board) throw new Error('cannot continue without a session')

  const p = await tool('plan_cards', {
    session_id: sessionId,
    board_id: board.id,
    cards: [{ title: 'First card', checklist: ['step one'] }, { title: 'Second card' }],
  })
  check('plan_cards adds 2 cards', !p.isError && Array.isArray(p.data) && p.data.length === 2, p.text)
  const [c1, c2] = p.data ?? []
  if (!c1) throw new Error('cannot continue without cards')

  const doing = await tool('update_card', { card_id: c1.id, column: 'doing', note: 'Working on it' })
  check('update_card -> doing with a note', !doing.isError && doing.data?.column === 'doing' && doing.data?.note === 'Working on it', doing.text)

  const needs = await tool('update_card', { card_id: c1.id, needs_you: 'Please check this' })
  check('update_card needs_you', !needs.isError && needs.data?.needs_you === 'Please check this', needs.text)

  const got = await tool('get_session', { session_id: sessionId })
  const cards = got.data?.boards?.[0]?.columns?.flatMap((c) => c.cards.map((k) => ({ ...k, role: c.role }))) ?? []
  const k1 = cards.find((k) => k.id === c1.id)
  check('get_session shows the board and the flag', !got.isError && cards.length === 2 && k1?.role === 'doing' && k1?.needs_you === 'Please check this' && got.data?.waiting === true, got.text.slice(0, 300))

  const done = await tool('set_status', { session_id: sessionId, status: 'done' })
  check("set_status('done')", !done.isError && done.data?.status === 'done', done.text)

  // --- bad paths
  const rnd = await tool('update_card', { card_id: crypto.randomUUID(), column: 'doing' })
  check('random card id -> isError "Not found"', rnd.isError && rnd.text === 'Not found', rnd.text)

  const bad = await post({ jsonrpc: '2.0', id: 99, method: 'tools/list' }, 'kol_' + 'x'.repeat(43))
  check('bad key -> 401 + WWW-Authenticate', bad.status === 401 && /Bearer/.test(bad.headers.get('www-authenticate') ?? ''), String(bad.status))

  const none = await post({ jsonrpc: '2.0', id: 99, method: 'tools/list' }, null)
  check('no key -> 401', none.status === 401, String(none.status))

  const many = await tool('plan_cards', {
    session_id: sessionId,
    board_id: board.id,
    cards: Array.from({ length: 51 }, (_, i) => ({ title: `c${i}` })),
  })
  check('plan_cards with 51 cards -> isError naming cards', many.isError && /cards/.test(many.text), many.text)

  // --- checks that need the user's own data
  if (rest) {
    const userId = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).sub

    // (a) a card on one of the user's own non-session boards
    // Client-generated id, no RETURNING: the owner becomes a member via trigger after the insert.
    const own = { id: crypto.randomUUID() }
    await restCall('POST', 'boards', { id: own.id, name: 'Smoke own board', owner_id: userId }, 'return=minimal')
    boardsToDelete.push(own.id)
    const [col] = await restCall('POST', 'columns', { board_id: own.id, title: 'Col', position: 0 })
    const [ownCard] = await restCall('POST', 'cards', { board_id: own.id, column_id: col.id, position: 0, title: 'Mine', task_number: 1 })
    const foreign = await tool('update_card', { card_id: ownCard.id, column: 'doing' })
    check("update_card on the user's own non-session board -> Not found", foreign.isError && foreign.text === 'Not found', foreign.text)

    // (b) rename Done: still found by role; delete it: clear error
    const doneCol = board.columns.done
    await restCall('PATCH', `columns?id=eq.${doneCol}`, { title: 'Shipped' })
    const renamed = await tool('update_card', { card_id: c2.id, column: 'done' })
    check('renamed Done column still found -> move to done', !renamed.isError && renamed.data?.column === 'done', renamed.text)
    await restCall('DELETE', `columns?id=eq.${doneCol}`)
    const removed = await tool('update_card', { card_id: c1.id, column: 'done' })
    check('deleted Done column -> "The Done column was removed"', removed.isError && removed.text === 'The Done column was removed', removed.text)
  } else {
    console.log('SKIP  user-data checks (set KOLUMN_USER_TOKEN and SUPABASE_ANON_KEY)')
  }
} catch (e) {
  failed++
  console.log(`FAIL  smoke aborted  -> ${e.message}`)
} finally {
  if (rest && !process.env.SMOKE_KEEP) {
    for (const id of boardsToDelete) {
      try { await restCall('DELETE', `boards?id=eq.${id}`) } catch (e) { console.log(`WARN  cleanup of board ${id}: ${e.message}`) }
    }
    if (boardsToDelete.length) console.log(`cleanup: deleted ${boardsToDelete.length} boards`)
  }
}

console.log(failed ? `\n${failed} check(s) FAILED` : '\nall checks passed')
process.exit(failed ? 1 : 0)
