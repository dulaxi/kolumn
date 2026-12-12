const SCALARS = ['title', 'description', 'column_id', 'position', 'due_date', 'priority', 'assignee_name', 'completed']
const ARRAYS = ['assignees']
// Fields undoPlan can write back. Labels are compared but never restored:
// they live in a join table.
const RESTORABLE = [...SCALARS, ...ARRAYS]

import { dueDay } from '../utils/dateUtils'

const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)

function snapCard(card, labelsByCard) {
  const out = {}
  for (const f of SCALARS) out[f] = card[f] ?? null
  out.due_date = dueDay(card.due_date)
  for (const f of ARRAYS) out[f] = Array.isArray(card[f]) ? [...card[f]] : []
  out.labels = (labelsByCard?.get(card.id) || []).map((l) => String(l).toLowerCase()).sort()
  return out
}

// { [cardId]: editable fields } — a deep copy, safe to keep across a run.
export function takeSnapshot(cards, labelsByCard) {
  const snap = {}
  for (const c of cards) snap[c.id] = snapCard(c, labelsByCard)
  return snap
}

export function diffSnapshot(before, afterCards, labelsByCard) {
  const after = takeSnapshot(afterCards, labelsByCard)
  const changed = []
  const created = []
  const deleted = []
  for (const id of Object.keys(after)) {
    if (!(id in before)) created.push(id)
    else if (!same(before[id], after[id])) changed.push(id)
  }
  for (const id of Object.keys(before)) if (!(id in after)) deleted.push(id)
  return { changed, created, deleted }
}

// Steps that put the board back as it was before the run, without trampling
// anything done since: a field is restored only while it still holds the
// value the run left. Cards the run created are deleted (if still there).
// Deleted cards and labels can't be restored from here. The fourth argument
// (current labels) is accepted for symmetry with diffSnapshot and unused.
export function undoPlan(before, run, now, _labelsByCard) {
  const current = takeSnapshot(now)
  const plan = []
  for (const id of Object.keys(run)) {
    if (!(id in before)) {
      if (id in current) plan.push({ id, op: 'delete' })
      continue
    }
    if (!(id in current)) continue
    const fields = {}
    for (const f of RESTORABLE) {
      if (same(before[id][f], run[id][f])) continue // the run left it alone
      if (!same(current[id][f], run[id][f])) continue // edited since — keep theirs
      fields[f] = before[id][f]
    }
    if (Object.keys(fields).length) plan.push({ id, op: 'update', fields })
  }
  return plan
}
