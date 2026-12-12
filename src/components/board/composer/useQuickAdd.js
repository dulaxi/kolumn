import { useMemo } from 'react'
import { parseQuickAdd, splitQuickAdd } from '../../../lib/composerParse'
import { useBoardStore } from '../../../store/boardStore'
import { selectBoardLabels } from '../../../store/selectors'
import { showToast } from '../../../utils/toast'

/**
 * The bar's quick add: new cards go to the board's first section, with their
 * dates and #labels (a label takes the board label's own spelling). The
 * receipt offers Undo, which deletes what was added.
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

  // Resolves to the parts addCard refused (to keep in the bar), or null when
  // nothing could be tried at all.
  const add = async (value) => {
    if (!firstColumn) {
      showToast.error('Add a section first')
      return null
    }
    const { addCard } = useBoardStore.getState()
    // addCard returns null without throwing (rate limit, missing board) and
    // says why itself.
    const failed = []
    const added = []
    for (const part of splitQuickAdd(value)) {
      const { title, dueDate, labels } = parseQuickAdd(part, new Date())
      const id = await addCard(boardId, firstColumn.id, { title, dueDate, labelSpecs: labels.map(labelText) })
      if (id) added.push(id)
      else failed.push(part)
    }
    if (added.length) {
      const n = added.length
      showToast.undoable(n === 1 ? `Added to ${firstColumn.title}` : `Added ${n} cards to ${firstColumn.title}`, () => {
        const { deleteCard } = useBoardStore.getState()
        for (const id of added) deleteCard(id, { silent: true })
      })
    }
    return failed
  }

  return { firstColumn, labelText, add }
}
