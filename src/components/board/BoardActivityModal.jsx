import { useEffect, useMemo, useState } from 'react'
import { format, isToday, isYesterday, parseISO } from 'date-fns'
import { Archive, ArrowCounterClockwise, ArrowRight, ArrowsLeftRight, CalendarDot, CheckCircle, CheckSquare, Copy, FileText, Flag, Hand, ListChecks, Paperclip, PencilSimple, Play, Plus, Tag, TestTube, Trash, User, X, XCircle } from '@phosphor-icons/react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import DynamicIcon from './DynamicIcon'
import { useBoardStore } from '../../store/boardStore'
import { ACTIVITY_GROUPS, VERB_PHRASES, PAGE_SIZE, activityDetail } from '../../constants/activity'
import { DIALOG_PANEL, DIALOG_TITLE } from '../../constants/dialogStyles'
import { ICON_BTN } from '../../constants/buttonStyles'

// Per-action icon (neutral color — the glyph alone carries the type).
const ACTION_VISUALS = {
  created: [Plus],
  duplicated: [Copy],
  moved: [ArrowsLeftRight],
  renamed: [PencilSimple],
  updated_priority: [Flag],
  updated_assignee: [User],
  updated_due_date: [CalendarDot],
  icon_changed: [PencilSimple],
  description_edited: [PencilSimple],
  checklist_added: [ListChecks],
  completed: [CheckCircle],
  reopened: [ArrowCounterClockwise],
  checklist_completed: [CheckSquare],
  deleted: [Trash],
  archived: [Archive],
  unarchived: [ArrowCounterClockwise],
  label_added: [Tag],
  label_removed: [Tag],
  attached: [Paperclip],
  // An agent's lines: the same glyphs as its timeline (agentTimelineLines).
  started: [Play],
  note: [ArrowRight],
  files: [PencilSimple],
  tests: [TestTube],
  asked: [Hand],
  dismissed: [X],
  failed: [XCircle],
  outcome: [CheckCircle],
}

function dayKey(iso) {
  return format(parseISO(iso), 'yyyy-MM-dd')
}

function dayLabel(iso) {
  const d = parseISO(iso)
  if (isToday(d)) return 'Today'
  if (isYesterday(d)) return 'Yesterday'
  const label = format(d, 'MMM d')
  return d.getFullYear() === new Date().getFullYear() ? label : `${label}, ${d.getFullYear()}`
}

