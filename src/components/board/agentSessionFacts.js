import { format, isSameDay, isValid, parseISO } from 'date-fns'
import { Eye, Hand, XCircle } from '@phosphor-icons/react'
import { activityState, STATE_WORD } from '../../store/agentSessions'
import { agentSeconds } from './agentCard'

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

// The glyph for a card that needs you: a failure (red), a check (eye) or a
// question (hand), both honey.
export function needsYouGlyph(card) {
  if (card.agent_failed) return { Icon: XCircle, className: 'text-[var(--text-danger)]' }
  return { Icon: card.agent_needs_you_kind === 'review' ? Eye : Hand, className: 'text-[var(--text-warning)]' }
}

// Minutes the agent has worked across the cards (at least 1 once it has
// started), 0 before any work.
export function agentMinutes(cards, now) {
  const secs = cards.reduce((sum, c) => sum + agentSeconds(c, now), 0)
  return secs > 0 ? Math.max(1, Math.ceil(secs / 60)) : 0
}
