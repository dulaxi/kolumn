import { useEffect, useMemo, useState } from 'react'
import { format, parseISO } from 'date-fns'
import { insertEntity } from '../../../lib/composerEntities'
import { useBoardStore } from '../../../store/boardStore'
import { useBoardSharingStore } from '../../../store/boardSharingStore'
import { memberName } from '../../../utils/members'

const EMPTY = []
const PER_GROUP = 5

// The "@query" being typed at the caret: an @ at the start or after
// whitespace, no whitespace since, and not inside a mention already placed.
export function mentionAt(text, caret, entities) {
  const m = /(^|\s)@([^\s@]*)$/.exec(text.slice(0, caret))
  if (!m) return null
  const start = m.index + m[1].length
  if (entities.some((e) => start >= e.start && start < e.end)) return null
  return { start, query: m[2] }
}

/**
 * The composer's @ mentions: cards, people and sections of this board,
 * filtered by what follows the @. State lives here; the bar's text and
 * entities stay in BoardComposer (`setBar` writes them). It claims the one
 * composer overlay ('mention') when an @ is being typed.
 */
export default function useMentions({ boardId, text, entities, caret, overlay, setOverlay, setBar }) {
  const cards = useBoardStore((s) => s.cards)
  const columns = useBoardStore((s) => s.columns)
  const members = useBoardSharingStore((s) => s.boardMembers[boardId]) || EMPTY
  // The member list is otherwise only fetched by the Share dialog; without
  // this, People stayed empty on a board whose Share dialog wasn't opened.
  // (Realtime keeps a loaded list current, so a cached one is used as is.)
  useEffect(() => {
    const sharing = useBoardSharingStore.getState()
    if (boardId && !sharing.boardMembers[boardId]) sharing.fetchBoardMembers(boardId)
  }, [boardId])
  const [active, setActive] = useState(0)
  const [dismissedAt, setDismissedAt] = useState(null)

  const hit = mentionAt(text, caret ?? text.length, entities)
  const query = hit ? hit.query : null

  const groups = useMemo(() => {
    if (query === null) return []
    const q = query.toLowerCase()
    const has = (s) => s.toLowerCase().includes(q)
    const colTitle = {}
    const cols = Object.values(columns).filter((c) => c.board_id === boardId).sort((a, b) => a.position - b.position)
    for (const c of cols) colTitle[c.id] = c.title
    const cardItems = Object.values(cards)
      .filter((c) => c.board_id === boardId && !c.archived && c.title && has(c.title))
      .sort((a, b) => a.title.localeCompare(b.title))
      .slice(0, PER_GROUP)
      .map((c) => ({
        kind: 'card', id: c.id, label: c.title,
        description: [colTitle[c.column_id], c.due_date && format(parseISO(c.due_date), 'MMM d')].filter(Boolean).join(' · '),
      }))
    const people = members
      .map((m) => ({ id: m.user_id, name: memberName(m) }))
      .filter((p) => p.name && has(p.name))
      .slice(0, PER_GROUP)
      .map((p) => ({ kind: 'person', id: p.id, label: `@${p.name}`, name: p.name }))
    const sections = cols.filter((c) => has(c.title)).slice(0, PER_GROUP)
      .map((c) => ({ kind: 'section', id: c.id, label: c.title }))
    return [
      { label: 'Cards', items: cardItems },
      { label: 'People', items: people },
      { label: 'Sections', items: sections },
    ].filter((g) => g.items.length)
  }, [query, cards, columns, members, boardId])

  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups])
  const open = overlay === 'mention' && hit !== null && dismissedAt !== hit.start && flat.length > 0
  const current = Math.min(active, Math.max(flat.length - 1, 0))

  // The caret or text changed: claim the overlay when an @ is at the caret
  // (unless it was dismissed with Escape), release it when none is.
  // `edited` is true for a text change, which reopens a dismissed list.
  const sync = (nextText, nextCaret, nextEntities, edited = false) => {
    const h = mentionAt(nextText, nextCaret, nextEntities)
    if (h && (edited || dismissedAt !== h.start)) setOverlay('mention')
    else setOverlay((o) => (o === 'mention' ? null : o))
  }

  const pick = (item) => {
    const next = insertEntity(text, entities, { start: hit.start, end: caret ?? text.length }, item)
    setBar(next.text, next.entities, next.caret)
    setOverlay(null)
  }

  const keys = (e) => {
    if (!open) return false
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      setActive((a) => (a + (e.key === 'ArrowDown' ? 1 : flat.length - 1)) % flat.length)
    } else if (e.key === 'Tab' || (e.key === 'Enter' && !e.shiftKey && !e.metaKey && !e.ctrlKey)) {
      pick(flat[current])
    } else if (e.key === 'Escape') {
      setDismissedAt(hit.start)
      setOverlay(null)
    } else {
      return false
    }
    e.preventDefault()
    return true
  }

  // The "@" button: an @ at the caret (after a space when needed), then open.
  const start = (pos) => {
    const at = Math.min(pos ?? text.length, text.length)
    const lead = at > 0 && !/\s/.test(text[at - 1]) ? ' ' : ''
    return { text: `${text.slice(0, at)}${lead}@${text.slice(at)}`, caret: at + lead.length + 1 }
  }

  return {
    open, groups, active: current, setActive, pick, keys, sync, start,
    edited: () => { setDismissedAt(null); setActive(0) },
    close: () => setOverlay((o) => (o === 'mention' ? null : o)),
  }
}
