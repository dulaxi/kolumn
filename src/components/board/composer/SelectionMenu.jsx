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

const EMPTY = []
const DATE_FORMAT = 'yyyy-MM-dd'

export function memberName(m) {
  return m.profiles?.display_name || m.profiles?.email?.split('@')[0] || ''
}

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
  // stay quiet when none do.
  const run = async (targets, job, isDone) => {
    setOpen(false)
    try {
      await Promise.all(targets.map(job))
    } catch (err) {
      logError('Bulk card update failed:', err)
    }
    const state = useBoardStore.getState()
    const done = targets.filter((id) => isDone(id, state)).length
    if (done > 0) showToast.success(`Updated ${done} ${done === 1 ? 'card' : 'cards'}`)
  }

  const setDue = (date) => {
    const due = date ? format(date, DATE_FORMAT) : null
    const { cards, updateCard } = useBoardStore.getState()
    const targets = ids.filter((id) => (cards[id]?.due_date || null) !== due)
    return run(targets, (id) => updateCard(id, { due_date: due }),
      (id, s) => (s.cards[id]?.due_date || null) === due)
  }

  const assign = (name) => {
    const { cards, updateCard } = useBoardStore.getState()
    const want = name || ''
    const patch = name ? { assignees: [name], assignee_name: name } : { assignees: [], assignee_name: '' }
    const targets = ids.filter((id) => (cards[id]?.assignee_name || '') !== want)
    return run(targets, (id) => updateCard(id, patch),
      (id, s) => (s.cards[id]?.assignee_name || '') === want)
  }

  const addLabel = (label) => {
    const { addLabelToCard } = useBoardStore.getState()
    const has = (id, s) => selectCardLabels(id)(s).some((l) => l.id === label.id)
    const targets = ids.filter((id) => !has(id, useBoardStore.getState()))
    return run(targets, (id) => addLabelToCard(id, label.text, label.color), has)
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
      <Button variant="ghost" size="sm" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {count} {noun}
        <CaretDown size={12} data-icon-exempt="disclosure" aria-hidden="true" className="text-[var(--text-secondary)]" />
      </Button>
    </Menu>
  )
}
