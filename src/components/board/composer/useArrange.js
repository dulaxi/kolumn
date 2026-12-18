import { useBoardStore } from '../../../store/boardStore'
import { sectionCards, sortOrder, groupOrder, positionChanges } from '../../../lib/boardArrange'
import { showToast } from '../../../utils/toast'

// Moves cards to the positions in `map` ({ [id]: position }) here, then
// saves them as a drag does. Cards gone since are skipped.
function place(map) {
  const ids = Object.keys(map).filter((id) => useBoardStore.getState().cards[id])
  if (!ids.length) return
  useBoardStore.setState((s) => {
    const cards = { ...s.cards }
    for (const id of ids) cards[id] = { ...cards[id], position: map[id] }
    return { cards }
  })
  useBoardStore.getState().persistCardPositions(ids)
}

/**
 * The composer's local tools (`tool.local` in the catalog): /sort reorders
 * one section, /group keeps each section and puts its cards that share a
 * label, person or priority together. No AI; the receipt's Undo puts the
 * old order back.
 */
export default function useArrange(boardId) {
  const run = (tool, values) => {
    const s = useBoardStore.getState()
    const sections = Object.values(s.columns)
      .filter((c) => c.board_id === boardId)
      .sort((a, b) => a.position - b.position)
    let targets = sections
    if (tool.local === 'sort') {
      const section = sections.find((c) => c.title === values.column)
      if (!section) {
        showToast.error(`There's no section called ${values.column}`)
        return
      }
      targets = [section]
    }
    const labelsOf = (card) => [...(s.cardLabels[card.id] || [])].map((id) => s.labels[id]?.text).filter(Boolean)
    const after = {}
    const before = {}
    for (const section of targets) {
      const current = sectionCards(s.cards, section.id)
      const ordered = tool.local === 'sort' ? sortOrder(current, values.field) : groupOrder(current, values.by, labelsOf)
      const change = positionChanges(current, ordered)
      Object.assign(after, change.after)
      Object.assign(before, change.before)
    }
    const field = String(tool.local === 'sort' ? values.field : values.by).toLowerCase()
    if (!Object.keys(after).length) {
      showToast.info(tool.local === 'sort' ? `${targets[0].title} is already in that order` : `Cards are already grouped by ${field}`)
      return
    }
    place(after)
    const done = tool.local === 'sort' ? `Sorted ${targets[0].title} by ${field}` : `Grouped cards by ${field}`
    showToast.undoable(done, () => place(before))
  }

  return { run }
}
