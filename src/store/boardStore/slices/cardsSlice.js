import { capture } from '../../../lib/observability'
import { format } from 'date-fns'
import { nanoid } from 'nanoid'
import { showToast } from '../../../utils/toast'
import { supabase } from '../../../lib/supabase'
import { useAuthStore } from '../../authStore'
import { useNotificationStore } from '../../notificationStore'
import { addRecurrenceInterval, localToday, parseDueDate } from '../../../utils/dateUtils'
import { createRateLimiter, sanitizeTitle, sanitizeDescription } from '../../../utils/rateLimit'
import { logError } from '../../../utils/logger'
import { cardInsertSchema } from '../../../utils/schemas'
import { _inFlightCards, SERVER_OWNED_CARD_FIELDS, _dragEchoes, _pendingDeletes, nextPosition, pruneTempIdMap, undoableDelete, logActivity } from '../helpers'
import { buildLastMove } from '../../../lib/moveGhosts'
import { waitForRealCardId } from '../waitForRealCardId'

const cardCreateLimiter = createRateLimiter(10, 10000)   // 10 cards per 10s

// Optimistically nudge a board's cached archived-count (backs the Archived
// toggle when that board's archived rows aren't loaded). No-op if we've never
// head-counted the board — the store-derived archivedCards.length covers it then.
function bumpArchivedCount(counts, boardId, delta) {
  if (!counts || !(boardId in counts)) return counts
  return { ...counts, [boardId]: Math.max(0, (counts[boardId] || 0) + delta) }
}

const sameValue = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b)

// Fields a user can change on a temp card before its insert returns (an edit,
// an icon, a drag). updateCard skips the DB for temp ids, so the swap carries
// these onto the real card and writes them.
const LATE_EDIT_KEYS = [
  'title', 'description', 'assignee_name', 'assignees', 'assignee_refs', 'priority', 'due_date',
  'checklist', 'icon', 'completed', 'column_id', 'position',
  'recurrence_interval', 'recurrence_unit', 'recurrence_next_due',
]

// Those edits as an updateCard payload (assignees go by refs when there are
// any, else by name).
function lateEditUpdates(late) {
  const { assignee_name: _name, assignees, assignee_refs: refs, ...rest } = late
  const out = { ...rest }
  if (refs?.length) out.assigneeRefs = refs
  else if (assignees !== undefined || refs !== undefined) out.assignees = assignees ?? []
  return out
}

