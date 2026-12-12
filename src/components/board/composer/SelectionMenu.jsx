import { useState } from 'react'
import { CalendarBlank, CaretDown, Tag, UserPlus, X } from '@phosphor-icons/react'
import { addDays, format, nextMonday } from 'date-fns'
import Button from '../../ui/Button'
import Menu from '../../ui/Menu'
import { useBoardStore } from '../../../store/boardStore'
import { useBoardSharingStore } from '../../../store/boardSharingStore'
import { useCardSelection, useSelectedCardIds } from '../../../store/cardSelection'
import { selectBoardLabels, selectCardLabels } from '../../../store/selectors'
import { showToast } from '../../../utils/toast'
import { logError } from '../../../utils/logger'
import { dueDay } from '../../../utils/dateUtils'
import { memberName } from '../../../utils/members'

const EMPTY = []
const DATE_FORMAT = 'yyyy-MM-dd'

// Empty is empty: null, '' and [] all mean "not set".
const norm = (v) => (v == null || v === '' || (Array.isArray(v) && !v.length) ? null : v)
const same = (a, b) => JSON.stringify(norm(a)) === JSON.stringify(norm(b))

// "N cards ⌄" — bulk actions for the cards picked on the board. Lives in the
// composer bar's row (selectionSlot); the selection stays after an action so
// several can be applied in a row.
export default function SelectionMenu({ boardId }) {
  const ids = useSelectedCardIds(boardId)
  const labels = useBoardStore(selectBoardLabels(boardId))
  const members = useBoardSharingStore((s) => s.boardMembers[boardId]) || EMPTY
  const [open, setOpen] = useState(false)

  if (ids.length === 0) return null

  const count = ids.length
  const noun = count === 1 ? 'card' : 'cards'
  const names = members.map(memberName).filter(Boolean)

  // The store never rejects: a failed write rolls back, toasts its own error
  // and resolves. So count the cards whose state now matches the intent, and
  // stay quiet when none do. Undo puts back what those cards had (`restore`).
  const run = async (targets, job, isDone, restore) => {
    setOpen(false)
    try {
      await Promise.all(targets.map(job))
    } catch (err) {
      logError('Bulk card update failed:', err)
    }
    const state = useBoardStore.getState()
    const done = targets.filter((id) => isDone(id, state))
    if (done.length > 0) {
      showToast.undoable(`Updated ${done.length} ${done.length === 1 ? 'card' : 'cards'}`, () => done.forEach(restore))
    }
  }

  // Each target's fields as they are now, for Undo.
  const before = (targets, fields) => {
    const { cards } = useBoardStore.getState()
    return Object.fromEntries(targets.map((id) => [id, Object.fromEntries(fields.map((f) => [f, cards[id]?.[f] ?? null]))]))
  }
  // Undo writes a field back only while the card still holds what the action
  // wrote — an edit made since is kept (the same rule as the composer's runs).
  const restoreFields = (prev, wrote) => (id) => {
    const { cards, updateCard } = useBoardStore.getState()
    const fields = {}
    for (const f of Object.keys(prev[id])) {
      if (f === 'due_date' ? dueDay(cards[id]?.[f]) === dueDay(wrote[f]) : same(cards[id]?.[f], wrote[f])) fields[f] = prev[id][f]
    }
    if (Object.keys(fields).length) updateCard(id, fields)
  }

  const setDue = (date) => {
    const due = date ? format(date, DATE_FORMAT) : null
    const { cards, updateCard } = useBoardStore.getState()
    const targets = ids.filter((id) => dueDay(cards[id]?.due_date) !== due)
    return run(targets, (id) => updateCard(id, { due_date: due }),
      (id, s) => dueDay(s.cards[id]?.due_date) === due, restoreFields(before(targets, ['due_date']), { due_date: due }))
  }

  const assign = (name) => {
    const { cards, updateCard } = useBoardStore.getState()
    const want = name || ''
    const patch = name ? { assignees: [name], assignee_name: name } : { assignees: [], assignee_name: '' }
    const targets = ids.filter((id) => (cards[id]?.assignee_name || '') !== want)
    const prev = before(targets, ['assignees', 'assignee_name'])
    for (const id of targets) {
      prev[id].assignees = prev[id].assignees || []
      prev[id].assignee_name = prev[id].assignee_name || ''
    }
    return run(targets, (id) => updateCard(id, patch),
      (id, s) => (s.cards[id]?.assignee_name || '') === want, restoreFields(prev, patch))
  }

  const addLabel = (label) => {
    const { addLabelToCard } = useBoardStore.getState()
    const has = (id, s) => selectCardLabels(id)(s).some((l) => l.id === label.id)
    const targets = ids.filter((id) => !has(id, useBoardStore.getState()))
    return run(targets, (id) => addLabelToCard(id, label.text, label.color), has,
      (id) => { const s = useBoardStore.getState(); if (has(id, s)) s.removeLabelFromCard(id, label.id) })
  }

  const today = new Date()

  return (
    <Menu
      open={open}
      onOpenChange={setOpen}
      placement="top-start"
      panelClassName="w-[240px]"
      panel={
        <>
          <Menu.Label>{count} {noun}</Menu.Label>
          <Menu.Sub label="Set due date" icon={<CalendarBlank />}>
            <Menu.Item onSelect={() => setDue(today)}>Today</Menu.Item>
            <Menu.Item onSelect={() => setDue(addDays(today, 1))}>Tomorrow</Menu.Item>
            <Menu.Item onSelect={() => setDue(nextMonday(today))}>Next week</Menu.Item>
            <Menu.Item onSelect={() => setDue(null)}>No date</Menu.Item>
          </Menu.Sub>
          <Menu.Sub label="Assign" icon={<UserPlus />}>
            {names.length === 0 ? (
              <Menu.Item disabled>No members yet</Menu.Item>
            ) : (
              <>
                {names.map((name) => (
                  <Menu.Item key={name} onSelect={() => assign(name)}>{name}</Menu.Item>
                ))}
                <Menu.Divider />
                <Menu.Item onSelect={() => assign(null)}>Unassign</Menu.Item>
              </>
            )}
          </Menu.Sub>
          <Menu.Sub label="Label" icon={<Tag />}>
            {labels.length === 0 ? (
              <Menu.Item disabled>No labels yet</Menu.Item>
            ) : (
              labels.map((label) => (
                <Menu.Item key={label.id} onSelect={() => addLabel(label)}>{label.text}</Menu.Item>
              ))
            )}
          </Menu.Sub>
          <Menu.Divider />
          <Menu.Item
            icon={<X />}
            onSelect={() => { setOpen(false); useCardSelection.getState().clear() }}
          >
            Clear selection
          </Menu.Item>
        </>
      }
    >
      <Button variant="ghost" size="sm" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="px-2 gap-1 shrink-0 whitespace-nowrap">
        {count} {noun}
        <CaretDown size={16} aria-hidden="true" className="shrink-0 opacity-60" />
      </Button>
    </Menu>
  )
}
