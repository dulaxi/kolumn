import { createElement } from 'react'
import { nanoid } from 'nanoid'
import { showToast } from '../../utils/toast'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../authStore'
import { logError } from '../../utils/logger'

export const ACTIVE_BOARD_KEY = 'kolumn_active_board'

// Cards with a local write in flight. Realtime echoes AND the drag-persist
// reconcile refetch skip these so a stale server read (including the echo of
// the user's own earlier write, or a slow refetch from an earlier drag) can't
// clobber a newer optimistic edit. See the 2026-07-20 architecture audit and
// the 2026-07-28 drag-persist race fix.
//
// Ref-counted: overlapping writes for the same card (e.g. dragging cards in
// rapid succession) each add()/delete() independently, so the card stays
// protected until the LAST in-flight write for it settles. Exposes the Set
// API surface the callers use (add/delete/has).
export const _inFlightCards = {
  _counts: new Map(),
  add(id) { this._counts.set(id, (this._counts.get(id) || 0) + 1) },
  delete(id) {
    const n = (this._counts.get(id) || 0) - 1
    if (n > 0) this._counts.set(id, n)
    else this._counts.delete(id)
  },
  has(id) { return this._counts.has(id) },
}

// Card fields only the database writes (the agent_card_timing trigger, on a
// session board, when a card enters or leaves doing). A drag's own position
// write changes them, so the reconcile takes them even for in-flight cards.
export const SERVER_OWNED_CARD_FIELDS = ['agent_doing_since', 'agent_work_seconds']

// Cards and boards removed locally whose delete hasn't settled yet (the
// 5s undo window, then the DB delete). A realtime UPDATE/INSERT for one of
// them — another user's edit, a next_task_number bump — must not put it
// back on screen in the meantime.
export const _pendingDeletes = new Set()

// Set when a realtime card echo is dropped because a drag is in progress
// (realtimeSlice). The drag's persist refetches the board when it is set, so
// a collaborator's change made mid-drag isn't lost until the next reload.
export const _dragEchoes = { dropped: false }

// Apply a realtime card change, guarding against stale/echo overwrites.
// Returns a partial state for zustand's set() ({} = no-op).
export function mergeCardEcho(state, payload) {
  if (payload.eventType === 'DELETE') {
    const { [payload.old.id]: _, ...rest } = state.cards
    return { cards: rest }
  }
  const card = payload.new
  if (_inFlightCards.has(card.id) || _pendingDeletes.has(card.id)) return {}
  const existing = state.cards[card.id]
  // Drop an echo that is older than what we already hold locally.
  if (existing?.updated_at && card.updated_at &&
      new Date(card.updated_at) < new Date(existing.updated_at)) {
    return {}
  }
  return { cards: { ...state.cards, [card.id]: card } }
}

// The next free position at the end of a column (or a board's columns): one past the highest, not
// the card count — positions aren't renumbered on delete, so a count can
// land on a position a card already holds.
export function nextPosition(items) {
  return items.reduce((max, c) => Math.max(max, Number.isFinite(c.position) ? c.position : -1), -1) + 1
}

// Bound the temp→real id map so long AI sessions don't grow it without limit.
// Object key order is insertion order, so this keeps the most recent entries.
export function pruneTempIdMap(map, keep = 50) {
  const keys = Object.keys(map)
  if (keys.length <= keep) return map
  return Object.fromEntries(keys.slice(keys.length - keep).map((k) => [k, map[k]]))
}

