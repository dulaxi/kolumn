import { format, isSameDay, isValid, parseISO } from 'date-fns'
import { Eye, Hand, XCircle } from '@phosphor-icons/react'
import { activityState, STATE_WORD } from '../../store/agentSessions'

// What a session's cards add up to: the facts both the session panel (SV2)
// and the Agents page's opened row (SV3) show, so the two read alike.
// Pure: cards, columns and `now` in, values out.

// A clock time, with the day when it isn't today; null when the value isn't a
// date (agents write these times).
export function formatWhen(iso, now, clock) {
  const d = iso ? parseISO(iso) : null
  if (!d || !isValid(d)) return null
  return format(d, isSameDay(d, now) ? clock : `MMM d, ${clock}`)
}

// When a paused session says it resumes, "3:40 pm" (lowercase am/pm, as the
// owner's picks read); null when it isn't a date.
export const resumesText = (session, now) => formatWhen(session.resumes_at, now, 'h:mm aaa')

// The session's headline: "Paused · resumes 3:40 pm" while paused with a
// readable resume time, else its state word ("Paused", "Error", …).
export function sessionStatusText(session, now) {
  const state = activityState(session, now)
  const resumes = state === 'paused' ? resumesText(session, now) : null
  return resumes ? `Paused · resumes ${resumes}` : STATE_WORD[state]
}

// The live (not archived) cards on the given boards.
export function cardsOnBoards(boardIds, allCards) {
  const ids = new Set(boardIds)
  return Object.values(allCards || {}).filter((c) => ids.has(c.board_id) && !c.archived)
}

// Cards sitting in a column the agent marks done.
export const cardsDone = (cards, columns) => cards.filter((c) => columns[c.column_id]?.agent_role === 'done').length

const updatedAt = (card) => Date.parse(card.updated_at || 0) || 0

// Cards asking for the person: failed first (the red ring outranks the honey
// one), newest first within.
export function needsYouCards(cards) {
  return cards
    .filter((c) => c.agent_failed || c.agent_needs_you)
    .sort((a, b) => (!!b.agent_failed - !!a.agent_failed) || updatedAt(b) - updatedAt(a))
}

// When a card that needs you asked (or, failed, reported the failure), as
// HH:mm: its newest `asked` / `failed` row among the activity already loaded.
// Null when none is loaded or its time isn't a date.
export function needsYouAt(card, rows, now) {
  const action = card.agent_failed ? 'failed' : 'asked'
  let newest = null
  for (const r of rows || []) {
    if (r.card_id === card.id && r.action === action && (!newest || Date.parse(r.created_at) > Date.parse(newest.created_at))) newest = r
  }
  return newest ? formatWhen(newest.created_at, now, 'HH:mm') : null
}

// A needs-you row's second line: what it asked or why it failed, then when.
export const needsYouLine = (card, rows, now) => [card.agent_failed || card.agent_needs_you, needsYouAt(card, rows, now)]
  .filter(Boolean).join(' · ')

// The glyph for a card that needs you: a failure (red), a check (eye) or a
// question (hand), both honey.
export function needsYouGlyph(card) {
  if (card.agent_failed) return { Icon: XCircle, className: 'text-[var(--text-danger)]' }
  return { Icon: card.agent_needs_you_kind === 'review' ? Eye : Hand, className: 'text-[var(--text-warning)]' }
}

// While the session runs its time counts to now; paused, in error or waiting
// it stopped at its last write (resumes_at is in the future: never an end).
const COUNTS_TO_NOW = new Set(['working', 'quiet'])

// Minutes since the session started, rounded up (at least 1 once started; 0
// for an unreadable start): to ended_at when it has ended, else to now while
// it works, else to its last write. Cards worked side by side aren't counted
// twice, as adding up their times would.
export function sessionMinutes(session, now) {
  const start = Date.parse(session.started_at || session.created_at)
  if (!Number.isFinite(start)) return 0
  const ended = Date.parse(session.ended_at)
  const last = Date.parse(session.updated_at)
  const end = Number.isFinite(ended) ? ended
    : COUNTS_TO_NOW.has(activityState(session, now)) || !Number.isFinite(last) ? now
      : last
  return Math.max(1, Math.ceil(Math.max(0, end - start) / 60000))
}
