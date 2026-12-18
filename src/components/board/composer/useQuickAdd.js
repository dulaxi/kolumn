import { useMemo } from 'react'
import { planCards } from '../../../lib/composerParse'
import { useBoardStore } from '../../../store/boardStore'
import { selectBoardLabels } from '../../../store/selectors'
import { showToast } from '../../../utils/toast'

/**
 * The bar's quick add: new cards go to the board's first section, or to the
 * section picked from the @ list, with their dates, #labels (a label takes
 * the board label's own spelling), !priority and the people picked from the
 * @ list. The receipt offers Undo, which deletes what was added.
 */
export default function useQuickAdd(boardId) {
  const columns = useBoardStore((s) => s.columns)
  const boardLabels = useBoardStore(selectBoardLabels(boardId))

  const firstColumn = useMemo(() => {
    let first = null
    for (const id in columns) {
      const c = columns[id]
      if (c.board_id === boardId && (!first || c.position < first.position)) first = c
    }
    return first
  }, [columns, boardId])

  const labelText = (label) => boardLabels.find((l) => l.text.toLowerCase() === label)?.text ?? label

  // Where a planned card goes: its picked section while that section is still
  // on this board, else the first one.
  const columnFor = (card) => {
    const picked = card.sectionId && columns[card.sectionId]
    return picked && picked.board_id === boardId ? picked : firstColumn
  }

  // Resolves to the parts addCard refused (to keep in the bar), or null when
  // nothing could be tried at all.
  const add = async (text, entities = []) => {
    const planned = planCards(text, entities, new Date())
    if (planned.some((card) => !columnFor(card))) {
      showToast.error('Add a section first')
      return null
    }
    const { addCard } = useBoardStore.getState()
    // addCard returns null without throwing (rate limit, missing board) and
    // says why itself.
    const failed = []
    const added = []
    const into = new Set()
    for (const card of planned) {
      const column = columnFor(card)
      const data = { title: card.title, dueDate: card.dueDate, labelSpecs: card.labels.map(labelText) }
      if (card.priority) data.priority = card.priority
      if (card.assignees.length) data.assignees = card.assignees
      const id = await addCard(boardId, column.id, data)
      if (id) {
        added.push(id)
        into.add(column.title)
      } else {
        failed.push(card.part)
      }
    }
    if (added.length) {
      const n = added.length
      const where = into.size === 1 ? ` to ${[...into][0]}` : ''
      showToast.undoable(n === 1 ? `Added${where}` : `Added ${n} cards${where}`, () => {
        const { deleteCard } = useBoardStore.getState()
        for (const id of added) deleteCard(id, { silent: true })
      })
    }
    return failed
  }

  return { firstColumn, columnFor, labelText, add }
}