export const createCardsSlice = (set, get) => ({
  cards: {},
  _isDragging: false,
  _tempIdMap: {},
  _completingCards: new Set(),

  // ============================================================
  // CARD ACTIONS
  // ============================================================
  addCard: async (boardId, columnId, cardData) => {
    if (!cardCreateLimiter()) { showToast.warn('Too many tasks created — slow down'); return null }
    const state = get()
    const board = state.boards[boardId]
    if (!board) {
      logError('addCard: board not found', boardId)
      return null
    }

    // Calculate positions
    const columnCards = Object.values(state.cards)
      .filter((c) => c.column_id === columnId)
    const position = nextPosition(columnCards)

    // Optimistic local task numbers (best-guess, server reconciles)
    const localGlobalNumber = Object.values(state.cards).reduce((max, c) => Math.max(max, c.global_task_number || 0), 0) + 1
    const localTaskNumber = board.next_task_number || 1

    // Existing label ids to attach (duplicate flow). Optimistically shown on
    // the temp card; join rows are inserted once the real card id exists.
    const labelIds = Array.isArray(cardData.labelIds) ? cardData.labelIds.filter(Boolean) : []
    // {text, color} label specs (template flow — board-independent). Resolved
    // to real board labels via addLabelToCard once the card id exists.
    const labelSpecs = Array.isArray(cardData.labelSpecs)
      ? cardData.labelSpecs
          .map((s) => (typeof s === 'string' ? { text: s, color: null } : s))
          .filter((s) => s?.text)
      : []

    // Build optimistic card with temp ID
    const tempId = `temp-${crypto.randomUUID()}`
    const now = new Date().toISOString()
    const optimisticCard = {
      id: tempId,
      board_id: boardId,
      column_id: columnId,
      position,
      task_number: localTaskNumber,
      global_task_number: localGlobalNumber,
      title: sanitizeTitle(cardData.title) || 'Untitled task',
      description: sanitizeDescription(cardData.description) || '',
      assignees: (cardData.assignees || (cardData.assignee ? [cardData.assignee] : []))
        .map((n) => sanitizeTitle(n))
        .filter(Boolean),
      assignee_name: sanitizeTitle((cardData.assignees && cardData.assignees[0]) || cardData.assignee) || '',
      assignee_refs: [],
      due_date: cardData.dueDate || null,
      priority: cardData.priority || 'medium',
      icon: cardData.icon || null,
      completed: cardData.completed || false,
      checklist: cardData.checklist || [],
      created_at: now,
      updated_at: now,
      archived: false,
      _optimistic: true,
    }

    // Show card instantly
    set((s) => ({
      cards: { ...s.cards, [tempId]: optimisticCard },
      boards: { ...s.boards, [boardId]: { ...s.boards[boardId], next_task_number: localTaskNumber + 1 } },
      ...(labelIds.length ? { cardLabels: { ...s.cardLabels, [tempId]: new Set(labelIds) } } : null),
    }))
    useAuthStore.getState().markOnboardingStep('card')

    // Persist in background
    ;(async () => {
      try {
        // global_task_number is assigned authoritatively by a DB BEFORE-INSERT
        // trigger (atomic sequence) — the value we send is just an optimistic
        // placeholder the insert's returned row corrects on swap.
        const globalNumber = localGlobalNumber

        let taskNumber = localTaskNumber
        const { data: atomicNum, error: rpcError } = await supabase.rpc('next_task_number', { target_board_id: boardId })
        if (!rpcError && atomicNum != null) {
          taskNumber = atomicNum
        }

        const rawInsert = {
          board_id: boardId,
          column_id: columnId,
          position,
          task_number: taskNumber,
          global_task_number: globalNumber,
          title: optimisticCard.title,
          description: optimisticCard.description,
          assignee_name: optimisticCard.assignee_name,
          assignees: optimisticCard.assignees,
          due_date: optimisticCard.due_date,
          priority: optimisticCard.priority,
          icon: optimisticCard.icon,
          completed: optimisticCard.completed,
          checklist: optimisticCard.checklist,
        }

        const validated = cardInsertSchema.safeParse(rawInsert)
        if (!validated.success) {
          logError('Card validation failed:', validated.error.flatten())
          showToast.error('Invalid task data')
          set((s) => { const { [tempId]: _, ...rest } = s.cards; return { cards: rest } })
          return
        }

        const cardRes = await supabase.from('cards').insert(validated.data).select().single()
        if (cardRes.error || !cardRes.data) {
          logError('Failed to create card:', cardRes.error)
          showToast.error('Failed to create task')
          set((s) => { const { [tempId]: _, ...rest } = s.cards; return { cards: rest } })
          return
        }

        const realCard = cardRes.data
        capture('card_created', { board_id: boardId })

        // Swap temp card with real card; also apply any edits user made to the
        // temp card while the insert was in flight (collected in `late`, and
        // written below — updateCard never sent them for the temp id).
        const late = {}
        set((s) => {
          const tempCurrent = s.cards[tempId]
          const merged = { ...realCard }
          if (tempCurrent) {
            for (const key of LATE_EDIT_KEYS) {
              if (!sameValue(tempCurrent[key], optimisticCard[key])) {
                merged[key] = tempCurrent[key]
                late[key] = tempCurrent[key]
              }
            }
          }
          const { [tempId]: _, ...restCards } = s.cards
          // Move optimistic labels from the temp key to the real id
          const { [tempId]: tempLabels, ...restCardLabels } = s.cardLabels || {}
          return {
            cards: { ...restCards, [realCard.id]: merged },
            boards: { ...s.boards, [boardId]: { ...s.boards[boardId], next_task_number: taskNumber + 1 } },
            _tempIdMap: pruneTempIdMap({ ...(s._tempIdMap || {}), [tempId]: realCard.id }),
            ...(tempLabels ? { cardLabels: { ...restCardLabels, [realCard.id]: tempLabels } } : null),
          }
        })

        if (Object.keys(late).length) get().updateCard(realCard.id, lateEditUpdates(late))

        // Persist the label attachments now that the real id exists.
        if (labelIds.length) {
          const { error: clErr } = await supabase
            .from('card_labels')
            .insert(labelIds.map((label_id) => ({ card_id: realCard.id, label_id })))
          if (clErr) logError('Failed to persist labels on new card:', clErr)
        }
        // Template label specs: resolve/create the board label by text and
        // attach + merge store state. Sequential so same-text specs can't
        // race the label-creation RPC.
        for (const spec of labelSpecs) {
          await get().addLabelToCard(realCard.id, spec.text, spec.color)
        }

        logActivity(realCard.id, 'created', null)
      } catch (err) {
        logError('addCard background persist failed:', err)
        showToast.error('Failed to create task')
        set((s) => { const { [tempId]: _, ...rest } = s.cards; return { cards: rest } })
      }
    })()

    return tempId
  },

  duplicateCard: async (cardId) => {
    const card = get().cards[cardId]
    if (!card) return null

    // Duplicate uses the source title verbatim — no "(copy)" suffix. The
    // user can rename via update_card if they want. Identical titles will
    // trigger the executor's ambiguity error on the next title-based
    // operation, which is an acceptable trade for clean titles by default.
    logActivity(cardId, 'duplicated', null)
    return get().addCard(card.board_id, card.column_id, {
      title: card.title,
      description: card.description || '',
      // Copy BOTH the modern multi-assignee array AND the legacy single name.
      // Without copying `assignees`, multi-assignee data is silently lost on
      // duplicate. addCard accepts either; passing both keeps it consistent
      // with how the source card looks.
      assignees: card.assignees && card.assignees.length ? [...card.assignees] : undefined,
      assignee: card.assignee_name || '',
      dueDate: card.due_date || null,
      priority: card.priority || 'medium',
      icon: card.icon || null,
      completed: false,
      checklist: card.checklist ? card.checklist.map((item) => ({ id: nanoid(), text: item.text, done: false })) : [],
      // Labels live in the card_labels join table, not on the card row —
      // without this they were silently dropped on duplicate.
      labelIds: [...(get().cardLabels[cardId] || [])],
    })
  },

  updateCard: async (cardId, updates) => {
    // Map frontend field names to DB column names
    const dbUpdates = {}
    if ('title' in updates) dbUpdates.title = sanitizeTitle(updates.title) || 'Untitled task'
    if ('description' in updates) dbUpdates.description = sanitizeDescription(updates.description)
    // Assignee writes take one of two paths:
    //  - assigneeRefs (from the picker): [{name,id}] — member assignments carry
    //    their user id, free-text is id null. Written to assignee_refs directly;
    //    the sync trigger derives the assignees/assignee_name name mirror.
    //  - assignee / assignee_name / assignees (AI, legacy, duplicate): names
    //    only — the trigger resolves them to member ids on write. (Writing
    //    assignee_name alone is reverted by the trigger, so singular inputs go
    //    through the array too.)
    if ('assigneeRefs' in updates) {
      const refs = (updates.assigneeRefs || [])
        .map((r) => ({ name: sanitizeTitle(r?.name), id: r?.id || null }))
        .filter((r) => r.name)
      dbUpdates.assignee_refs = refs
      dbUpdates.assignees = refs.map((r) => r.name)
      dbUpdates.assignee_name = refs[0]?.name || ''
    } else {
      let assigneesInput
      if ('assignees' in updates) assigneesInput = updates.assignees || []
      else if ('assignee' in updates) assigneesInput = updates.assignee ? [updates.assignee] : []
      else if ('assignee_name' in updates) assigneesInput = updates.assignee_name ? [updates.assignee_name] : []
      if (assigneesInput !== undefined) {
        const cleaned = assigneesInput.map((n) => sanitizeTitle(n)).filter(Boolean)
        dbUpdates.assignees = cleaned
        // Mirror first entry into assignee_name so optimistic local reads + the
        // assignment-notification diff below stay correct pre-echo.
        dbUpdates.assignee_name = cleaned[0] || ''
      }
    }
    if ('priority' in updates) dbUpdates.priority = updates.priority
    if ('dueDate' in updates) dbUpdates.due_date = updates.dueDate
    if ('due_date' in updates) dbUpdates.due_date = updates.due_date
    if ('checklist' in updates) dbUpdates.checklist = updates.checklist
    if ('icon' in updates) dbUpdates.icon = updates.icon
    if ('completed' in updates) dbUpdates.completed = updates.completed
    if ('column_id' in updates) dbUpdates.column_id = updates.column_id
    if ('position' in updates) dbUpdates.position = updates.position
    if ('recurrence_interval' in updates) dbUpdates.recurrence_interval = updates.recurrence_interval
    if ('recurrence_unit' in updates) dbUpdates.recurrence_unit = updates.recurrence_unit
    if ('recurrence_next_due' in updates) dbUpdates.recurrence_next_due = updates.recurrence_next_due
    // Agent flags: the person clears "needs you" on a card an agent raised.
    if ('agent_needs_you' in updates) dbUpdates.agent_needs_you = updates.agent_needs_you
    if ('agent_note' in updates) dbUpdates.agent_note = updates.agent_note
    if ('agent_failed' in updates) dbUpdates.agent_failed = updates.agent_failed
    if ('agent_needs_you_kind' in updates) dbUpdates.agent_needs_you_kind = updates.agent_needs_you_kind

    // A card that's gone (a realtime DELETE landed before a pending autosave,
    // inline persist or checklist toggle) stays gone: spreading the update
    // into nothing would render a ghost card with no id, board or column.
    const prevCard = get().cards[cardId]
    if (!prevCard) return
    const stamp = new Date().toISOString()

    // Optimistic update
    set((state) => ({
      cards: {
        ...state.cards,
        [cardId]: { ...state.cards[cardId], ...dbUpdates, updated_at: stamp },
      },
    }))

    // Temp cards haven't been persisted yet — edits will be merged on swap
    if (typeof cardId === 'string' && cardId.startsWith('temp-')) return

    // Mark in-flight so a realtime echo can't clobber this (or a newer) edit
    _inFlightCards.add(cardId)
    const { error } = await supabase.from('cards').update(dbUpdates).eq('id', cardId)
    _inFlightCards.delete(cardId)
    if (error) {
      logError('Failed to update card:', error)
      // Roll back only the fields this call wrote, and only where they still
      // hold its value: a later edit to another field (or the same one) that
      // succeeded must not be undone with them.
      set((state) => {
        const current = state.cards[cardId]
        if (!current) return {}
        const restored = { ...current }
        let changed = false
        for (const key in dbUpdates) {
          if (sameValue(current[key], dbUpdates[key])) {
            restored[key] = prevCard[key]
            changed = true
          }
        }
        if (current.updated_at === stamp) restored.updated_at = prevCard.updated_at
        return changed ? { cards: { ...state.cards, [cardId]: restored } } : {}
      })
      showToast.error('Failed to save changes')
    } else if (prevCard) {
      // Log meaningful field changes (skip position-only updates)
      if ('priority' in dbUpdates && dbUpdates.priority !== prevCard.priority) {
        logActivity(cardId, 'updated_priority', `${prevCard.priority} → ${dbUpdates.priority}`)
      }
      if ('assignee_name' in dbUpdates && dbUpdates.assignee_name !== prevCard.assignee_name) {
        const from = prevCard.assignee_name || 'unassigned'
        const to = dbUpdates.assignee_name || 'unassigned'
        logActivity(cardId, 'updated_assignee', `${from} → ${to}`)

        // Notify the newly assigned user
        if (dbUpdates.assignee_name) {
          const { data: assigneeProfile } = await supabase
            .from('board_members')
            .select('user_id, profiles(id, display_name)')
            .eq('board_id', prevCard.board_id)
            .then(({ data }) => {
              const match = (data || []).find((m) => m.profiles?.display_name === dbUpdates.assignee_name)
              return { data: match?.profiles || null }
            })
          if (assigneeProfile) {
            const actorProfile = useAuthStore.getState().profile
            useNotificationStore.getState().notify({
              userId: assigneeProfile.id,
              type: 'assignment',
              title: 'assigned you a task',
              body: dbUpdates.title || prevCard.title,
              cardId,
              boardId: prevCard.board_id,
              actorName: actorProfile?.display_name || 'Someone',
            })
          }
        }
      }
      if ('due_date' in dbUpdates && dbUpdates.due_date !== prevCard.due_date) {
        logActivity(cardId, 'updated_due_date', dbUpdates.due_date ? dbUpdates.due_date.split('T')[0] : 'removed')
      }
      if ('title' in dbUpdates && dbUpdates.title !== prevCard.title) {
        logActivity(cardId, 'renamed', `${prevCard.title} → ${dbUpdates.title}`)
      }
      if ('icon' in dbUpdates && dbUpdates.icon !== prevCard.icon) {
        logActivity(cardId, 'icon_changed', dbUpdates.icon || 'removed')
      }
      if ('description' in dbUpdates && (dbUpdates.description || '') !== (prevCard.description || '')) {
        logActivity(cardId, 'description_edited', null)
      }
      if ('checklist' in dbUpdates) {
        const prevItems = prevCard.checklist || []
        const nextItems = dbUpdates.checklist || []
        // Key by stable item id (nanoid); legacy items without ids fall back
        // to text. Renames (same id, new text) log nothing in v1.
        const keyOf = (i) => i.id || `t:${i.text}`
        const prevByKey = new Map(prevItems.map((i) => [keyOf(i), i]))
        nextItems.forEach((i) => {
          if (!i.text) return
          const prev = prevByKey.get(keyOf(i))
          if (!prev) {
            logActivity(cardId, 'checklist_added', i.text)
            if (i.done) logActivity(cardId, 'checklist_completed', i.text)
          } else if (i.done && !prev.done) {
            logActivity(cardId, 'checklist_completed', i.text)
          }
        })
      }
    }
  },

  completeCard: async (cardId) => {
    // Prevent rapid double-clicks from toggling multiple times
    if (get()._completingCards.has(cardId)) return
    set((state) => ({ _completingCards: new Set([...state._completingCards, cardId]) }))

    const card = get().cards[cardId]
    if (!card) {
      set((state) => {
        const next = new Set(state._completingCards)
        next.delete(cardId)
        return { _completingCards: next }
      })
      return
    }

    const newCompleted = !card.completed

    set((state) => ({
      cards: {
        ...state.cards,
        [cardId]: { ...state.cards[cardId], completed: newCompleted, updated_at: new Date().toISOString() },
      },
    }))

    try {
      const { error } = await supabase.from('cards').update({ completed: newCompleted }).eq('id', cardId)
      if (error) {
        logError('Failed to toggle card completion:', error)
        // Undo just the toggle, leaving any other edit made meanwhile.
        set((state) => (state.cards[cardId]?.completed === newCompleted
          ? { cards: { ...state.cards, [cardId]: { ...state.cards[cardId], completed: card.completed } } }
          : {}))
        showToast.error('Failed to update task')
        return
      }
      logActivity(cardId, newCompleted ? 'completed' : 'reopened', null)
    } finally {
      set((state) => {
        const next = new Set(state._completingCards)
        next.delete(cardId)
        return { _completingCards: next }
      })
    }
  },

  // `silent`: drop an untouched new-task draft — no undo toast, no
  // "deleted" activity entry, since nothing the user made is lost.
  deleteCard: async (cardId, { silent = false } = {}) => {
    // addCard hands out a temp id (quick-add's Undo, the inline editor's
    // Discard keep it). Once the insert lands the card lives under its real
    // id; while it is still in flight, hide the draft now and delete the real
    // row when the swap maps it. A temp id never reaches the DB.
    if (typeof cardId === 'string' && cardId.startsWith('temp-')) {
      const mapped = get()._tempIdMap?.[cardId]
      if (mapped) {
        cardId = mapped
      } else {
        if (!get().cards[cardId]) return
        set((state) => {
          const { [cardId]: _, ...restCards } = state.cards
          return { cards: restCards }
        })
        const realId = await waitForRealCardId(cardId, { untilMapped: true })
        if (!realId) return
        cardId = realId
      }
    }

    const prevCard = get().cards[cardId]
    if (!prevCard) return

    // Until the delete settles (undo window, DB delete), realtime echoes for
    // this card are ignored so one can't bring it back.
    _pendingDeletes.add(cardId)
    try {
      // Optimistic remove from UI
      set((state) => {
        const { [cardId]: _, ...restCards } = state.cards
        return { cards: restCards }
      })

      const shouldDelete = silent ? true : await undoableDelete('Task deleted — undo?')

      if (shouldDelete) {
        // Clean up storage files BEFORE cascade deletes card_attachments rows
        const { data: attachments } = await supabase
          .from('card_attachments')
          .select('storage_path')
          .eq('card_id', cardId)
        if (attachments?.length) {
          const paths = attachments.map((a) => a.storage_path)
          supabase.storage.from('attachments').remove(paths).catch(() => {})
        }

        const { error } = await supabase.from('cards').delete().eq('id', cardId)
        if (error) {
          set((state) => ({ cards: { ...state.cards, [cardId]: prevCard } }))
          showToast.error('Failed to delete task')
        } else if (!silent) {
          logActivity(null, 'deleted', null,
            { card_title: prevCard.title, card_icon: prevCard.icon || null },
            prevCard.board_id)
        }
      } else {
        // Verify card still exists in DB before restoring (prevents ghost cards after concurrent remote delete)
        const { data: exists } = await supabase.from('cards').select('id').eq('id', cardId).maybeSingle()
        if (exists) {
          set((state) => ({ cards: { ...state.cards, [cardId]: prevCard } }))
          showToast.restore('Task restored')
        } else {
          showToast.warn('Task was already deleted')
        }
      }
    } finally {
      _pendingDeletes.delete(cardId)
    }
  },

  archiveCard: async (cardId) => {
    const card = get().cards[cardId]
    if (!card) return

    // Optimistic — mark archived
    set((state) => ({
      cards: { ...state.cards, [cardId]: { ...state.cards[cardId], archived: true } },
      _archivedCounts: bumpArchivedCount(state._archivedCounts, card.board_id, +1),
    }))

    const { error } = await supabase.from('cards').update({ archived: true }).eq('id', cardId)
    if (error) {
      logError('Failed to archive card:', error)
      set((state) => ({
        cards: { ...state.cards, [cardId]: { ...state.cards[cardId], archived: false } },
        _archivedCounts: bumpArchivedCount(state._archivedCounts, card.board_id, -1),
      }))
      showToast.error('Failed to archive task')
    } else {
      logActivity(cardId, 'archived', null)
      showToast.archive('Task archived')
    }
  },

  unarchiveCard: async (cardId) => {
    const card = get().cards[cardId]
    if (!card) return

    set((state) => ({
      cards: { ...state.cards, [cardId]: { ...state.cards[cardId], archived: false } },
      _archivedCounts: bumpArchivedCount(state._archivedCounts, card.board_id, -1),
    }))

    const { error } = await supabase.from('cards').update({ archived: false }).eq('id', cardId)
    if (error) {
      logError('Failed to unarchive card:', error)
      set((state) => ({
        cards: { ...state.cards, [cardId]: { ...state.cards[cardId], archived: true } },
        _archivedCounts: bumpArchivedCount(state._archivedCounts, card.board_id, +1),
      }))
      showToast.error('Failed to restore task')
    } else {
      logActivity(cardId, 'unarchived', null)
      showToast.restore('Task restored from archive')
    }
  },

  // ============================================================
  // DRAG HELPERS (local state only, no DB calls)
  // ============================================================
  setDragging: (isDragging) => set({ _isDragging: isDragging }),

  // Indices are into a column's ACTIVE cards (what useBoardDnd sees):
  // archived cards loaded for the Archived view stay out of both lists.
  moveCardLocal: (boardId, fromColumnId, toColumnId, fromIndex, toIndex) => {
    const state = get()

    const fromCards = Object.values(state.cards)
      .filter((c) => c.column_id === fromColumnId && !c.archived)
      .sort((a, b) => a.position - b.position)

    const movedCard = fromCards[fromIndex]
    if (!movedCard) return

    if (fromColumnId === toColumnId) {
      const cards = [...fromCards]
      cards.splice(fromIndex, 1)
      cards.splice(toIndex, 0, movedCard)
      const updates = {}
      cards.forEach((card, i) => {
        if (card.position !== i) {
          updates[card.id] = { ...card, position: i }
        }
      })
      if (Object.keys(updates).length > 0) {
        set((s) => ({ cards: { ...s.cards, ...updates } }))
      }
    } else {
      const toCards = Object.values(state.cards)
        .filter((c) => c.column_id === toColumnId && !c.archived)
        .sort((a, b) => a.position - b.position)

      const newFromCards = fromCards.filter((c) => c.id !== movedCard.id)
      const newToCards = [...toCards]
      newToCards.splice(toIndex, 0, { ...movedCard, column_id: toColumnId })

      const updates = {}
      newFromCards.forEach((card, i) => {
        if (card.position !== i) {
          updates[card.id] = { ...card, position: i }
        }
      })
      newToCards.forEach((card, i) => {
        const isMovedCard = card.id === movedCard.id
        updates[card.id] = { ...card, column_id: toColumnId, position: i, ...(isMovedCard ? { completed: false } : {}) }
      })
      set((s) => ({ cards: { ...s.cards, ...updates } }))
    }
  },

  // Put cards back where a snapshot ({ [id]: { column_id, position,
  // completed } }) had them — a drag cancelled with Esc after drag-over had
  // already moved them locally. Nothing was persisted, so nothing is written.
  restoreCardPlacements: (snapshot) => {
    set((s) => {
      const cards = { ...s.cards }
      let changed = false
      for (const id in snapshot) {
        const card = cards[id]
        const was = snapshot[id]
        if (!card) continue
        if (card.column_id !== was.column_id || card.position !== was.position || card.completed !== was.completed) {
          cards[id] = { ...card, ...was }
          changed = true
        }
      }
      return changed ? { cards } : {}
    })
  },

  // Persist the current card positions to Supabase after drag ends.
  // Only placement is written for the cards a drag shifted; `completed` only
  // for the dragged card itself (a cross-column move reopens it). Writing
  // every card's local `completed` would undo a collaborator's change whose
  // echo was dropped mid-drag.
  persistCardPositions: async (cardIds, { movedCrossColumn = false, movedCardId = null } = {}) => {
    // Capture all positions upfront from a single state snapshot
    const state = get()
    const writes = cardIds
      .map((cardId) => {
        const card = state.cards[cardId]
        if (!card) return null
        const w = { id: cardId, column_id: card.column_id, position: card.position }
        if (cardId === movedCardId) w.completed = card.completed
        // Persist last_move in the SAME write as the position, so cross-column
        // moves don't fire a second, position-less last_move write whose realtime
        // echo carries the pre-move (stale) position — the "cards jump/shift
        // briefly" flicker. Only the moved card carries a fresh last_move; for
        // the rest this re-writes their existing value (idempotent).
        if (card.last_move !== undefined) w.last_move = card.last_move
        return w
      })
      .filter(Boolean)

    // Mark these cards' local positions as in flight. Realtime echoes AND the
    // reconcile refetch below skip in-flight cards, so a slow refetch from an
    // earlier, still-pending drag can't revert a later optimistic move (the
    // "card flashes back then forward" glitch on rapid successive drags).
    const persistedIds = writes.map((w) => w.id)
    persistedIds.forEach((id) => _inFlightCards.add(id))
    try {
      // Parallel writes to minimize race window
      const results = await Promise.all(writes.map(({ id, ...rest }) =>
        supabase.from('cards').update(rest).eq('id', id)
          .then(({ error }) => {
            if (error) logError('Failed to persist card position:', error)
            return !error
          })
      ))
      const anyFailed = results.some((ok) => !ok)
      if (anyFailed) showToast.error('Some card moves failed to save — resyncing')

      // Refetch cards after cross-column moves, or any drag that dropped a
      // realtime echo while _isDragging was true, to recover those updates.
      const droppedEchoes = _dragEchoes.dropped
      _dragEchoes.dropped = false
      const boardId = state.activeBoardId
      if ((movedCrossColumn || anyFailed || droppedEchoes) && boardId && boardId !== '__all__') {
        // Active cards only — archived cards for this board load on demand and
        // must NOT be pruned by this reconciliation (they're absent from `data`).
        const { data } = await supabase.from('cards').select('*').eq('board_id', boardId).eq('archived', false)
        if (data) {
          set((s) => {
            const cards = { ...s.cards }
            let changed = false
            data.forEach((c) => {
              // Skip cards with a newer local write in flight — refetched rows
              // for them may predate that write and would clobber the move.
              // Their server-owned fields still come across: the
              // agent_card_timing trigger sets them on this very write, and
              // its echo was dropped, so this read is the only way back.
              if (_inFlightCards.has(c.id)) {
                const existing = cards[c.id]
                if (!existing) return
                const patch = {}
                for (const f of SERVER_OWNED_CARD_FIELDS) {
                  if (f in c && c[f] !== existing[f]) patch[f] = c[f]
                }
                if (Object.keys(patch).length) {
                  cards[c.id] = { ...existing, ...patch }
                  changed = true
                }
                return
              }
              // Preserve object identity for cards that didn't actually change.
              // Replacing every card with an equal-but-new object reference
              // re-renders the whole board on every cross-column drop (a visible
              // "reload" flicker); only touch rows the server actually updated.
              const existing = cards[c.id]
              if (existing && existing.updated_at === c.updated_at) return
              cards[c.id] = c
              changed = true
            })
            // Remove ACTIVE cards that no longer exist on this board (leave
            // archived cards — they're intentionally not in `data` — and any
            // in-flight card, which may be mid-move and legitimately absent).
            Object.keys(cards).forEach((id) => {
              if (cards[id].board_id === boardId && !cards[id].archived &&
                  !_inFlightCards.has(id) && !data.find((c) => c.id === id)) {
                delete cards[id]
                changed = true
              }
            })
            // No-op when nothing changed so the `cards` reference is preserved
            // and no subscriber re-renders.
            return changed ? { cards } : {}
          })
        }
      }
    } finally {
      persistedIds.forEach((id) => _inFlightCards.delete(id))
    }
  },

  logCardMove: (cardId, fromColumnId, toColumnId, fromPosition, toPosition) => {
    const state = get()
    const fromCol = state.columns[fromColumnId]
    const toCol = state.columns[toColumnId]
    const profile = useAuthStore.getState().profile

    const lastMove = buildLastMove(
      { columnId: fromColumnId, position: fromPosition },
      { columnId: toColumnId, position: toPosition },
      { id: profile?.id ?? null, name: profile?.display_name || 'Someone', color: profile?.color ?? null, icon: profile?.icon ?? null, at: new Date().toISOString() },
    )

    // Optimistic local update so the mover sees their own ghost immediately.
    // last_move is PERSISTED by persistCardPositions in the same write as the
    // new column/position (see below) — issuing a separate position-less write
    // here echoed the stale pre-move position and made cards jump on drop.
    // Other clients receive last_move via that persist write's realtime echo.
    set((s) => (s.cards[cardId]
      ? { cards: { ...s.cards, [cardId]: { ...s.cards[cardId], last_move: lastMove } } }
      : {}))

    // Append-only structured history (powers the future full-trail tier).
    logActivity(cardId, 'moved', `${fromCol?.title || 'Unknown'} → ${toCol?.title || 'Unknown'}`, {
      from_column_id: fromColumnId,
      from_position: fromPosition,
      to_column_id: toColumnId,
      to_position: toPosition,
    })
  },

  getAllCards: () => Object.values(get().cards),

  // ============================================================
  // RECURRING TASKS
  // ============================================================
  spawnRecurringTasks: async () => {
    const today = localToday()

    const { data: dueTasks, error } = await supabase
      .from('cards')
      .select('*')
      .eq('completed', true)
      .not('recurrence_next_due', 'is', null)
      .lte('recurrence_next_due', today)

    if (error || !dueTasks?.length) return

    const clearRecurrence = { recurrence_interval: null, recurrence_unit: null, recurrence_next_due: null }
    for (const task of dueTasks) {
      // Claim the original first: clear its recurrence only while it is still
      // set. Another tab running this at the same moment finds it cleared and
      // spawns nothing, so one recurrence makes one card.
      const { data: claimed, error: claimError } = await supabase.from('cards')
        .update(clearRecurrence)
        .eq('id', task.id)
        .not('recurrence_next_due', 'is', null)
        .select('id')
      if (claimError || !claimed?.length) continue

      const newDueDate = task.recurrence_next_due + 'T23:59:59'
      // parseDueDate reads the date-only string as a LOCAL day; new Date()
      // read it as UTC midnight, so west of UTC each cycle drifted a day early.
      const nextDue = addRecurrenceInterval(
        parseDueDate(task.recurrence_next_due),
        task.recurrence_interval,
        task.recurrence_unit
      )

      // The end of the column, not the original's own position.
      const { data: lastRow } = await supabase.from('cards')
        .select('position')
        .eq('column_id', task.column_id)
        .order('position', { ascending: false })
        .limit(1)
        .maybeSingle()
      const position = (Number.isFinite(lastRow?.position) ? lastRow.position : -1) + 1

      // Derive proper task numbers (same as addCard)
      const state = get()
      const board = state.boards[task.board_id]

      let globalNumber = Object.values(state.cards).reduce((max, c) => Math.max(max, c.global_task_number || 0), 0) + 1
      const { data: maxRow } = await supabase.from('cards').select('global_task_number').order('global_task_number', { ascending: false }).limit(1).single()
      if (maxRow?.global_task_number >= globalNumber) {
        globalNumber = maxRow.global_task_number + 1
      }

      let taskNumber = board?.next_task_number || 1
      const { data: atomicNum, error: rpcError } = await supabase.rpc('next_task_number', { target_board_id: task.board_id })
      if (!rpcError && atomicNum != null) {
        taskNumber = atomicNum
      }

      const newCard = {
        board_id: task.board_id,
        column_id: task.column_id,
        position,
        task_number: taskNumber,
        global_task_number: globalNumber,
        title: task.title,
        description: task.description || '',
        assignee_name: task.assignee_name || '',
        priority: task.priority || 'medium',
        due_date: newDueDate,
        icon: task.icon,
        completed: false,
        checklist: (task.checklist || []).map((item) => ({ ...item, done: false })),
        recurrence_interval: task.recurrence_interval,
        recurrence_unit: task.recurrence_unit,
        recurrence_next_due: format(nextDue, 'yyyy-MM-dd'),
      }

      const { data: created, error: insertError } = await supabase.from('cards').insert(newCard).select().single()
      if (insertError) {
        logError('Failed to spawn recurring task:', insertError)
        // Give the original its recurrence back so a later run tries again.
        await supabase.from('cards').update({
          recurrence_interval: task.recurrence_interval,
          recurrence_unit: task.recurrence_unit,
          recurrence_next_due: task.recurrence_next_due,
        }).eq('id', task.id)
        continue
      }

      // Only manually increment if the atomic RPC was not used
      if (rpcError && board) {
        await supabase.from('boards').update({ next_task_number: taskNumber + 1 }).eq('id', task.board_id)
      }

      if (created) {
        set((state) => ({
          cards: { ...state.cards, [created.id]: created },
        }))
      }

      // The original's recurrence was cleared by the claim above.
      set((state) => (!state.cards[task.id] ? {} : {
        cards: {
          ...state.cards,
          [task.id]: {
            ...state.cards[task.id],
            recurrence_interval: null,
            recurrence_unit: null,
            recurrence_next_due: null,
          },
        },
      }))
    }
  },
})
