import { useState, useEffect, useRef, useCallback, useId, memo } from 'react'

import { format, isValid, parseISO } from 'date-fns'
import {
  Bookmark, CalendarDot, CheckCircle, CheckSquare, ClockCounterClockwise, Copy, DotsThreeVertical, Eye, FileText, Files,
  Flag, Hand, Paperclip, Plus, Prohibit, Robot, Timer, Trash, X, XCircle,
} from '@phosphor-icons/react'
import DynamicIcon from './DynamicIcon'
import { useBoardStore } from '../../store/boardStore'
import { useAuthStore } from '../../store/authStore'
import { useMenuState } from '../../hooks/useMenuState'
import useScrollEdges from '../../hooks/useScrollEdges'
import { useCardEditState, cardAssigneeRefs, cardFormValues, cardFormChanges } from '../../hooks/useCardEditState'
import { useBoardMembers } from '../../hooks/useBoardMemberNames'
import IconPicker from './IconPicker'
import LabelAutocomplete from './LabelAutocomplete'
import PriorityMenu from './PriorityMenu'
// Aliased: `Calendar` in this file is the Phosphor icon above.
import CalendarPicker from '../ui/Calendar'
import BoardActivityModal from './BoardActivityModal'
import { formatDueDateLabel, parseDueDate, dueDateOutlineClass } from '../../utils/dateUtils'
import Modal from '../ui/Modal'
import Popover from '../ui/Popover'
import Menu from '../ui/Menu'
import Tooltip from '../ui/Tooltip'
import AssigneePicker from './cardDetail/AssigneePicker'
import CardChecklist from './cardDetail/CardChecklist'
import CardFiles from './cardDetail/CardFiles'
import { showToast } from '../../utils/toast'
import { useTemplateStore } from '../../store/templateStore'
import { selectCardLabels } from '../../store/selectors'
import { usePresenceStore } from '../../store/presenceStore'
import { othersOnCard } from '../../store/presence'
import { resolveProfileColor, COLOR_DOT_CLASSES } from '../../constants/colors'
import { MODAL_EXIT_MS } from '../../constants/motion'
import { DIALOG_PANEL } from '../../constants/dialogStyles'
import { ICON_BTN, TOOLBAR_BTN, TOOLBAR_BTN_FILL } from '../../constants/buttonStyles'
import Presence from '../ui/presence'
import ListRow from '../ui/ListRow'
import AgentTimeline from './AgentTimeline'
import AgentLinks from './AgentLinks'
import Button from '../ui/Button'
import { cn } from '../../utils/cn'
import { KIND_ICON, agentSeconds, isPathLabel, receipt } from './agentCard'
import { useAgentStore } from '../../store/agentStore'
import { TOOL_LABEL } from '../../store/agentSessions'
import { useNow } from '../../hooks/useNow'
import { PAGE_SIZE } from '../../constants/activity'

// The card dialog's controls borrow the page-header vocabulary: bare 28px
// icon buttons (ICON_BTN, 20px glyphs) and 28px soft-fill property chips.
const CHIP = `${TOOLBAR_BTN} ${TOOLBAR_BTN_FILL}`
const DESC_TEXT = 'text-prose cursor-text whitespace-pre-wrap break-words'
const PRIORITY_LABEL = { low: 'Low', medium: 'Medium', high: 'High' }
const SECTION_LABEL = 'flex items-center justify-between h-7 mb-1 text-body text-[var(--text-secondary)]'
const MONO_NUM = 'font-mono text-caption tabular-nums'

function Section({ title, aside, className = '', children }) {
  const id = useId()
  return (
    <section aria-labelledby={id} className={className}>
      <div className={SECTION_LABEL}>
        <h3 id={id} className="text-body font-normal">{title}</h3>
        {aside && <span>{aside}</span>}
      </div>
      {children}
    </section>
  )
}

const Fact = ({ icon, label, value }) => (
  <ListRow
    icon={icon}
    title={<span className="text-[var(--text-secondary)]">{label}</span>}
    trailing={<span className="text-body text-[var(--text-primary)]">{value}</span>}
  />
)

