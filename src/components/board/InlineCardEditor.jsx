import { useEffect, useRef } from 'react'

import { CalendarDot, CheckCircle, CheckSquare, FileText, Tag, X } from '@phosphor-icons/react'
import { useBoardStore } from '../../store/boardStore'
import { useAuthStore } from '../../store/authStore'
import DynamicIcon from './DynamicIcon'
import IconPicker from './IconPicker'
import { useMenuState } from '../../hooks/useMenuState'
import { useCardEditState } from '../../hooks/useCardEditState'
import { useBoardMembers } from '../../hooks/useBoardMemberNames'
import { PRIORITY_OPTIONS } from '../../constants/colors'
import CalendarPicker from '../ui/Calendar'
import { focusAfterRemove } from '../../utils/focusAfterRemove'
import { formatDueDateLabel, dueDateOutlineClass, parseDueDate } from '../../utils/dateUtils'
import { CARD_CHIP, TOUCH_SHOW, NAMED_REVEAL_MOTION } from '../../constants/buttonStyles'
import AssigneePicker from './cardDetail/AssigneePicker'
import LabelAutocomplete from './LabelAutocomplete'
import PriorityMenu from './PriorityMenu'
import Popover from '../ui/Popover'
import Tooltip from '../ui/Tooltip'
import Button from '../ui/Button'
import Textarea from '../ui/Textarea'
import { selectCardLabels } from '../../store/selectors'
import { usePresenceStore } from '../../store/presenceStore'
import { deleteCardOnUnload } from '../../lib/deleteCardOnUnload'

/**
 * InlineCardEditor — matches the new Card.jsx layout 1:1.
 * Every visual element is the same, but each is editable:
 *   - Icon container → click opens IconPicker
 *   - Title → inline input inside the title row
 *   - Check circle → priority color, click cycles priority
 *   - Labels row → label chips from store + LabelAutocomplete
 *   - Bottom row → date pill, checklist, assignee avatar (all clickable)
 *   - Description textarea appears inline when focused
 */
