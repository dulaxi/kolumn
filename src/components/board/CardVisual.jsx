import { useState } from 'react'

import {
  CalendarDot, CalendarX, CheckCircle, CheckSquare, Circle, Clock, Eye, FileText, Files, Flag, GitCommit,
  GitPullRequest, Hand, MinusCircle, Prohibit, Timer, X, XCircle,
} from '@phosphor-icons/react'
import DynamicIcon from './DynamicIcon'
import { KIND_ICON, isPathLabel, receipt as agentReceipt, ringFor, testsChip, timeChip } from './agentCard'
import LetterWave from '../ui/LetterWave'
import { LABEL_OUTLINE } from '../../utils/formatting'
import { formatDueDateLabel, dueDateOutlineClass, dueDateStatus, parseDueDate } from '../../utils/dateUtils'
import Avatar from '../ui/Avatar'
import Button from '../ui/Button'
import Tooltip from '../ui/Tooltip'
import { resolveProfileColor, COLOR_DOT_CLASSES } from '../../constants/colors'
import { CARD_CHIP } from '../../constants/buttonStyles'

// Pure presentational shell for a kanban card — the product's actual card
// face, rendered from props alone. No store reads, no Supabase, nothing
// that touches the network or the browser at module scope, so this is safe
// to import from a Node-prerendered marketing page (see CardCard.jsx's
// wrapper — `Card.jsx` — for why that split exists).
//
// `card` carries the same fields the DB row does (title, description,
// priority, due_date, checklist, completed, icon, assignees, assignee_name,
// assignee_refs, board_id) — everything else the visual needs (resolved
// labels, presence, viewer's own profile, settings, interaction callbacks)
// arrives as separate props, because those come from stores in the app and
// from static content on marketing pages.
// The composer's marks (--border-mark: Kolumn understood / acting) sit on top
// of the selected look: a blue dashed or solid outline over the mauve fill,
// never instead of it. Outlines don't reflow the card or touch its shadow.
// Every mark is the card focus ring's 2px inset 2px (owner, 2026-12-12), so
// an answer card and a focused card look alike by choice (DESIGN.md §6).
const MARK_CLASSES = {
  preview: 'outline-2 outline-dashed outline-[var(--border-mark)] -outline-offset-2',
  working: 'outline-2 outline-[var(--border-mark)] -outline-offset-2 opacity-75',
  answer: 'outline-2 outline-[var(--border-mark)] -outline-offset-2',
}

// A card an agent flagged for you (DESIGN.md Agent sessions, option A): the
// composer-mark ring in honey, no opacity change. It outranks every other
// mark, the working one included: the flag is what calls the person.
const NEEDS_YOU_CLASSES = 'outline-2 outline-[var(--text-warning)] -outline-offset-2'
// An agent card that failed (States S4, owner's pick): the same ring in red.
// It outranks the honey one; the question line still shows under it.
const FAILED_CLASSES = 'outline-2 outline-[var(--text-danger)] -outline-offset-2'

// What a screen reader hears for a picked card and for each mark, which the
// face shows only as a fill or an outline (audit A23, owner 2026-12-13).
const MARK_SPOKEN = {
  preview: "Kolumn's preview",
  working: 'Kolumn is working on it',
  answer: "in Kolumn's answer",
}