const Reason = ({ icon, label, reason, children }) => (
  <div className="flex items-start gap-2">
    {icon}
    <div className="min-w-0">
      <p className="text-body font-medium text-[var(--text-primary)]">{label}</p>
      <p className="text-footnote text-[var(--text-secondary)] break-words">{reason}</p>
      {children}
    </div>
  </div>
)

// A card on an agent session's board (DV2, owner's pick 2026-12-16): the
// body is what the agent did, newest first, beside a rail of facts and
// links. The agent's fields are read-only here; a rail section with nothing
// to say is left out.
function AgentCardBody({ card }) {
  const rows = useBoardStore((s) => s.cardActivityFeed[card.id])
  const fetchCardActivity = useBoardStore((s) => s.fetchCardActivity)
  const sessionId = useBoardStore((s) => s.boards[card.board_id]?.agent_session_id)
  const tool = useAgentStore((s) => s.sessions[sessionId]?.tool)
  const now = useNow(card.agent_doing_since ? 30000 : null)
  const dismissNeedsYou = useAgentStore((s) => s.dismissNeedsYou)
  const [hasMore, setHasMore] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  // Until the first fetch lands, no rows means "not yet known", not empty;
  // a failed fetch (null) offers Try again.
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)

  const load = useCallback(() => {
    setFailed(false)
    setLoaded(false)
    fetchCardActivity(card.id).then((n) => {
      setFailed(n === null)
      setHasMore(n === PAGE_SIZE)
      setLoaded(true)
    })
  }, [card.id, fetchCardActivity])

  useEffect(() => { load() }, [load])

  const loadMore = async () => {
    if (!rows?.length) return
    setLoadingMore(true)
    const oldest = rows.reduce((min, r) => (r.created_at < min ? r.created_at : min), rows[0].created_at)
    const n = await fetchCardActivity(card.id, { before: oldest })
    setHasMore(n === PAGE_SIZE)
    setLoadingMore(false)
  }

  const secs = agentSeconds(card, now)
  const tests = card.agent_tests
  const steps = card.checklist || []
  const work = receipt(card)
  const links = card.agent_links || {}
  // The agent writes the commit time; one that isn't a date is left out.
  const commitAt = links.commit?.at ? parseISO(links.commit.at) : null

  const ask = card.agent_needs_you
  const review = card.agent_needs_you_kind === 'review'
  const AskIcon = review ? Eye : Hand
  const hasStatus = !!(ask || card.agent_failed || card.agent_blocked)
  // The rail: a 224px column with a hairline on its left from md up. On a
  // phone the status comes first, before the timeline (owner's pick
  // 2026-12-17); from md it heads the rail, so the grid places it there.
  const RAIL = 'min-w-0 md:col-start-2 md:border-l md:border-[var(--border-subtle)] md:pl-4'

  return (
    <div className="grid grid-cols-1 md:grid-cols-[1fr_224px] md:grid-rows-[auto_1fr] gap-6 md:gap-y-0">
      {/* What needs you, the failure and the blocker, read from the card
          itself (the session panel's Status pattern): the failure in red, as
          its ring is; a question or check in honey, with Dismiss, as on the
          card face. */}
      {hasStatus && (
        <section aria-label="Status" className={cn(RAIL, 'md:row-start-1 md:pb-4 flex flex-col gap-3')}>
          {ask && (
            <Reason
              icon={<AskIcon size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--text-warning)]" />}
              label={review ? 'Wants a check' : 'Needs you'}
              reason={ask}
            >
              <Button variant="ghost" size="sm" className="-ml-2.5 mt-1" onClick={() => dismissNeedsYou(card.id)}>
                Dismiss
              </Button>
            </Reason>
          )}
          {card.agent_failed && (
            <Reason
              icon={<XCircle size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--text-danger)]" />}
              label="Failed"
              reason={card.agent_failed}
            />
          )}
          {card.agent_blocked && (
            <Reason
              icon={<Prohibit size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--text-primary)]" />}
              label="Blocked"
              reason={card.agent_blocked}
            />
          )}
        </section>
      )}
      <Section title="What the agent did" aside="newest first" className="min-w-0 md:col-start-1 md:row-start-1 md:row-span-2">
        <AgentTimeline
          rows={rows}
          loading={!loaded}
          error={failed}
          onRetry={load}
          onMore={hasMore ? loadMore : undefined}
          loadingMore={loadingMore}
        />
      </Section>
      <div className={cn(RAIL, 'md:row-start-2')}>
        {/* Rows hang 8px out, so their icons line up with the section
            titles and the status icons above (owner's pick 2026-12-17). */}
        <Section title="Details">
          <div className="-mx-2">
            {secs > 0 && <Fact icon={<Timer size={16} />} label="Time" value={`${Math.max(1, Math.ceil(secs / 60))} min`} />}
            {tests && (
              <Fact
                icon={tests.failed > 0
                  ? <XCircle size={16} weight="fill" className="text-[var(--color-copper)]" />
                  : <CheckCircle size={16} weight="fill" className="text-[var(--accent-lime-text)]" />}
                label="Tests"
                value={`${tests.passed || 0}/${(tests.passed || 0) + (tests.failed || 0)}`}
              />
            )}
            {steps.length > 0 && (
              <Fact icon={<CheckSquare size={16} />} label="Steps" value={`${steps.filter((i) => i.done).length}/${steps.length}`} />
            )}
            {work?.files > 0 && (
              <Fact
                icon={<Files size={16} />}
                label="Files"
                value={(
                  <span className={MONO_NUM}>
                    {work.files} · <span className="text-[var(--accent-lime-text)]">+{work.added}</span>{' '}
                    <span className="text-[var(--text-secondary)]">−{work.removed}</span>
                  </span>
                )}
              />
            )}
            <Fact icon={<Robot size={16} />} label="Agent" value={card.assignee_name || TOOL_LABEL[tool] || TOOL_LABEL.other} />
          </div>
        </Section>
        {(links.pr || links.commit) && (
          <Section title="Links" className="mt-4">
            <div className="-mx-2">
              <AgentLinks
                pr={links.pr}
                commit={links.commit}
                commitTime={commitAt && isValid(commitAt) ? format(commitAt, 'HH:mm') : null}
              />
            </div>
          </Section>
        )}
      </div>
    </div>
  )
}