// Activity feed — board-wide by default; pass `cardId` for the per-card
// scope (opened from the card detail's ⋯ menu). Card scope hides the card
// chip (every row is this card) and trims trailing prepositions from
// verbs ("changed icon of" → "changed icon"). Anatomy matches
// WorkspaceCreateModal (header + X, panel styling on an inner wrapper);
// rows are grouped by day; chips multi-select filter by action group.
export default function BoardActivityModal({ open = true, boardId, cardId = null, onClose }) {
  const cardScope = !!cardId
  const rowsForBoard = useBoardStore((s) => (cardScope ? s.cardActivityFeed[cardId] : s.boardActivity[boardId]))
  const rows = useMemo(() => rowsForBoard || [], [rowsForBoard])
  const fetchBoardActivity = useBoardStore((s) => s.fetchBoardActivity)
  const fetchCardActivity = useBoardStore((s) => s.fetchCardActivity)
  const fetchScoped = cardScope
    ? (opts) => fetchCardActivity(cardId, opts)
    : (opts) => fetchBoardActivity(boardId, opts)
  // Pre-feature rows (before the meta snapshot convention) have no
  // card_title — resolve live cards from the store so only rows whose
  // card is BOTH pre-feature AND deleted fall back to "a card".
  const storeCards = useBoardStore((s) => s.cards)
  const [activeGroups, setActiveGroups] = useState(() => new Set())
  const [hasMore, setHasMore] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)

  useEffect(() => {
    fetchScoped().then((n) => setHasMore(n === PAGE_SIZE))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boardId, cardId, fetchBoardActivity, fetchCardActivity])

  const toggleGroup = (key) => {
    setActiveGroups((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const actionToGroup = useMemo(() => {
    const m = {}
    ACTIVITY_GROUPS.forEach((g) => g.actions.forEach((a) => { m[a] = g.key }))
    return m
  }, [])

  const visible = useMemo(() => {
    if (activeGroups.size === 0) return rows
    return rows.filter((r) => activeGroups.has(actionToGroup[r.action]))
  }, [rows, activeGroups, actionToGroup])

  // Group by calendar day (yyyy-MM-dd), preserving desc order. Keying by the
  // raw date (not the display label) keeps distinct years from colliding —
  // two different Jan 5ths would otherwise share both a React key and a
  // visually ambiguous "Jan 5" header.
  const groups = useMemo(() => {
    const out = []
    let current = null
    visible.forEach((r) => {
      const key = dayKey(r.created_at)
      if (!current || current.key !== key) {
        current = { key, label: dayLabel(r.created_at), rows: [] }
        out.push(current)
      }
      current.rows.push(r)
    })
    return out
  }, [visible])

  const openCard = (row) => {
    if (!row.card_id) return
    window.dispatchEvent(new CustomEvent('kolumn:open-card', { detail: { cardId: row.card_id } }))
    onClose()
  }

  const loadMore = async () => {
    if (!rows.length) return
    setLoadingMore(true)
    const oldest = rows[rows.length - 1].created_at
    const n = await fetchScoped({ before: oldest })
    setHasMore(n === PAGE_SIZE)
    setLoadingMore(false)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      contentClassName="grid items-center justify-items-center overflow-y-auto subtle-scrollbar md:p-10 p-4"
    >
      <div className={`${DIALOG_PANEL} flex flex-col text-left p-6 max-sm:p-5 w-full max-w-lg`}>
        <div className="flex items-start justify-between">
          <h2 className={`${DIALOG_TITLE} flex w-full min-w-0 items-center break-words`}>
            {cardScope ? 'Card activity' : 'Activity'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className={`${ICON_BTN} -mr-1`}
          >
            <X />
          </button>
        </div>

        {/* Type filter chips — multi-select, empty = all. Kolumn's 28px
            soft-fill chips; a chip that's on is mauve-cream (owner's pick
            A2, 2026-12-09). */}
        <div className="flex items-center gap-1 flex-wrap mt-3 mb-2">
          {ACTIVITY_GROUPS.map((g) => (
            <Button
              key={g.key}
              variant="secondary"
              size="sm"
              onClick={() => toggleGroup(g.key)}
              aria-pressed={activeGroups.has(g.key)}
              className={activeGroups.has(g.key)
                ? 'bg-[var(--color-mauve-cream)] hover:bg-[var(--color-mauve-cream)] active:bg-[var(--color-mauve-cream)]'
                : undefined}
            >
              {g.label}
            </Button>
          ))}
        </div>

        <div className="max-h-[65vh] overflow-y-auto subtle-scrollbar overflow-x-hidden -mx-2 px-2">
          {groups.length === 0 && (
            <p className="py-10 text-center text-body text-[var(--text-muted)]">
              {rows.length === 0
                ? 'Nothing yet — activity shows up as your team works.'
                : 'No matching activity.'}
            </p>
          )}
          {groups.map((g) => (
            <div key={g.key}>
              <div className="pt-3 pb-1 font-mono text-micro uppercase tracking-wide text-[var(--text-secondary)]">
                {g.label}
              </div>
              {g.rows.map((row) => {
                const dead = !row.card_id
                const liveCard = row.card_id ? storeCards[row.card_id] : null
                const title = row.meta?.card_title || liveCard?.title || 'a card'
                const cardIcon = row.meta?.card_icon || liveCard?.icon || null
                const [ActionIcon] = ACTION_VISUALS[row.action] || [PencilSimple]
                return (
                  <div key={row.id} className="flex items-center gap-3 py-2 px-2 -mx-2 rounded-lg hover:bg-[var(--fill-ghost-hover)] transition-colors duration-[var(--dur-hover)] ease-hover">
                    {/* Type icon: secondary, like the verb beside it (owner's pick, 2026-12-09). */}
                    <span className="shrink-0 w-7 flex items-center justify-center text-[var(--text-secondary)]">
                      <ActionIcon size={16} />
                    </span>
                    <div className="flex-1 min-w-0 text-body leading-relaxed text-[var(--text-secondary)]">
                      <span className="font-medium text-[var(--text-primary)]">{row.actor_name}</span>{' '}
                      {cardScope
                        ? (VERB_PHRASES[row.action] || row.action).replace(/ (of|to|on)$/, '')
                        : (VERB_PHRASES[row.action] || row.action)}
                      {!cardScope && ' '}
                      {!cardScope && <button
                        type="button"
                        // A deleted card's chip greys out whole, icon included.
                        data-icon-exempt="disabled"
                        onClick={() => openCard(row)}
                        disabled={dead}
                        className={`inline-flex items-center gap-1 align-middle max-w-[220px] ${
                          dead
                            ? 'text-[var(--text-muted)] cursor-default'
                            : 'group/chip text-[var(--text-primary)] cursor-pointer'
                        }`}
                      >
                        <span className="shrink-0 inline-flex">
                          {cardIcon
                            ? <DynamicIcon name={cardIcon} className="w-3.5 h-3.5" />
                            : <FileText size={16} />}
                        </span>
                        <span className="truncate group-hover/chip:underline">{title}</span>
                      </button>}
                      {row.detail && (
                        <span className="text-[var(--text-muted)]"> {activityDetail(row)}</span>
                      )}
                    </div>
                    <span className="shrink-0 font-mono text-micro text-[var(--text-secondary)]">
                      {format(parseISO(row.created_at), 'HH:mm')}
                    </span>
                  </div>
                )
              })}
            </div>
          ))}
          {hasMore && (
            <button
              type="button"
              onClick={loadMore}
              disabled={loadingMore}
              className="w-full py-2 my-2 text-caption font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--fill-ghost-hover)] rounded-lg transition-colors duration-[var(--dur-hover)] ease-hover"
            >
              {loadingMore ? 'Loading…' : 'Show more'}
            </button>
          )}
        </div>
      </div>
    </Modal>
  )
}