export default function InlineCardEditor({ cardId: rawCardId, onDone }) {
  const resolvedId = useBoardStore((s) => s._tempIdMap?.[rawCardId] || rawCardId)
  const card = useBoardStore((s) => s.cards[s._tempIdMap?.[rawCardId] || rawCardId])
  const updateCard = useBoardStore((s) => s.updateCard)
  const deleteCard = useBoardStore((s) => s.deleteCard)
  const addLabelToCard = useBoardStore((s) => s.addLabelToCard)
  const removeLabelFromCard = useBoardStore((s) => s.removeLabelFromCard)
  const activeBoardId = useBoardStore((s) => s.activeBoardId)
  const profile = useAuthStore((s) => s.profile)

  const setViewingCard = usePresenceStore((s) => s.setViewingCard)
  useEffect(() => {
    setViewingCard(resolvedId)
    return () => setViewingCard(null)
  }, [resolvedId, setViewingCard])

  const isExistingCard = !!card?.id && !card?._optimistic

  // For existing (already-persisted) cards, labels come from the store.
  // useBoardStore selector must be called unconditionally — use resolvedId
  // and let the selector return EMPTY_LABELS if the card isn't found.
  const persistedLabels = useBoardStore(selectCardLabels(resolvedId))

  const {
    title, setTitle,
    assignees, setAssignees,
    priority, setPriority,
    dueDate, setDueDate,
    pendingLabels, setPendingLabels,
    description, setDescription,
    checklist,
  } = useCardEditState(card, { treatUntitledAsEmpty: true })

  // Description is always present as a one-line field that grows with
  // content — no reveal toggle, so nothing jumps on click.
  const iconBtnRef = useRef(null)
  const members = useBoardMembers(card)
  // useMenuState fires onClose synchronously before unmount, so we can
  // hand control to LabelAutocomplete here to flush its typed text
  // before its DOM node disappears (the input's onBlur is too late —
  // by then the input is already unmounted).
  const labelAutocompleteRef = useRef(null)
  const labelBtnRef = useRef(null)
  const [openMenu, setOpenMenu] = useMenuState((closingMenu) => {
    if (closingMenu === 'label') labelAutocompleteRef.current?.commit()
  })

  const titleRef = useRef(null)
  const descriptionRef = useRef(null)
  const rootRef = useRef(null)

  // Track pending labels to flush once the tempId resolves to a real card ID.
  const pendingLabelsRef = useRef(pendingLabels)
  pendingLabelsRef.current = pendingLabels

  useEffect(() => {
    if (titleRef.current) titleRef.current.focus()
  }, [])

  // Flush pendingLabels once the optimistic card becomes a real persisted card.
  // resolvedId changes from tempId → realId when _tempIdMap is updated.
  useEffect(() => {
    if (!resolvedId || resolvedId === rawCardId) return
    // resolvedId is now the real card ID
    const toFlush = pendingLabelsRef.current
    if (toFlush.length === 0) return
    for (const p of toFlush) {
      addLabelToCard(resolvedId, p.text, p.color)
    }
    setPendingLabels([])
  }, [resolvedId]) // eslint-disable-line react-hooks/exhaustive-deps

  // Closed some other way (another card opened, + pressed again, board
  // switched): behave like Esc — keep what was typed, drop a task left
  // blank. The check waits a tick so StrictMode's dev-only unmount/remount
  // doesn't count as leaving.
  const closedRef = useRef(false)
  const mountedRef = useRef(false)
  const leaveRef = useRef(null)
  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      setTimeout(() => {
        if (!mountedRef.current && !closedRef.current) leaveRef.current?.()
      }, 0)
    }
  }, [])

  // Tab close / reload: see unloadRef.current below.
  const unloadRef = useRef(null)
  useEffect(() => {
    const onHide = () => unloadRef.current?.()
    window.addEventListener('pagehide', onHide)
    return () => window.removeEventListener('pagehide', onHide)
  }, [])

  if (!card) return null

  const priOption = PRIORITY_OPTIONS.find((p) => p.value === priority) || PRIORITY_OPTIONS[1]

  // Combined display: persisted labels (from store) for existing cards,
  // or pending labels for new (optimistic) cards.
  const displayedLabels = isExistingCard
    ? persistedLabels.map((l) => ({ key: l.id, text: l.text, color: l.color, persistedId: l.id }))
    : pendingLabels.map((p, i) => ({ key: `pending-${i}-${p.text}`, text: p.text, color: p.color, pendingIdx: i }))

  const boardIdForLabels = card?.board_id || activeBoardId

  const isBlank = () => !title.trim() && !description.trim() && !dueDate
    && assignees.length === 0 && pendingLabels.length === 0 && checklist.length === 0

  // A draft with no title but something else in it (a description, a date)
  // is kept as an "Untitled task", as the card dialog does — dropping the
  // rest because the title was empty lost what was typed.
  const persist = () => {
    if (isBlank()) return
    updateCard(resolvedId, {
      title: title.trim() || 'Untitled task',
      assigneeRefs: assignees,
      priority,
      due_date: dueDate || null,
      description: description.trim(),
      checklist,
    })
    // If real ID is already resolved, flush any pending labels immediately.
    if (resolvedId !== rawCardId && pendingLabels.length > 0) {
      for (const p of pendingLabels) {
        addLabelToCard(resolvedId, p.text, p.color)
      }
      setPendingLabels([])
    }
  }

  const finish = () => {
    closedRef.current = true
    onDone()
  }

  // An untouched draft goes quietly; one with content gets the undo toast.
  const discard = () => {
    deleteCard(resolvedId, { silent: isBlank() })
    finish()
  }

  const handleSave = () => {
    persist()
    finish()
  }

  leaveRef.current = () => {
    if (isBlank()) deleteCard(resolvedId, { silent: true })
    else persist()
  }

  // Closing the tab or reloading never unmounts the editor, so the leave
  // path above can't run: a blank draft is deleted with a request the
  // browser finishes after the page is gone.
  unloadRef.current = () => {
    if (closedRef.current || !isBlank()) return
    deleteCardOnUnload(resolvedId, useAuthStore.getState().session?.access_token)
  }

  const handleKeyDown = (e) => {
    // Keys bubble here from every child, portalled menus included: one a
    // child already handled (the label search's Enter) or an IME's
    // confirm-Enter isn't the editor's.
    if (e.defaultPrevented || e.nativeEvent.isComposing || e.keyCode === 229) return
    if (e.key === 'Enter' && !e.shiftKey) {
      // Only the title and description send; Enter on a button presses it.
      if (e.target !== titleRef.current && e.target !== descriptionRef.current) return
      e.preventDefault()
      handleSave()
    }
    if (e.key === 'Escape') {
      // Esc on a task you typed nothing into throws it away, like Discard.
      // It used to save, leaving an "Untitled task" card on the board.
      if (isBlank()) { discard(); return }
      handleSave()
    }
  }

  const dueDateObj = dueDate ? parseDueDate(dueDate) : null
  const hasChecklist = checklist.length > 0

  return (
    <div
      ref={rootRef}
      onKeyDown={handleKeyDown}
      // Same frame and metrics as CardVisual (card-face B) so a saved card
      // never changes shape; the themed raised shadow is the "editing"
      // affordance. No transition-all — animating our own size changes is
      // what made the editor feel wonky.
      className="animate-rise-in w-full flex flex-col gap-3 rounded-2xl border border-[var(--color-mist)] p-3.5 text-left bg-[var(--surface-card)] shadow-[var(--shadow-raised)]"
    >
      {/* Top row: icon + title + check (priority) */}
      <div className="flex items-center gap-2.5">
        {/* Icon — click to open picker */}
        <div className="relative" data-menu-root>
          <button
            type="button"
            ref={iconBtnRef}
            onClick={() => setOpenMenu(openMenu === 'icon' ? null : 'icon')}
            aria-label="Change icon"
            className="flex w-9 h-9 shrink-0 items-center justify-center rounded-lg bg-[var(--fill-secondary)] hover:bg-[var(--fill-secondary-hover)] transition-colors duration-[var(--dur-hover)] ease-hover cursor-pointer"
          >
            <div className="w-5 h-5 flex items-center justify-center">
              {card.icon ? (
                <DynamicIcon name={card.icon} className="w-5 h-5 text-[var(--text-primary)]" />
              ) : (
                <FileText className="text-[var(--text-secondary)]" />
              )}
            </div>
          </button>
          {openMenu === 'icon' && (
            <IconPicker
              anchorRef={iconBtnRef}
              value={card.icon}
              onChange={(icon) => { updateCard(resolvedId, { icon }); setOpenMenu(null) }}
              onClose={() => setOpenMenu(null)}
            />
          )}
        </div>

        {/* Title + labels */}
        <div className="flex min-w-0 grow flex-col gap-0.5">
          <div className="flex min-w-0 items-center gap-1.5">
            <input
              ref={titleRef}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Task name"
              aria-label="Task name"
              className="flex-1 min-w-0 text-body font-[450] text-[var(--text-primary)] bg-transparent border-none focus:outline-none placeholder-[var(--text-faint)]"
            />
            {/* Priority check circle — cycles priority on click */}
            <PriorityMenu
              open={openMenu === 'priority'}
              onOpenChange={(next) => setOpenMenu(next ? 'priority' : null)}
              value={priority}
              onChange={(value) => { setPriority(value); setOpenMenu(null) }}
              className="shrink-0"
            >
              <Tooltip content={`Priority: ${priOption.label}`}>
                <button
                  type="button"
                  onClick={() => setOpenMenu(openMenu === 'priority' ? null : 'priority')}
                  aria-label="Set priority"
                >
                  <CheckCircle className="w-[18px] h-[18px] transition-colors duration-[var(--dur-hover)] ease-hover text-[var(--text-secondary)]" />
                </button>
              </Tooltip>
            </PriorityMenu>
          </div>

          {/* Labels already on the card, as on the card face. Adding one is
              the "Label" chip in the bottom row (owner's pick 2026-12-09):
              the lone + that used to sit here read as a stray glyph. */}
          {displayedLabels.length > 0 && (
            <div className="flex items-center gap-1.5 text-caption text-[var(--text-secondary)] flex-wrap">
            {displayedLabels.map((d) => (
              <span key={d.key} data-row="" className="relative inline-flex items-center group/label">
                <span className="text-[var(--text-secondary)] lowercase">/{d.text}</span>
                <button
                  type="button"
                  data-row-remove=""
                  onClick={(e) => {
                    // Focus goes to the next label's remove, else the
                    // Label chip, not <body> (audit A22).
                    focusAfterRemove(e.currentTarget, { fallback: () => labelBtnRef.current })
                    if (isExistingCard) removeLabelFromCard(resolvedId, d.persistedId)
                    else setPendingLabels(pendingLabels.filter((_, i) => i !== d.pendingIdx))
                  }}
                  aria-label={`Remove label ${d.text}`}
                  className={`ml-0.5 opacity-0 group-hover/label:opacity-100 focus-visible:opacity-100 ${TOUCH_SHOW} text-[var(--text-secondary)] hover:text-[var(--text-danger)] ${NAMED_REVEAL_MOTION}`}
                >
                  <X data-icon-exempt="tick" className="w-2.5 h-2.5" />
                </button>
              </span>
            ))}
            </div>
          )}
        </div>
      </div>

      {/* Description — always one line, auto-grows with content */}
      <Textarea
        ref={descriptionRef}
        variant="bare"
        autoGrow
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Add a description…"
        aria-label="Description"
        rows={1}
        className="text-footnote leading-[18px] text-[var(--text-secondary)] overflow-hidden"
      />

      {/* Bottom row: date pill / checklist / assignee */}
      <div className="flex items-center justify-between text-caption text-[var(--text-muted)]">
        <div className="flex items-center gap-1">
          {/* Date */}
          <Popover
            open={openMenu === 'date'}
            onOpenChange={(next) => setOpenMenu(next ? 'date' : null)}
            placement="bottom-start"
            portal
            panel={
              <CalendarPicker
                value={dueDate ? dueDate.split('T')[0] : ''}
                onChange={(iso) => {
                  setDueDate(iso ? `${iso}T23:59:59` : '')
                  setOpenMenu(null)
                }}
              />
            }
          >
            {/* One chip for both states (CARD_CHIP, same as the card face),
                so picking or clearing a date never shifts the row. The
                icon carries the overdue / today / later hue. */}
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === 'date' ? null : 'date')}
              aria-label={dueDateObj ? 'Change due date' : 'Set due date'}
              className={`${CARD_CHIP} hover:bg-[var(--fill-secondary-hover)] transition-colors duration-[var(--dur-hover)] ease-hover cursor-pointer`}
            >
              <CalendarDot size={16} className={dueDateObj ? dueDateOutlineClass(dueDateObj) : ''} />
              {dueDateObj ? formatDueDateLabel(dueDateObj) : 'Deadline'}
            </button>
          </Popover>

          {/* Label — same chip as Deadline; opens the label menu under it */}
          <span className="relative" data-menu-root>
            <button
              type="button"
              ref={labelBtnRef}
              onClick={() => setOpenMenu(openMenu === 'label' ? null : 'label')}
              aria-label="Add label"
              aria-expanded={openMenu === 'label'}
              className={`${CARD_CHIP} hover:bg-[var(--fill-secondary-hover)] transition-colors duration-[var(--dur-hover)] ease-hover cursor-pointer`}
            >
              <Tag size={16} />
              Label
            </button>
            {openMenu === 'label' && (
              <LabelAutocomplete
                variant="menu"
                anchorRef={labelBtnRef}
                ref={labelAutocompleteRef}
                boardId={boardIdForLabels}
                excludeIds={isExistingCard ? persistedLabels.map((l) => l.id) : []}
                onPick={(l) => {
                  if (isExistingCard) addLabelToCard(resolvedId, l.text, l.color)
                  else setPendingLabels([...pendingLabels, { text: l.text, color: l.color }])
                  setOpenMenu(null)
                }}
                onCreate={(text, color) => {
                  if (isExistingCard) addLabelToCard(resolvedId, text, color)
                  else setPendingLabels([...pendingLabels, { text, color }])
                  setOpenMenu(null)
                }}
                onManage={() => {
                  setOpenMenu(null)
                  window.dispatchEvent(new CustomEvent('kolumn:open-label-manager'))
                }}
                onClose={() => setOpenMenu(null)}
              />
            )}
          </span>

          {/* Checklist counter — only show if items */}
          {hasChecklist && (
            <span className={CARD_CHIP}>
              <CheckSquare size={16} />
              {checklist.filter((i) => i.done).length}/{checklist.length}
            </span>
          )}
        </div>

        <AssigneePicker
          assignees={assignees}
          setAssignees={setAssignees}
          members={members}
          profile={profile}
          open={openMenu === 'assignee'}
          onOpenChange={(next) => setOpenMenu(next === 'assignee' ? 'assignee' : null)}
          size="sm"
          placement="top-end"
        />
      </div>

      {/* Actions — design-system Button primitives */}
      <div className="flex items-center justify-end gap-2">
        <Button variant="secondary" size="sm" onClick={discard}>
          Discard
        </Button>
        <Button variant="primary" size="sm" onClick={handleSave}>
          Save
        </Button>
      </div>
    </div>
  )
}
