import { useMemo } from 'react'
import { format, isToday, parseISO } from 'date-fns'
import { ArrowRight, ArrowsLeftRight, CheckCircle, Eye, Hand, PencilSimple, Play, TestTube, X, XCircle } from '@phosphor-icons/react'

import Button from '../ui/Button'
import InlineNotice from '../ui/InlineNotice'
import Skeleton from '../ui/Skeleton'
import { INLINE_CODE } from '../ui/CodeBlock'
import { cn } from '../../utils/cn'
import { useAuthStore } from '../../store/authStore'
import { ACTIVITY_DAY_HEADING, activityDayKey, activityDayLabel } from '../../constants/activity'
import { timelineLine } from './agentTimelineLines'

const ICONS = { ArrowRight, ArrowsLeftRight, CheckCircle, Eye, Hand, PencilSimple, Play, TestTube, X, XCircle }

// The icon carries the line's meaning colour; the text stays primary.
const TONE = {
  danger: 'text-[var(--color-copper)]',
  warning: 'text-[var(--text-warning)]',
  success: 'text-[var(--accent-lime-text)]',
}

const MONO_NUM = 'font-mono text-caption tabular-nums'

// A line's text with its `code` part as inline code.
export function LineText({ text, code }) {
  const at = code ? text.indexOf(code) : -1
  if (at < 0) return text
  return (
    <>
      {text.slice(0, at)}
      <code className={INLINE_CODE}>{code}</code>
      {text.slice(at + code.length)}
    </>
  )
}

// A line's 16px icon in its meaning colour; `neutral` colours a line with
// no tone.
export function LineIcon({ line, neutral = 'text-[var(--text-secondary)]', className = '' }) {
  const Icon = ICONS[line.icon]
  return <Icon size={16} aria-hidden="true" className={cn(TONE[line.tone] || neutral, className)} />
}

// The first fetch in flight: three rows shaped like lines.
function TimelineSkeleton() {
  return (
    <ol aria-busy="true" aria-label="Loading" className="flex flex-col">
      {['w-3/5', 'w-2/5', 'w-3/5'].map((w, i) => (
        <li key={i} className="flex gap-3">
          <span className="w-11 shrink-0 pt-2"><Skeleton variant="line" className="w-11" /></span>
          <span className="w-4 shrink-0" />
          <span className="min-w-0 flex-1 pt-2 pb-4"><Skeleton variant="line" className={w} /></span>
        </li>
      ))}
    </ol>
  )
}

// A line's text; with `onOpenCard`, the card it names (the session panel)
// is a text button that opens that card.
function LineBody({ line, onOpenCard }) {
  if (!line.card || !onOpenCard || !line.cardId) return <LineText text={line.text} code={line.code} />
  const lead = line.text.slice(0, line.text.length - line.card.length)
  return (
    <>
      <LineText text={lead} code={line.code} />
      <button
        type="button"
        onClick={() => onOpenCard(line.cardId)}
        className="cursor-pointer text-left hover:underline focus-visible:outline-1 focus-visible:outline-[var(--fill-accent)] focus-visible:shadow-[var(--focus-halo)]"
      >
        {line.card}
      </button>
    </>
  )
}

function Lines({ lines, onOpenCard }) {
  return (
    <ol className="flex flex-col">
      {lines.map((line, i) => {
        const last = i === lines.length - 1
        return (
          <li key={line.id} className="flex gap-3">
            <span className={`w-11 shrink-0 pt-2 ${MONO_NUM} text-[var(--text-secondary)]`}>{line.at}</span>
            <span className="relative flex w-4 shrink-0 justify-center pt-2">
              <LineIcon line={line} className="relative" />
              {!last && <span aria-hidden="true" className="absolute top-7 -bottom-1 w-px bg-[var(--border-default)]" />}
            </span>
            <span className="min-w-0 flex-1 pt-1.5 pb-4 text-body text-[var(--text-primary)] break-words">
              <LineBody line={line} onOpenCard={onOpenCard} />
            </span>
          </li>
        )
      })}
    </ol>
  )
}

// What an agent did (DV2, owner's pick 2026-12-16): newest first, one line
// per `card_activity` row the timeline knows — time (mono), 16px icon on a
// connector line, the line. `showCard` names each row's card (the session
// panel); `onOpenCard(cardId)` makes that name open the card. Rows from
// before today are grouped under day headings, as in the activity dialog
// (owner's pick 2026-12-17); a list that is all today has none.
// `loading` (first fetch in flight) shows skeleton rows; `error` (the fetch
// failed) shows an error notice whose Try again calls `onRetry`. "Show
// more" is offered only when the caller passes `onMore`.
export default function AgentTimeline({
  rows, showCard = false, loading = false, error = false, onRetry, onMore, loadingMore = false, onOpenCard,
}) {
  const currentUserId = useAuthStore((s) => s.user?.id)

  const lines = useMemo(() => {
    const sorted = [...(rows || [])].sort((a, b) => (a.created_at < b.created_at ? 1 : a.created_at > b.created_at ? -1 : 0))
    return sorted.flatMap((row) => {
      const line = timelineLine(row, { currentUserId, cardTitle: showCard ? row.meta?.card_title : undefined })
      return line ? [{ ...line, id: row.id, cardId: row.card_id, createdAt: row.created_at, at: format(parseISO(row.created_at), 'HH:mm') }] : []
    })
  }, [rows, showCard, currentUserId])

  const days = useMemo(() => {
    if (lines.every((l) => isToday(parseISO(l.createdAt)))) return null
    const out = []
    for (const line of lines) {
      const key = activityDayKey(line.createdAt)
      if (out.at(-1)?.key !== key) out.push({ key, label: activityDayLabel(line.createdAt), lines: [] })
      out.at(-1).lines.push(line)
    }
    return out
  }, [lines])

  if (lines.length === 0 && error) {
    return (
      <InlineNotice
        variant="error"
        action={onRetry && <Button variant="secondary" size="sm" onClick={onRetry}>Try again</Button>}
      >
        Couldn’t load the activity.
      </InlineNotice>
    )
  }
  if (lines.length === 0 && loading) return <TimelineSkeleton />

  return (
    <div>
      {lines.length === 0 && !onMore && (
        <p className="text-body text-[var(--text-secondary)]">Nothing yet.</p>
      )}
      {days ? (
        days.map((d, i) => (
          <div key={d.key}>
            <div className={cn(ACTIVITY_DAY_HEADING, i === 0 && 'pt-0')}>{d.label}</div>
            <Lines lines={d.lines} onOpenCard={onOpenCard} />
          </div>
        ))
      ) : (
        <Lines lines={lines} onOpenCard={onOpenCard} />
      )}
      {onMore && (
        <Button variant="ghost" size="sm" className="-ml-2.5" loading={loadingMore} onClick={onMore}>
          Show more
        </Button>
      )}
    </div>
  )
}