export default memo(function CardDetailPanel({ cardId, onClose }) {
  const card = useBoardStore((s) => s.cards[cardId])
  const updateCard = useBoardStore((s) => s.updateCard)
  const deleteCard = useBoardStore((s) => s.deleteCard)
  const duplicateCard = useBoardStore((s) => s.duplicateCard)
  const addLabelToCard = useBoardStore((s) => s.addLabelToCard)
  const removeLabelFromCard = useBoardStore((s) => s.removeLabelFromCard)
  const addTemplate = useTemplateStore((s) => s.addTemplate)
  const attachmentItems = useBoardStore((s) => s.attachments[cardId])
  const fetchAttachments = useBoardStore((s) => s.fetchAttachments)
  const uploadAttachment = useBoardStore((s) => s.uploadAttachment)
  const deleteAttachment = useBoardStore((s) => s.deleteAttachment)
  const getAttachmentUrl = useBoardStore((s) => s.getAttachmentUrl)
  // Labels come from the store via selector — not local state.
  const labels = useBoardStore(selectCardLabels(cardId))
  const user = useAuthStore((s) => s.user)
  const boardName = useBoardStore((s) => s.boards[s.cards[cardId]?.board_id]?.name)
  const columnTitle = useBoardStore((s) => s.columns[s.cards[cardId]?.column_id]?.title)
  const onSessionBoard = useBoardStore((s) => !!s.boards[s.cards[cardId]?.board_id]?.agent_session_id)
  const profile = useAuthStore((s) => s.profile)

  const setViewingCard = usePresenceStore((s) => s.setViewingCard)
  const presenceByCard = usePresenceStore((s) => s.byCard)
  const selfId = useAuthStore((s) => s.profile?.id)
  useEffect(() => {
    setViewingCard(cardId)
    return () => setViewingCard(null)
  }, [cardId, setViewingCard])
  const alsoHere = othersOnCard(presenceByCard, cardId, selfId)

  const {
    title, setTitle,
    description, setDescription,
    checklist, setChecklist,
    priority, setPriority,
    dueDate, setDueDate,
    assignees, setAssignees,
  } = useCardEditState(card)
  const [editingDescription, setEditingDescription] = useState(false)

  // Notion-style description: contentEditable div, NOT a textarea. View
  // and edit modes share the same DOM element so box dimensions are
  // guaranteed identical — no size jump when the user clicks to edit.
  // We set innerText via ref on mount instead of via children prop,
  // because React would otherwise reconcile and overwrite the user's
  // typing on any re-render mid-edit.
  useEffect(() => {
    if (!editingDescription || !descriptionRef.current) return
    const el = descriptionRef.current
    el.innerText = description || ''
    // Place caret at end of content
    const range = document.createRange()
    const sel = window.getSelection()
    range.selectNodeContents(el)
    range.collapse(false)
    sel.removeAllRanges()
    sel.addRange(range)
    el.focus()
  }, [editingDescription]) // eslint-disable-line react-hooks/exhaustive-deps
  // Single openMenu value: 'menu' | 'priority' | 'due' | 'assignee' | 'icon' | null
  const [openMenu, setOpenMenu, toggleMenu] = useMenuState()
  const titleRef = useRef(null)
  const attachRef = useRef(null)
  const iconBtnRef = useRef(null)
  const descriptionRef = useRef(null)
  const [showLabelForm, setShowLabelForm] = useState(false)
  const labelBtnRef = useRef(null)
  const [showActivity, setShowActivity] = useState(false)
  const [closing, setClosing] = useState(false)
  const [setBodyRef, bodyEdges] = useScrollEdges()
  const members = useBoardMembers(card)

  const isDirtyRef = useRef(false)
  const autoSaveTimerRef = useRef(null)
  const closeTimerRef = useRef(null)
  const formDataRef = useRef(cardFormValues(card))
  // What the form last loaded from (or saved to) the card. A save sends only
  // the fields that differ from it, so a field the user didn't touch never
  // writes the loaded value back over a collaborator's newer one.
  const baseRef = useRef(cardFormValues(card))

  useEffect(() => {
    if (card) fetchAttachments(cardId)
    // `card` is only an existence guard here — depending on it would refetch
    // attachments on every card edit. fetchAttachments is a stable store action.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardId, fetchAttachments])

  // The deferred-close timer must die with this instance — BoardsPage
  // remounts the panel per card (key={cardId}), and an orphaned timer's
  // stale onClose would close the NEXT card's panel.
  useEffect(() => () => clearTimeout(closeTimerRef.current), [])

  // Re-sync local form state when the card is updated externally (AI tool
  // call, realtime broadcast from another client, etc.) and the user has no
  // pending unsaved edits. Without this, useCardEditState's lazy initializers
  // freeze the form at mount-time values and AI updates only show after a
  // page reload. Gating on isDirtyRef.current prevents clobbering in-progress
  // edits — if the user is mid-type, their unsaved changes win until autosave
  // fires (which resets isDirtyRef and lets the next external update through).
  useEffect(() => {
    if (!card) return
    if (isDirtyRef.current) return
    baseRef.current = cardFormValues(card)
    setTitle(card.title || '')
    setDescription(card.description || '')
    setPriority(card.priority || 'medium')
    setDueDate(card.due_date || '')
    setAssignees(
      cardAssigneeRefs(card)
    )
    setChecklist(card.checklist ? card.checklist.map((i) => ({ ...i })) : [])
    // Deliberately keyed on updated_at/id, not the full `card` object: the store
    // hands back a new card identity on every optimistic edit, and re-running
    // this sync then would clobber in-progress user input. Setters are stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card?.updated_at, card?.id])

  // Writes what the form changed since baseRef, then makes the form the base.
  const saveForm = useCallback((form) => {
    const changes = cardFormChanges(form, baseRef.current)
    if (Object.keys(changes).length) useBoardStore.getState().updateCard(cardId, changes)
    baseRef.current = { ...form, title: form.title.trim() || baseRef.current.title }
  }, [cardId])

  const scheduleSave = useCallback(() => {
    isDirtyRef.current = true
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current)
    autoSaveTimerRef.current = setTimeout(() => {
      if (cardId && formDataRef.current) {
        saveForm(formDataRef.current)
        isDirtyRef.current = false
      }
    }, 1000)
  }, [cardId, saveForm])

  useEffect(() => {
    formDataRef.current = { title, description, assignees, dueDate, checklist, priority }
  })

  useEffect(() => {
    return () => {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current)
      if (isDirtyRef.current && formDataRef.current && cardId) {
        // Bail if the card was deleted while the panel was open — otherwise
        // the optimistic spread in updateCard re-inserts a corrupt card row
        // (no id/board_id/column_id) and the user sees it "come back".
        if (!useBoardStore.getState().cards[cardId]) return
        saveForm(formDataRef.current)
      }
    }
  }, [cardId, saveForm])

  if (!card) return null

  // The board card's rule (CardVisual): on a session board the kind's icon
  // wins over the card's own.
  const titleIcon = (onSessionBoard && KIND_ICON[card.agent_kind]) || card.icon

  const handleSave = () => {
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current)
    isDirtyRef.current = false
    // Esc while typing the description: Modal blurs the field and closes in
    // the same keystroke, before the blur's setDescription has rendered, so
    // read the text from the field itself while it is open.
    const liveDescription = descriptionRef.current ? descriptionRef.current.innerText.trim() : description
    saveForm({ title, description: liveDescription, assignees, dueDate, checklist, priority })
  }

  const handleSaveAndClose = () => {
    if (closing) return
    handleSave()
    // Flip the Modal closed so its exit animation plays, then unmount via
    // the parent (BoardsPage hard-unmounts us, so it must come second).
    setClosing(true)
    closeTimerRef.current = setTimeout(onClose, MODAL_EXIT_MS)
  }

  const priColor = priority === 'high' ? 'var(--color-copper)' : priority === 'low' ? 'var(--color-lime-dark)' : 'var(--color-honey)'

  return (
    <Modal
      open={!closing}
      onClose={handleSaveAndClose}
      contentClassName="grid items-center justify-items-center overflow-y-auto subtle-scrollbar overflow-x-hidden md:p-10 p-4"
      // Open in view-only mode — no element gets initial focus. The
      // previous fallback (first focusable = "All cards" back button)
      // showed a stray :focus-visible ring whenever the panel was opened
      // by keyboard (Enter from search). Tab still reaches everything
      // inside; we just don't pre-select anything.
      disableInitialFocus
    >
      {/* The one dialog surface (DIALOG_PANEL). Inside, the claude.ai
          vocabulary (decided 2026-12-07, /sandbox/card-match "Take all B"):
          28px bare icon buttons with 20px glyphs, one row of 28px property
          chips under the title, 15px body, labelled sections. It hugs its
          content — no minimum height. */}
      <div
        className={`${DIALOG_PANEL} flex flex-col text-left md:p-6 p-4 w-full max-w-3xl max-h-[90vh] overflow-hidden`}
      >
        {/* Where the card lives, then its actions: attach · ⋮ · close. */}
        <div className="shrink-0 flex items-center justify-between gap-3 h-7 mb-4">
          <span className="min-w-0 truncate text-body text-[var(--text-secondary)]">
            {boardName}
            {columnTitle && <><span className="text-[var(--text-secondary)]"> / </span>{columnTitle}</>}
          </span>
          <div className="shrink-0 flex items-center gap-1">
            {/* A real button (the + menu's pattern, PlusMenu.jsx): Tab reaches
                it and it draws ICON_BTN's focus ring. The input stays hidden. */}
            <Tooltip content="Attach files" placement="bottom">
              <button type="button" className={ICON_BTN} aria-label="Attach files" onClick={() => attachRef.current?.click()}>
                <Paperclip />
              </button>
            </Tooltip>
            <input
              ref={attachRef}
              type="file"
              multiple
              hidden
              onChange={async (e) => {
                const files = Array.from(e.target.files || [])
                for (const file of files) {
                  try {
                    await uploadAttachment(cardId, file, user?.id)
                  } catch {
                    showToast.error(`Failed to upload ${file.name}`)
                  }
                }
                e.target.value = ''
              }}
            />
            <Menu
              open={openMenu === 'menu'}
              onOpenChange={(next) => setOpenMenu(next ? 'menu' : null)}
              placement="bottom-end"
              panelClassName="w-44"
              panel={
                <>
                  <Menu.Item
                    icon={<Copy />}
                    onSelect={() => { duplicateCard(cardId); showToast.success('Duplicated'); setOpenMenu(null) }}
                  >
                    Duplicate
                  </Menu.Item>
                  <Menu.Item
                    icon={<Bookmark />}
                    onSelect={() => {
                      addTemplate({
                        name: card.title,
                        title: card.title,
                        description: card.description || '',
                        priority: card.priority || 'medium',
                        // Store-managed labels — card.labels (legacy jsonb) is
                        // empty for them; capture text+color specs instead.
                        labels: labels.map((l) => ({ text: l.text, color: l.color })),
                        checklist: (card.checklist || []).map((item) => ({ text: item.text, done: false })),
                      })
                      showToast.success('Saved as template')
                      setOpenMenu(null)
                    }}
                  >
                    Template
                  </Menu.Item>
                  <Menu.Item
                    icon={<ClockCounterClockwise />}
                    onSelect={() => { setShowActivity(true); setOpenMenu(null) }}
                  >
                    Activity
                  </Menu.Item>
                  <Menu.Divider />
                  {/* Delete lives in the ⋮ menu, as on claude.ai. The red
                      delete toast carries Undo, so no confirm step. */}
                  <Menu.Item
                    destructive
                    icon={<Trash />}
                    onSelect={() => {
                      // Clear dirty flag first so the cleanup effect skips the
                      // save-on-unmount and doesn't fight the optimistic delete.
                      isDirtyRef.current = false
                      setOpenMenu(null)
                      deleteCard(cardId)
                      onClose()
                    }}
                  >
                    Delete
                  </Menu.Item>
                </>
              }
            >
              <button
                type="button"
                onClick={() => toggleMenu('menu')}
                aria-label="More options"
                className={ICON_BTN}
              >
                <DotsThreeVertical />
              </button>
            </Menu>
            <Tooltip content="Close" placement="bottom">
              <button type="button" onClick={handleSaveAndClose} aria-label="Close" className={ICON_BTN}>
                <X />
              </button>
            </Tooltip>
          </div>
        </div>

        {alsoHere.length > 0 && (() => {
          const lead = alsoHere[0]
          const { style } = resolveProfileColor(lead.color)
          return (
            <div className="shrink-0 flex items-center gap-1.5 mb-2 text-caption text-[var(--text-secondary)]">
              <span className="w-2 h-2 rounded-full" style={style} />
              <span><b className="font-medium text-[var(--text-primary)]">{lead.name}</b>
                {alsoHere.length > 1 ? ` +${alsoHere.length - 1}` : ''} {alsoHere.length > 1 ? 'are' : 'is'} here</span>
            </div>
          )
        })()}

        {/* Icon + title */}
        <div className="shrink-0 flex items-start gap-2 -ml-1">
          <div className="relative shrink-0" data-menu-root>
            <button
              type="button"
              ref={iconBtnRef}
              onClick={() => toggleMenu('icon')}
              aria-label="Change icon"
              className={ICON_BTN}
            >
              {titleIcon
                ? <DynamicIcon name={titleIcon} className="w-[22px] h-[22px] text-[var(--text-primary)]" />
                : <FileText className="text-[var(--text-secondary)]" />}
            </button>
            {openMenu === 'icon' && (
              <IconPicker anchorRef={iconBtnRef} value={card.icon} onChange={(icon) => { updateCard(cardId, { icon }); setOpenMenu(null) }} onClose={() => setOpenMenu(null)} />
            )}
          </div>
          <span
            ref={titleRef}
            contentEditable
            suppressContentEditableWarning
            role="textbox"
            aria-label="Task title"
            aria-multiline="false"
            onInput={(e) => setTitle(e.currentTarget.textContent || '')}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() } }}
            onBlur={(e) => {
              // An emptied title isn't saved (the card keeps its title), and
              // React won't rewrite text it thinks is unchanged — put it back.
              if (!e.currentTarget.textContent.trim()) {
                const kept = baseRef.current.title || 'Untitled task'
                e.currentTarget.textContent = kept
                setTitle(kept)
              }
              scheduleSave()
            }}
            // Inline edit — no border, no focus box. Same look viewing or
            // editing; the text caret is the only affordance.
            className="font-heading font-[425] text-page-title text-[var(--text-primary)] cursor-text focus:outline-none break-words min-w-0 flex-1"
          >
            {card?.title || 'Untitled task'}
          </span>
        </div>

        {/* Properties — every card attribute in one row of 28px chips. */}
        <div className="shrink-0 flex flex-wrap items-center gap-1 mt-3">
          {labels.map((l) => (
            // On a session board a label reads as on the card: capitalised,
            // a path (src/pricing) as written.
            <span key={l.id} className={`group/label ${CHIP} cursor-default${onSessionBoard && !isPathLabel(l.text) ? ' capitalize' : ''}`}>
              <span aria-hidden="true" className={`w-2 h-2 rounded-full shrink-0 ${COLOR_DOT_CLASSES[l.color] || 'bg-[var(--ink-soft)]'}`} />
              {l.text}
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); removeLabelFromCard(cardId, l.id) }}
                aria-label={`Remove label ${l.text}`}
                className="-mr-1 w-0 overflow-hidden group-hover/label:w-4 focus-visible:w-4 [@media(pointer:coarse)]:w-4 flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-danger)] cursor-pointer"
              >
                <X size={16} className="shrink-0" />
              </button>
            </span>
          ))}

          <Popover
            open={openMenu === 'due'}
            onOpenChange={(next) => setOpenMenu(next ? 'due' : null)}
            placement="bottom-start"
            portal
            panel={
              <CalendarPicker
                value={dueDate ? dueDate.split('T')[0] : ''}
                onChange={(iso) => {
                  setDueDate(iso ? `${iso}T23:59:59` : '')
                  setOpenMenu(null)
                  scheduleSave()
                }}
              />
            }
          >
            {dueDate ? (() => {
              const d = parseDueDate(dueDate)
              return (
                <Tooltip content={`Due ${d.toLocaleDateString()}`}>
                  <button type="button" onClick={() => toggleMenu('due')} aria-label="Change due date" className={CHIP}>
                    {/* The icon carries the overdue/today/later hue. */}
                    <CalendarDot size={16} className={dueDateOutlineClass(d)} />
                    {formatDueDateLabel(d)}
                  </button>
                </Tooltip>
              )
            })() : (
              <button type="button" onClick={() => toggleMenu('due')} aria-label="Set due date" className={CHIP}>
                <CalendarDot size={16} className="text-[var(--text-secondary)]" />
                <span className="text-[var(--text-secondary)]">Deadline</span>
              </button>
            )}
          </Popover>

          <PriorityMenu
            open={openMenu === 'priority'}
            onOpenChange={(next) => setOpenMenu(next ? 'priority' : null)}
            value={priority}
            placement="bottom-start"
            onChange={(value) => { setPriority(value); setOpenMenu(null); scheduleSave() }}
          >
            <button type="button" onClick={() => toggleMenu('priority')} aria-label="Set priority" className={CHIP}>
              <Flag size={16} style={{ color: priColor }} />
              {PRIORITY_LABEL[priority] || 'Medium'}
            </button>
          </PriorityMenu>

          <AssigneePicker
            trigger="chip"
            size="sm"
            assignees={assignees}
            setAssignees={setAssignees}
            members={members}
            profile={profile}
            scheduleSave={scheduleSave}
            open={openMenu === 'assignee'}
            onOpenChange={(next) => setOpenMenu(next === 'assignee' ? 'assignee' : null)}
            placement="bottom-start"
          />

          {/* + stays a + and anchors a menu with search (owner's pick B2,
              2026-12-09), like the assignee picker. mousedown is swallowed
              while open so the search's blur closes the menu and the click
              doesn't instantly reopen it. */}
          <Tooltip content="Add label" disabled={showLabelForm}>
            <button
              ref={labelBtnRef}
              type="button"
              onMouseDown={(e) => { if (showLabelForm) e.preventDefault() }}
              onClick={() => setShowLabelForm((v) => !v)}
              aria-label="Add label"
              aria-expanded={showLabelForm}
              className={ICON_BTN}
            >
              <Plus size={16} className="text-[var(--text-secondary)]" />
            </button>
          </Tooltip>
          {showLabelForm && (
            <LabelAutocomplete
              variant="menu"
              anchorRef={labelBtnRef}
              boardId={card.board_id}
              excludeIds={labels.map((l) => l.id)}
              onPick={(l) => { addLabelToCard(cardId, l.text, l.color); setShowLabelForm(false) }}
              onCreate={(text, color) => { addLabelToCard(cardId, text, color); setShowLabelForm(false) }}
              onManage={() => {
                setShowLabelForm(false)
                window.dispatchEvent(new CustomEvent('kolumn:open-label-manager'))
              }}
              onClose={() => setShowLabelForm(false)}
            />
          )}
        </div>

        {/* Content. -mx-2 px-2: list rows (checklist, files) bleed 8px past
            the text edge so their hover fill has room for its rounded
            corners; without it overflow-x-hidden clips them square. */}
        <div ref={setBodyRef} className="flex-1 min-h-0 overflow-y-auto subtle-scrollbar overflow-x-hidden mt-5 -mx-2 px-2">
          {/* Header hairline (pick 8, 2026-12-10): a 1px line under the
              title block only once the body has scrolled under it. Sticky
              at the scroller's top, full scroller width; -mb-px gives back
              its 1px so nothing moves when it appears. */}
          <div
            aria-hidden="true"
            className={`sticky top-0 z-10 h-0 -mx-2 -mb-px border-t ${bodyEdges.top ? 'border-[var(--border-default)]' : 'border-transparent'}`}
          />
          {/* Description — same DOM element across view + edit modes so the
              box never shifts on click; all three share one footprint.
              It is a named textbox in every state, and the view states are
              tab stops that switch to editing when focused, so the keyboard
              edits it the way a click does (audit A8/A9). On a session
              board the agent's timeline and rail take the description's and
              the checklist's place. */}
          {onSessionBoard ? <AgentCardBody card={card} /> : editingDescription ? (
            <div
              ref={descriptionRef}
              contentEditable
              suppressContentEditableWarning
              role="textbox"
              aria-label="Description"
              aria-multiline="true"
              // Kept in state as it is typed (as the title is), so every save
              // path sees the live text.
              onInput={(e) => {
                isDirtyRef.current = true
                setDescription(e.currentTarget.innerText.trim())
              }}
              onBlur={(e) => {
                setDescription(e.currentTarget.innerText.trim())
                setEditingDescription(false)
                scheduleSave()
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.preventDefault()
                  e.currentTarget.blur()
                }
              }}
              className={`${DESC_TEXT} text-[var(--text-primary)] focus:outline-none`}
            />
          ) : description ? (
            <div
              role="textbox"
              aria-label="Description"
              aria-multiline="true"
              tabIndex={0}
              onFocus={() => setEditingDescription(true)}
              className={`${DESC_TEXT} text-[var(--text-primary)]`}
              onClick={() => setEditingDescription(true)}
            >
              {description}
            </div>
          ) : (
            <div
              role="textbox"
              aria-label="Description"
              aria-multiline="true"
              aria-placeholder="Add a description…"
              tabIndex={0}
              onFocus={() => setEditingDescription(true)}
              className={`${DESC_TEXT} text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-[var(--dur-hover)] ease-hover`}
              onClick={() => setEditingDescription(true)}
            >
              <span aria-hidden="true">Add a description…</span>
            </div>
          )}

          {!onSessionBoard && (
            <CardChecklist
              checklist={checklist}
              setChecklist={setChecklist}
              scheduleSave={scheduleSave}
            />
          )}

          <CardFiles
            cardId={cardId}
            attachmentItems={attachmentItems}
            getAttachmentUrl={getAttachmentUrl}
            deleteAttachment={deleteAttachment}
          />
        </div>
      </div>

      {/* Per-card activity feed — stacks above this modal (Modal primitive
          is stacked-aware; only the topmost responds to Escape). */}
      <Presence value={showActivity}>
        {(_, shown) => (
          <BoardActivityModal
            open={shown}
            boardId={card.board_id}
            cardId={cardId}
            onClose={() => setShowActivity(false)}
          />
        )}
      </Presence>
    </Modal>
  )
})