// Undo-able delete: removes from UI, shows a toast with an Undo button,
// waits 5s, then commits the DB delete unless the user clicks Undo.
export function undoableDelete(message) {
  return new Promise((resolve) => {
    let settled = false
    // Unique per call: two deletes in the same millisecond used to share a
    // toast and an undo event.
    const id = nanoid()

    // The message carries the id, so the Undo button below lands in THIS
    // toast — not every toast whose text happens to match.
    showToast.delete(createElement('span', { 'data-undo-toast': id }, message), { duration: 5000, id })

    // Inject an Undo button into the toast after it renders using safe DOM methods
    setTimeout(() => {
      const mark = document.querySelector(`[data-undo-toast="${id}"]`)
      const containers = mark ? [mark.closest('[role="status"]')].filter(Boolean) : []
      containers.forEach((c) => {
        if (!c.querySelector(`[data-undo-id]`)) {
          const btn = document.createElement('button')
          btn.setAttribute('data-undo-id', id)
          btn.style.cssText = 'color:var(--text-secondary);background:none;border:none;cursor:pointer;margin-left:auto;display:flex;align-items:center;opacity:0.8'
          btn.onmouseenter = () => { btn.style.opacity = 1 }
          btn.onmouseleave = () => { btn.style.opacity = 0.8 }
          const ico = document.createElement('i')
          ico.className = 'ph ph-arrow-counter-clockwise'
          ico.style.cssText = 'font-size:18px;line-height:18px'
          btn.appendChild(ico)
          c.style.display = 'flex'
          c.style.alignItems = 'center'
          c.style.gap = '4px'
          c.appendChild(btn)
        }
      })
    }, 50)

    // Listen for undo click (dispatched from UndoListener in App.jsx)
    const handler = () => {
      if (settled) return
      settled = true
      showToast.dismiss(id)
      resolve(false)
    }
    window.addEventListener(`kolumn:undo:${id}`, handler, { once: true })

    setTimeout(() => {
      window.removeEventListener(`kolumn:undo:${id}`, handler)
      if (!settled) { settled = true; resolve(true) }
    }, 5000)
  })
}

// Fire-and-forget activity logger — never blocks the calling action.
// v2: resolves board_id (required by RLS + the board feed) and snapshots
// the card's identity into meta so rows can render their card chip after
// the card is deleted (card_id nulls out on delete).
export async function logActivity(cardId, action, detail, meta = null, boardIdOverride = null) {
  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const profile = useAuthStore.getState().profile
    const actorName = profile?.display_name || user.email || 'Unknown'
    // Dynamic import: helpers.js is imported by the slices that compose the
    // store, so a static import of '../index' here would be circular.
    const { useBoardStore } = await import('./index')
    const card = cardId ? useBoardStore.getState().cards[cardId] : null
    const boardId = boardIdOverride || card?.board_id
    if (!boardId) return
    const snapshot = card ? { card_title: card.title, card_icon: card.icon || null } : {}
    const mergedMeta = { ...snapshot, ...(meta || {}) }
    await supabase.from('card_activity').insert({
      card_id: cardId,
      board_id: boardId,
      user_id: user.id,
      actor_name: actorName,
      action,
      detail,
      ...(Object.keys(mergedMeta).length ? { meta: mergedMeta } : {}),
    })
  } catch (err) {
    // Activity logging should never break the main flow
    logError('logActivity failed:', err)
  }
}

// A realtime board row merged into the store (2026-12-15). An archived board
// leaves `boards` (with its columns and cards, so no list or cross-board view
// still shows it) for `archivedBoards`; a restored one comes back.
// `restored` tells the caller to load the returning board's columns; `added`
// does the same for a board this client has never seen (one an agent created).
export function mergeBoardChange(state, board) {
  if (board.archived_at) {
    const { [board.id]: _gone, ...boards } = state.boards
    const columns = {}
    const cards = {}
    Object.values(state.columns).forEach((c) => { if (c.board_id !== board.id) columns[c.id] = c })
    Object.values(state.cards).forEach((c) => { if (c.board_id !== board.id) cards[c.id] = c })
    return { boards, archivedBoards: { ...state.archivedBoards, [board.id]: board }, columns, cards, restored: false, added: false }
  }
  const restored = !!state.archivedBoards?.[board.id]
  const added = !restored && !state.boards[board.id]
  const { [board.id]: _back, ...archivedBoards } = state.archivedBoards || {}
  return { boards: { ...state.boards, [board.id]: board }, archivedBoards, columns: state.columns, cards: state.cards, restored, added }
}
