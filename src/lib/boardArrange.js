// The composer's /sort and /group, done on the board itself (no AI). Pure:
// these take cards and return them in a new order; useArrange writes it.
import { dueDay } from '../utils/dateUtils'

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 }
const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true })

const personOf = (card) => (card.assignee_name || card.assignees?.[0] || '').trim() || null

// Compare two keys with "nothing" last.
const nullsLast = (cmp) => (a, b) => {
  if (a == null && b == null) return 0
  if (a == null) return 1
  if (b == null) return -1
  return cmp(a, b)
}
const text = nullsLast((a, b) => collator.compare(a, b))
const number = nullsLast((a, b) => a - b)

// /sort's fields (the form's choices): the key and how keys compare.
const SORT_FIELDS = {
  'Due date': { key: (c) => dueDay(c.due_date), cmp: text },
  Priority: { key: (c) => PRIORITY_RANK[c.priority] ?? null, cmp: number },
  Assignee: { key: personOf, cmp: text },
  Title: { key: (c) => c.title?.trim() || null, cmp: text },
}

// One section's cards in board order.
export function sectionCards(cards, columnId) {
  return Object.values(cards)
    .filter((c) => c.column_id === columnId && !c.archived)
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
}

// /sort: the cards ordered by the field; ties keep their order.
export function sortOrder(cards, field) {
  const f = SORT_FIELDS[field] ?? SORT_FIELDS['Due date']
  return cards.map((card, i) => ({ card, i, k: f.key(card) }))
    .sort((a, b) => f.cmp(a.k, b.k) || a.i - b.i)
    .map((x) => x.card)
}

// /group: cards that share a label (or person, or priority) next to each
// other, without leaving their section. Groups come in the order they first
// appear (priority: high, medium, low); cards with none come last. A card
// with several labels goes with its first label, A to Z. `labelsOf(card)`
// gives a card's label names.
export function groupOrder(cards, by, labelsOf = () => []) {
  const keyOf = {
    Label: (c) => [...labelsOf(c)].sort(collator.compare)[0]?.toLowerCase() ?? null,
    Assignee: (c) => personOf(c)?.toLowerCase() ?? null,
    Priority: (c) => c.priority || null,
  }[by] ?? (() => null)
  const groups = new Map()
  for (const card of cards) {
    const k = keyOf(card)
    if (!groups.has(k)) groups.set(k, [])
    groups.get(k).push(card)
  }
  let keys = [...groups.keys()].filter((k) => k != null)
  if (by === 'Priority') keys.sort((a, b) => (PRIORITY_RANK[a] ?? 9) - (PRIORITY_RANK[b] ?? 9))
  if (groups.has(null)) keys.push(null)
  return keys.flatMap((k) => groups.get(k))
}

// The new positions for one section: its cards in `ordered`, given the
// section's own positions in turn (renumbered 0, 1, 2… if two cards share
// one). Returns { [id]: position } for the cards that move, and the same
// for where they were.
export function positionChanges(current, ordered) {
  let slots = current.map((c) => c.position ?? 0).sort((a, b) => a - b)
  if (new Set(slots).size !== slots.length) slots = slots.map((_, i) => i)
  const after = {}
  const before = {}
  ordered.forEach((card, i) => {
    if (card.position !== slots[i]) {
      after[card.id] = slots[i]
      before[card.id] = card.position
    }
  })
  return { after, before }
}