export default function CardVisual({
  card,
  onClick,
  onContextMenu,
  onComplete,
  isSelected,
  iconOverride,
  ghost,
  mark,
  // Agent sessions (the B2 face, owner's pick; DESIGN.md Agent sessions).
  // `agent`: the card is on a session board. `agentRole`: its column's role ('todo' /
  // 'doing' / 'done', or null). `agentLive`: the session is working on this
  // very card now — the note runs the letter wave and the clock reads mm:ss.
  // `now` (ms) is the time the clock reads, ticked by the caller while live.
  // `onDismissNeedsYou(cardId)` clears the flag. All arrive as props because
  // this file must stay store-free. With `agent` false none of it applies.
  agent = false,
  agentRole = null,
  agentLive = false,
  now,
  onDismissNeedsYou,
  labels,
  profile,
  watchers = [],
  font,
  labelStyle,
  toggleLabelStyle,
  iconStyle,
  toggleIconStyle,
  onToggleChecklistItem,
  ghostArmed,
  // The card is a <div>, never a <button>: it holds its own buttons
  // (complete toggle, checklist chip and rows), and a button inside a button
  // is invalid HTML — screen readers and keyboards misbehave, and a
  // prerendered page hydrates wrong. Opening the card is a separate
  // full-size button laid first, under the content (the "stretched button"
  // pattern); every control that must stay clickable is `relative`, which
  // paints it above that button. Marketing call sites pass
  // `interactive={false}` to leave the open button out.
  interactive = true,
  // Opt-in, marketing-only (same reason `interactive` exists): renders the
  // due-date chip from a literal string instead of a real date.
  //
  // A static marketing board cannot carry a real `due_date`. Every date
  // helper here is relative to now, so a hardcoded date renders copper and
  // "overdue" a few months after it ships, and a date computed at render
  // time differs between the build-time prerender and the browser, which is
  // a hydration mismatch. The chip is part of an illustration, so it gets
  // illustration text — evergreen ("Fri", "Next Tue"), never an absolute
  // date. The landing page's AI demo already treats due dates this way.
  //
  // Styled with the no-urgency branch of dueDateOutlineClass, because
  // without a real date there is no urgency to claim.
  dueDateLabel,
  // The board's sortable card passes dnd-kit's activator ref + attributes
  // here: the open button is the keyboard drag handle.
  dragHandle,
}) {
  const { title, description, priority, due_date: dueDate, checklist, completed, icon } = card
  // Multi-assignee: prefer new `assignees` array; fall back to legacy single name
  const assignees = (card.assignees && card.assignees.length)
    ? card.assignees
    : (card.assignee_name ? [card.assignee_name] : [])
  const displayIcon = iconOverride || (agent && KIND_ICON[card.agent_kind]) || icon
  const agentDoing = agent && agentRole === 'doing'
  const agentNote = (agentDoing && card.agent_note) || null
  // Done: the outcome takes the description's place, in primary text.
  const agentOutcome = (agent && agentRole === 'done' && card.agent_outcome) || null
  const needsYou = card.agent_needs_you || null
  const failed = agent && ringFor(card) === 'failed'
  // The composer's `working` mark (blue, faded) never reaches an agent card:
  // the agent's own state is the card's. Its other marks may.
  const shownMark = agent && mark === 'working' ? null : mark
  // One ring at a time: failed, else the flag, else the composer's own mark.
  // It sits on the root, so it wraps the footnotes too.
  const ringClasses = failed ? FAILED_CLASSES : needsYou ? NEEDS_YOU_CLASSES : shownMark ? (MARK_CLASSES[shownMark] ?? '') : null
  const dismissable = needsYou || failed
  const spoken = [
    isSelected && 'selected',
    shownMark && MARK_SPOKEN[shownMark],
    !shownMark && agentLive && 'agent is working on it',
    // The ring has no line of its own, so its reason is in the name.
    failed && `failed: ${card.agent_failed}`,
    // Blocked's reason is otherwise only in a hover tooltip.
    agent && card.agent_blocked && `blocked: ${card.agent_blocked}`,
    needsYou && 'needs you',
  ].filter(Boolean)
  // B2's chips, in order tests, Blocked, time, then steps; null when the
  // agent has said nothing.
  const time = agent ? timeChip(card, agentRole, agentLive, now ?? Date.now()) : null
  const tests = agent ? testsChip(card, agentRole) : null
  const blocked = (agent && card.agent_blocked) || null
  // The receipt only on a card that changed files (a PR or commit alone isn't one).
  const receiptData = agent ? agentReceipt(card) : null
  const work = receiptData?.files > 0 ? receiptData : null
  const [checklistOpen, setChecklistOpen] = useState(false)

  const checkedCount = checklist?.filter((item) => item.done).length || 0
  const totalCount = checklist?.length || 0
  const hasChecklist = totalCount > 0

  const toggleCheckItem = (target) => {
    // Reconcile by item identity (id when present, else object reference) so a
    // reorder or concurrent edit can't flip the wrong row by stale index.
    const updated = checklist.map((item) =>
      (item.id ? item.id === target.id : item === target) ? { ...item, done: !item.done } : item
    )
    onToggleChecklistItem(updated)
  }
  const dueDateObj = dueDate ? parseDueDate(dueDate) : null
  // The doing card's line is the agent's note, in place of the description.
  const hasDescription = !agentNote && description && description.trim().length > 0
  // Agent cards carry no assignee circle (owner's pick, idea 2).
  const hasAssignee = !agent && assignees.length > 0
  // On an agent card the chip row is the agent's own: no priority or date.
  const showHigh = !agent && priority === 'high' && !completed
  const showDue = !agent && (dueDateObj || dueDateLabel)

  const fontStyle = font === 'jetbrains-mono'
    ? { fontFamily: 'var(--font-mono)' }
    : undefined

  // The ghost placeholder itself always sits on the card surface (so it pops
  // against the armed board's page-coloured real cards). Otherwise ghost mode
  // swaps the two surface tokens for un-selected cards.
  const unselectedClasses = ghost
    ? 'bg-[var(--surface-card)] border-[var(--color-mist)]'
    : ghostArmed
      ? 'bg-[var(--surface-page)] border-[var(--color-mist)] hover:bg-[var(--surface-card)] hover:shadow-none hover:border-[var(--ink-soft)]'
      : 'bg-[var(--surface-card)] border-[var(--color-mist)] hover:bg-[var(--surface-page)] hover:shadow-none hover:border-[var(--ink-soft)]'

  // Controls above the open button. Positioned siblings paint in DOM order,
  // so `relative` alone lifts them over it — no z-index needed.
  const ABOVE = 'relative'
  // The card's bottom part, as blocks. On an agent card the chips, the
  // open checklist and the agent lines (the note, what needs you) stack in
  // one block 8px apart (the owner's B2 look, without a negative margin;
  // owner's pick 2026-12-17); the block sits 12px below the title. Live,
  // the note runs the ink letter wave resting at 75% (screen readers get
  // the plain text); otherwise it is a plain secondary line.
  const metaRow = (showHigh || showDue || time || tests || blocked || hasChecklist || hasAssignee || watchers.length > 0) && (
        <div className="flex items-center justify-between text-caption text-[var(--text-muted)]">
          {/* An agent card's chips wrap to a second line rather than run
              past the card's edge (four chips need ~284px of a 260px row). */}
          <div className={agent ? 'flex flex-wrap items-center gap-1 min-w-0' : 'flex items-center gap-1'}>
            {/* Agent chips (B2): tests, Blocked, time; steps is the checklist
                chip below. Clock = an estimate, Timer = running or taken. */}
            {tests && (
              <span className={CARD_CHIP}>
                {tests.tone === 'fail' && <XCircle size={16} weight="fill" className="shrink-0 text-[var(--color-copper)]" />}
                {tests.tone === 'pass' && <CheckCircle size={16} weight="fill" className="shrink-0 text-[var(--accent-lime-text)]" />}
                {tests.tone === 'none' && <MinusCircle size={16} weight="regular" className="shrink-0" />}
                {tests.text}
              </span>
            )}
            {blocked && (
              <Tooltip content={blocked}>
                <span className={`${ABOVE} ${CARD_CHIP}`}>
                  <Prohibit size={16} weight="regular" className="shrink-0" />
                  Blocked
                  <span className="sr-only">{`: ${blocked}`}</span>
                </span>
              </Tooltip>
            )}
            {time && (
              <span className={CARD_CHIP}>
                {time.icon === 'Clock'
                  ? <Clock size={16} weight="regular" className="shrink-0" />
                  : <Timer size={16} weight="regular" className="shrink-0" />}
                {time.mono ? <span className="font-mono tabular-nums">{time.text}</span> : time.text}
              </span>
            )}
            {/* Only high priority earns a chip; the flag carries its hue, as
                the card dialog's priority chip does. */}
            {showHigh && (
              <span className={CARD_CHIP}>
                <Flag size={16} weight="fill" className="shrink-0 text-[var(--color-copper)]" />
                High
              </span>
            )}
            {showDue && (
              <span className={CARD_CHIP}>
                {/* The icon carries the overdue / today / later hue; overdue
                    also gets its own glyph (a crossed calendar) and both
                    states are in words for screen readers (audit A6). */}
                {(() => {
                  const status = dueDateStatus(dueDateObj)
                  const Icon = status === 'overdue' ? CalendarX : CalendarDot
                  return (
                    <>
                      <Icon size={16} weight="regular" className={`shrink-0 ${dueDateOutlineClass(dueDateObj)}`} />
                      {status && <span className="sr-only">{status === 'overdue' ? 'Overdue:' : 'Due today:'}</span>}
                    </>
                  )
                })()}
                {dueDateObj ? formatDueDateLabel(dueDateObj) : dueDateLabel}
              </span>
            )}

            {hasChecklist && (() => {
              const iconHue = checkedCount === totalCount ? 'text-[var(--accent-lime-text)]' : ''
              return (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setChecklistOpen(!checklistOpen)
                  }}
                  aria-label={`Checklist ${checkedCount} of ${totalCount}`}
                  className={`${ABOVE} ${CARD_CHIP} tabular-nums hover:bg-[var(--fill-secondary-hover)] transition-colors duration-[var(--dur-hover)] ease-hover cursor-pointer`}
                >
                  <CheckSquare size={16} weight="regular" className={`shrink-0 ${iconHue}`} />
                  {checkedCount}/{totalCount}
                </button>
              )
            })()}
          </div>

          <div className="flex items-center gap-1.5">
          {hasAssignee && (() => {
            const isMeName = (n) => profile?.display_name && n.trim().toLowerCase() === profile.display_name.trim().toLowerCase()
            const { style: profileStyle, fallbackClass: profileFallback } = resolveProfileColor(profile?.color)
            // Identity comes from the per-entry ref id when present (rename- and
            // namesake-proof); fall back to name match for un-refed/legacy rows.
            const entries = (card.assignee_refs && card.assignee_refs.length)
              ? card.assignee_refs
              : assignees.map((name) => ({ name, id: null }))
            const isMeEntry = (e) => (e.id ? e.id === profile?.id : isMeName(e.name))
            const maxVisible = 3
            const visible = entries.slice(0, maxVisible)
            const overflow = Math.max(0, entries.length - maxVisible)
            return (
              <Tooltip content={entries.map((e) => e.name).join(', ')}>
                <span className={`${ABOVE} flex`}>
                  {/* The avatars only show initials; a screen reader gets the
                      names (audit A20, owner 2026-12-13). */}
                  <span className="sr-only">{`Assigned to ${entries.map((e) => e.name).join(', ')}`}</span>
                  <span aria-hidden="true" className="flex -space-x-1.5">
                  {visible.map((e, i) => {
                    const isMe = isMeEntry(e)
                    return isMe && profile?.icon ? (
                      <span
                        key={e.id || `${e.name}-${i}`}
                        className={`w-5 h-5 rounded-full shrink-0 flex items-center justify-center ring-2 ring-[var(--surface-card)] ${profileFallback}`}
                        style={profileStyle}
                      >
                        <DynamicIcon name={profile.icon} className="w-3 h-3" />
                      </span>
                    ) : (
                      <Avatar key={e.id || `${e.name}-${i}`} name={e.name} size="sm" ringed className="text-[10px]" />
                    )
                  })}
                  {overflow > 0 && (
                    <span className="w-5 h-5 rounded-full shrink-0 flex items-center justify-center ring-2 ring-[var(--surface-card)] bg-[var(--surface-hover)] text-[9px] font-medium text-[var(--text-secondary)]">
                      +{overflow}
                    </span>
                  )}
                  </span>
                </span>
              </Tooltip>
            )
          })()}
          {watchers.length > 0 && (
            <Tooltip content={`${watchers.map((w) => w.name).join(', ')} — here now`}>
              <span className={`${ABOVE} flex`}>
                <span className="sr-only">{`Here now: ${watchers.map((w) => w.name).join(', ')}`}</span>
                <span aria-hidden="true" className="flex -space-x-1.5">
                {watchers.slice(0, 3).map((w) => {
                  const pc = resolveProfileColor(w.color)
                  return (
                    <span
                      key={w.user_id}
                      className={`w-5 h-5 rounded-full shrink-0 flex items-center justify-center text-[9px] font-medium ${pc.fallbackClass}`}
                      style={{ ...pc.style, boxShadow: `0 0 0 1.5px var(--surface-card), 0 0 0 3px ${pc.style?.background || 'var(--color-mist)'}` }}
                    >
                      {w.icon ? <DynamicIcon name={w.icon} className="w-3 h-3" /> : (w.name?.[0]?.toLowerCase() || '?')}
                    </span>
                  )
                })}
                </span>
              </span>
            </Tooltip>
          )}
          </div>
        </div>
  )
  // Expandable checklist — the card dialog's checklist at card scale:
  // hollow circle / filled tick, 28px rows with a hover fill.
  const checklistBlock = hasChecklist && checklistOpen && (
        <div className={`${ABOVE} -mx-1.5 -mb-1`}>
          {checklist.map((item, idx) => (
            <div key={item.id || `${item.text}-${idx}`} className="flex items-center gap-2 min-h-7 py-1 px-1.5 rounded-lg hover:bg-[var(--fill-ghost-hover)]">
              <button
                type="button"
                onClick={() => toggleCheckItem(item)}
                aria-label={item.done ? 'Mark incomplete' : 'Mark complete'}
                className="shrink-0 cursor-pointer"
              >
                {item.done
                  ? <CheckCircle size={16} weight="fill" className="text-[var(--accent-lime-text)]" />
                  : <Circle size={16} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-[var(--dur-hover)] ease-hover" />}
              </button>
              <span className={`text-footnote break-words min-w-0 ${item.done ? 'line-through text-[var(--text-faint)]' : 'text-[var(--text-primary)]'}`}>
                {item.text}
              </span>
            </div>
          ))}
        </div>
  )
  const agentLines = (
    <>
      {agentNote && (agentLive ? (
        <p className="text-footnote text-[var(--text-primary)] break-words">
          <span className="sr-only">{agentNote}</span>
          <LetterWave text={agentNote} tone="agent" />
        </p>
      ) : (
        <p className="text-footnote text-[var(--text-secondary)] break-words">{agentNote}</p>
      ))}
      {needsYou && (() => {
        // A review ask (finished, wants a look) wears Eye; a question, Hand.
        // Off an agent card the line keeps its old pull-up to 8px.
        const AskIcon = agent && card.agent_needs_you_kind === 'review' ? Eye : Hand
        return (
          <p className={`${agent ? '' : '-mt-1 '}flex items-start gap-1.5 text-footnote text-[var(--text-warning)] break-words`}>
            <AskIcon size={16} className="mt-px shrink-0" aria-hidden="true" />
            <span className="min-w-0">{needsYou}</span>
          </p>
        )
      })()}
    </>
  )


  return (
    <div
      style={fontStyle}
      onContextMenu={onContextMenu}
      className={`relative w-full flex flex-col gap-3 rounded-2xl border p-3.5 text-left transition-[background-color,border-color,box-shadow,outline-color] cursor-pointer group has-[[data-card-open]:focus-visible]:outline-2 has-[[data-card-open]:focus-visible]:-outline-offset-2 has-[[data-card-open]:focus-visible]:outline-[var(--border-focus)] ${
        isSelected
          ? 'bg-[var(--color-mauve-cream)] border-[var(--ink)]'
          : unselectedClasses
      }${ghost ? ' border-dashed' : ''}${ringClasses != null ? ` ${ringClasses}` : ''}`}
    >
      {interactive && (
        <button
          {...dragHandle}
          type="button"
          aria-label={[`Task: ${title}`, ...spoken].join(', ')}
          onClick={(e) => onClick(card.id, e)}
          data-card-open=""
          // The card draws this button's focus ring: a 2px outline inset
          // over the card's own border. Outside the card it would be clipped
          // by the column's scroll area; on this button (inside the border)
          // it would sit 1px in and miss the border's corners.
          className="absolute inset-0 rounded-2xl cursor-pointer outline-none"
        />
      )}
      {/* Ghost fades the CONTENT to 50% opacity, leaving the card's own
          (dashed) border in full colour. `contents` = no layout change for
          normal cards. */}
      <div
        className={ghost ? 'flex flex-col gap-3 w-full opacity-50' : 'contents'}
      >
      {/* Top row: icon + title + check */}
      <div className={`flex items-center gap-2.5${dismissable ? ' pr-6' : ''}`}>
        {/* Icon — toggleable between "boxed" (40×40 raised container) and
            "plain" (bare 20×20 icon). Click toggles iconStyle in settingsStore.
            stopPropagation so card-open click handler doesn't fire. A real
            button, like the labels, so the keyboard reaches it (audit DB23). */}
        {iconStyle === 'plain' ? (
          <button
            type="button"
            aria-label="Switch card icons to boxed"
            onClick={(e) => { e.stopPropagation(); toggleIconStyle() }}
            className={`${ABOVE} w-5 h-5 shrink-0 flex items-center justify-center cursor-pointer`}
          >
            {displayIcon ? (
              <DynamicIcon name={displayIcon} className="w-5 h-5 text-[var(--text-primary)]" />
            ) : (
              <FileText size={20} weight="regular" className="text-[var(--text-secondary)]" />
            )}
          </button>
        ) : (
          <button
            type="button"
            aria-label="Switch card icons to plain"
            onClick={(e) => { e.stopPropagation(); toggleIconStyle() }}
            // Borderless 36px tile (card-face B) — the fill alone marks it.
            className={`${ABOVE} flex w-9 h-9 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-raised)] cursor-pointer`}
          >
            <div className="w-5 h-5 flex items-center justify-center">
              {displayIcon ? (
                <DynamicIcon name={displayIcon} className="w-5 h-5 text-[var(--text-primary)]" />
              ) : (
                <FileText size={20} weight="regular" className="text-[var(--text-secondary)]" />
              )}
            </div>
          </button>
        )}

        {/* Title + meta */}
        <div className="flex min-w-0 grow flex-col gap-0.5">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className={`text-body font-[450] flex-1 min-w-0 break-words ${completed ? 'text-[var(--text-muted)] line-through' : 'text-[var(--text-primary)]'}`}>
              {title}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                if (onComplete) onComplete(card.id)
              }}
              // Priority is in the name too, not only the glyph's hue (audit A5).
              aria-label={completed ? 'Mark as incomplete' : `Mark as complete, ${priority || 'medium'} priority`}
              className={`${ABOVE} shrink-0 cursor-pointer after:absolute after:-inset-[5px] after:content-['']`}
            >
              {/* Glyph hues at 3:1 or better on the card (WCAG 1.4.11, audit A5):
                  lime and honey take their text shades, copper already passes. */}
              {/* One neutral circle: lime means done (§1), so only a done or
                  hovered circle is lime; priority no longer borrows a status hue. */}
              <CheckCircle className={`w-[18px] h-[18px] transition-colors duration-[var(--dur-hover)] ease-hover ${completed ? 'text-[var(--accent-lime-text)]' : 'text-[var(--text-secondary)] hover:text-[var(--accent-lime-text)]'}`} />
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-caption text-[var(--text-secondary)] min-w-0">
            {labels?.length > 0 && labels.map((label) => {
              const onLabelClick = (e) => { e.stopPropagation(); toggleLabelStyle() }
              if (labelStyle === 'dot' && !agent) {
                return (
                  <Tooltip key={`${label.text}-${label.color}`} content={label.text}>
                    <button
                      type="button"
                      aria-label={`Label ${label.text}, switch label style`}
                      onClick={onLabelClick}
                      className={`${ABOVE} cursor-pointer w-2.5 h-2.5 rounded-full shrink-0 ${COLOR_DOT_CLASSES[label.color] || COLOR_DOT_CLASSES.gray}`}
                    />
                  </Tooltip>
                )
              }
              if (labelStyle === 'alt' || agent) {
                const colorClasses = LABEL_OUTLINE[label.color] || LABEL_OUTLINE.gray
                // A path label (src/pricing, Hero.jsx) keeps its own case.
                const caseClass = agent && isPathLabel(label.text) ? '' : ' capitalize'
                return (
                  <button
                    type="button"
                    key={`${label.text}-${label.color}`}
                    aria-label={`Label ${label.text}, switch label style`}
                    onClick={onLabelClick}
                    className={`${ABOVE} cursor-pointer text-caption font-medium py-px px-1.5 border-[0.5px] rounded-md${caseClass} ${colorClasses}`}
                  >
                    {label.text}
                  </button>
                )
              }
              return (
                <button
                  type="button"
                  key={`${label.text}-${label.color}`}
                  aria-label={`Label ${label.text}, switch label style`}
                  onClick={onLabelClick}
                  className={`${ABOVE} cursor-pointer text-[var(--text-secondary)] lowercase`}
                >
                  /{label.text}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Description — or, on a Done agent card, the outcome in its place */}
      {agentOutcome ? (
        <p className="line-clamp-2 text-footnote text-[var(--text-primary)] break-words">
          {agentOutcome}
        </p>
      ) : hasDescription && (
        <p className="line-clamp-2 text-footnote text-[var(--text-secondary)] break-words">
          {description}
        </p>
      )}

      {agent ? (
        (metaRow || checklistBlock || agentNote || needsYou) && (
          <div className="flex flex-col gap-2">
            {metaRow}
            {checklistBlock}
            {agentLines}
          </div>
        )
      ) : (
        <>
          {metaRow}
          {checklistBlock}
        </>
      )}

      </div>

      {!agent && agentLines}
      {/* The question's Dismiss, also on a failed card. Not `ABOVE`: its
          `relative` would out-rank `absolute` and put this in the flow. */}
      {dismissable && (
        <span className="absolute right-2 top-2 z-10 flex">
          <Tooltip content="Dismiss">
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label="Dismiss"
              onClick={(e) => { e.stopPropagation(); onDismissNeedsYou?.(card.id) }}
              className="text-[var(--text-secondary)]"
            >
              <X size={16} />
            </Button>
          </Tooltip>
        </span>
      )}

      {/* The work receipt (B2): files, lines added / removed, PR, commit, in
          mono under a hairline, like the ghost's attribution line. */}
      {/* One line, never more: each piece is an unbreakable unit, in order of
          importance (files, lines, PR, commit). A unit that doesn't fit wraps
          to a second line the fixed height clips, so the footer drops whole
          pieces from the end instead of overflowing. The dialog has them all. */}
      {work && (
        <div className="pt-2.5 border-t border-[var(--border-subtle)] font-mono text-caption tabular-nums text-[var(--text-secondary)]">
          <div className="flex flex-wrap items-center gap-x-1.5 h-4 overflow-hidden whitespace-nowrap">
            <span className="flex items-center gap-1.5">
              <Files size={16} className="shrink-0" aria-hidden="true" />
              <span>{work.files} {work.files === 1 ? 'file' : 'files'}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span aria-hidden="true">·</span>
              <span className="text-[var(--accent-lime-text)]">+{work.added}</span>
              <span>−{work.removed}</span>
            </span>
            {work.pr != null && (
              <span className="flex items-center gap-1.5">
                <span aria-hidden="true">·</span>
                <GitPullRequest size={16} className="shrink-0" aria-hidden="true" />
                <span>#{work.pr}</span>
              </span>
            )}
            {work.commit && (
              <span className="flex items-center gap-1.5">
                <span aria-hidden="true">·</span>
                <GitCommit size={16} className="shrink-0" aria-hidden="true" />
                <span>{work.commit.slice(0, 7)}</span>
              </span>
            )}
          </div>
        </div>
      )}

      {/* Ghost attribution — one appended line so nothing overlaps: the mover's
          avatar (left) + "<name> moved <when>". Rendered OUTSIDE the grayscale
          layer so the mover avatar keeps its real colour. Only on move ghosts. */}
      {ghost && (() => {
        const { style: moverStyle, fallbackClass: moverFallback } = resolveProfileColor(ghost.moverColor)
        return (
          <div className="flex items-center gap-2 pt-2.5 border-t border-[var(--border-subtle)] font-mono text-micro text-[var(--text-secondary)]">
            {ghost.moverIcon ? (
              <span
                className={`w-5 h-5 rounded-full shrink-0 flex items-center justify-center ring-2 ring-[var(--surface-card)] ${moverFallback}`}
                style={moverStyle}
              >
                <DynamicIcon name={ghost.moverIcon} className="w-3 h-3" />
              </span>
            ) : (
              <Avatar name={ghost.moverName} size="sm" ringed className="text-[10px]" />
            )}
            <span className="truncate">{ghost.moverName} moved {ghost.when}</span>
          </div>
        )
      })()}
    </div>
  )
}
