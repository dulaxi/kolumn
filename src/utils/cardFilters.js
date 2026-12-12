import { isToday, isPast, isThisWeek } from 'date-fns'
import { parseDueDate } from './dateUtils'

export function filterCards(cards, filters) {
  if (!filters) return cards

  return cards.filter((card) => {
    if (filters.priority?.length && !filters.priority.includes(card.priority)) return false
    if (filters.assignee) {
      // Multi-assignee: card matches if any assignee name equals the filter.
      // Fall back to legacy single assignee_name for un-migrated cards.
      const names = (card.assignees && card.assignees.length)
        ? card.assignees
        : (card.assignee_name ? [card.assignee_name] : [])
      if (!names.some((n) => n === filters.assignee)) return false
    }
    if (filters.label?.length) {
      const cardLabelTexts = card._labelTexts || []
      if (!cardLabelTexts.some((t) => filters.label.includes(t))) return false
    }
    if (filters.due) {
      const d = card.due_date ? parseDueDate(card.due_date) : null
      if (filters.due === 'overdue' && !(d && isPast(d) && !isToday(d))) return false
      if (filters.due === 'today' && !(d && isToday(d))) return false
      if (filters.due === 'this_week' && !(d && isThisWeek(d))) return false
      if (filters.due === 'no_date' && d) return false
    }
    return true
  })
}

// How many of a board's cards a filter leaves (every column, every page of
// a long column), the way Column applies it: label texts resolved from the
// store's cardLabels / labels. For the filter change announcement (audit A19).
export function countFilteredCards({ cards, columns, cardLabels = {}, labels = {} }, boardId, filters) {
  const columnIds = new Set(Object.values(columns).filter((c) => c.board_id === boardId).map((c) => c.id))
  const onBoard = Object.values(cards)
    .filter((c) => columnIds.has(c.column_id) && !c.archived)
    .map((c) => ({
      ...c,
      _labelTexts: [...(cardLabels[c.id] || new Set())].map((lid) => labels[lid]?.text).filter(Boolean),
    }))
  return filterCards(onBoard, filters).length
}
