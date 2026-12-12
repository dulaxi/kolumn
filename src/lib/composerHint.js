import { dueDay } from '../utils/dateUtils'
import { dayKey, weekRange } from './composerPreview'

export function smartHint(cards, columns, now) {
  const boardColumns = new Set(columns.map((c) => c.id))
  const open = cards.filter((c) => !c.completed && c.due_date && boardColumns.has(c.column_id))
  const today = dayKey(now)
  const overdue = open.filter((c) => dueDay(c.due_date) < today).length
  if (overdue) {
    return { text: `${overdue === 1 ? '1 card is' : `${overdue} cards are`} overdue`, cmd: '/triage' }
  }
  const { to } = weekRange(now)
  const week = open.filter((c) => dueDay(c.due_date) >= today && dueDay(c.due_date) <= to).length
  if (week) return { text: `${week} ${week === 1 ? 'card' : 'cards'} due this week`, cmd: '/week' }
  return { text: '', cmd: null }
}
