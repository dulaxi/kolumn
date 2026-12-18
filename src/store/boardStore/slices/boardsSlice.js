import { capture } from '../../../lib/observability'
import { showToast } from '../../../utils/toast'
import { supabase } from '../../../lib/supabase'
import { useAuthStore } from '../../authStore'
import { createRateLimiter, sanitizeTitle } from '../../../utils/rateLimit'
import { logError } from '../../../utils/logger'
import { boardInsertSchema } from '../../../utils/schemas'
import { ACTIVE_BOARD_KEY, _inFlightCards, _pendingDeletes, undoableDelete } from '../helpers'
import { emitStoreEvent } from '../../storeEvents'

const boardCreateLimiter = createRateLimiter(5, 30000)   // 5 boards per 30s

export const createBoardsSlice = (set, get) => ({
  boards: {},
  // Archived boards (owner, 2026-12-15) live apart from `boards`, so every
  // list, search and cross-board view leaves them out with no filter of its
  // own. Their columns and cards aren't loaded; restoreBoard brings them back.
  archivedBoards: {},
  activeBoardId: null,
  loading: true,
  error: null,
  _loadedBoardCards: new Set(),
  _loadingBoardCards: new Set(),
  _allCardsLoaded: false,
  // Archived cards are the only unbounded-growth set, and the sole consumer is
  // the per-board Archived view — every other surface (columns, search,
  // all-tasks, stats, AI tools) filters archived out. So the loaders above
  // fetch active cards only; archived cards load on demand, scoped to one
  // board, when the Archived view opens. _archivedCounts backs the toggle's
  // count/visibility without loading the rows.
  _loadedArchivedBoards: new Set(),
  _archivedCounts: {},

  clearError: () => set({ error: null }),

  // ============================================================
  // FETCH (load all boards the user has access to)
  // ============================================================
  fetchBoards: async () => {
    // Only show loading spinner on first fetch — refetches update silently
    if (Object.keys(get().boards).length === 0) set({ loading: true })

    try {
      // Cards are loaded separately (scoped) below — boards, columns and
      // labels are cheap and needed everywhere (board switcher, all-tasks
      // column map, label pickers), so they always load in full.
      const [boardsRes, columnsRes, labelsRes] = await Promise.all([
        supabase.from('boards').select('*').order('created_at'),
        supabase.from('columns').select('*').order('position'),
        supabase.from('labels').select('*'),
      ])

      if (boardsRes.error) logError('Failed to fetch boards:', boardsRes.error)
      if (columnsRes.error) logError('Failed to fetch columns:', columnsRes.error)
      if (labelsRes.error) logError('Failed to fetch labels:', labelsRes.error)

      // Surface first error to UI but continue with whatever data we got
      const fetchError = boardsRes.error || columnsRes.error || labelsRes.error
      if (fetchError) showToast.error('Some boards failed to load — try refreshing')

      const boardMap = {}
      const archivedMap = {}
      ;(boardsRes.data || []).forEach((b) => {
        if (b.archived_at) archivedMap[b.id] = b
        else boardMap[b.id] = b
      })

      const columnMap = {}
      ;(columnsRes.data || []).forEach((c) => { if (boardMap[c.board_id]) columnMap[c.id] = c })

      const labelMap = {}
      ;(labelsRes.data || []).forEach((l) => { labelMap[l.id] = l })

      // Resolve the active board BEFORE loading cards so the initial card fetch
      // can be scoped to it — the big boot win when a user has many boards.
      // Other boards' cards load lazily on navigation (setActiveBoard →
      // fetchBoardCards) or in bulk via ensureAllCardsLoaded() for the
      // all-tasks / search / reminder surfaces.
      const firstBoardId = Object.keys(boardMap)[0] || null
      const current = get().activeBoardId
      const saved = localStorage.getItem(ACTIVE_BOARD_KEY)
      // '__all__' (All boards) is a valid current pick too, or a refetch there
      // would fall back to the remembered single board (audit B22).
      const restoredId = current && (current === '__all__' || boardMap[current]) ? current
        : saved && (saved === '__all__' || boardMap[saved]) ? saved
        : firstBoardId

      // A refetch preserves whatever scope was already loaded: if everything
      // was loaded (all-tasks/search opened this session), reload everything;
      // otherwise just the active board.
      const loadAll = get()._allCardsLoaded
      const scopedBoardId = !loadAll && restoredId && restoredId !== '__all__' && boardMap[restoredId]
        ? restoredId
        : null

      let cardsData = []
      const loaded = new Set()
      if (loadAll) {
        const cardsRes = await supabase.from('cards').select('*').eq('archived', false).order('position')
        if (cardsRes.error) logError('Failed to fetch cards:', cardsRes.error)
        // An archived board's cards stay out, like its columns.
        cardsData = (cardsRes.data || []).filter((c) => boardMap[c.board_id])
        Object.keys(boardMap).forEach((id) => loaded.add(id))
      } else if (scopedBoardId) {
        const cardsRes = await supabase.from('cards').select('*').eq('board_id', scopedBoardId).eq('archived', false).order('position')
        if (cardsRes.error) logError('Failed to fetch cards:', cardsRes.error)
        cardsData = cardsRes.data || []
        loaded.add(scopedBoardId)
      }

      const cardMap = {}
      cardsData.forEach((c) => { cardMap[c.id] = c })
      // This fetch is active-cards-only. On a refetch (boards:refetch), carry
      // over any archived cards already loaded on demand so they survive the
      // cards-map replace — otherwise the Archived view would go empty while
      // _loadedArchivedBoards still claims they're loaded.
      const prevCards = get().cards
      for (const id in prevCards) {
        if (prevCards[id].archived) cardMap[id] = prevCards[id]
      }

      const cardIds = cardsData.map((c) => c.id)
      const cardLabelsRes = cardIds.length === 0
        ? { data: [], error: null }
        : await supabase.from('card_labels').select('card_id, label_id').in('card_id', cardIds)
      if (cardLabelsRes.error) logError('Failed to fetch card_labels:', cardLabelsRes.error)

      const cardLabelMap = {}
      ;(cardLabelsRes.data || []).forEach((cl) => {
        const prev = cardLabelMap[cl.card_id] || new Set()
        const next = new Set(prev)
        next.add(cl.label_id)
        cardLabelMap[cl.card_id] = next
      })

      // A board picked while this fetch was in flight (a ?board= link applied
      // by BoardsPage, a sidebar click, or an overlapping fetch's result) wins
      // over the one resolved above — otherwise the late landing puts the
      // restored board back. Its cards load below, since this set replaces
      // the cards map with the restored board's.
      const live = get().activeBoardId
      const activeId = live && live !== restoredId && (live === '__all__' || boardMap[live])
        ? live
        : restoredId

      set({
        boards: boardMap,
        archivedBoards: archivedMap,
        columns: columnMap,
        cards: cardMap,
        labels: labelMap,
        cardLabels: cardLabelMap,
        activeBoardId: activeId,
        loading: false,
        _loadedBoardCards: loaded,
        _allCardsLoaded: loadAll,
        error: fetchError ? { message: fetchError.message, action: 'fetchBoards' } : null,
      })
      if (activeId !== restoredId) get().fetchBoardCards(activeId)
    } catch (err) {
      logError('fetchBoards failed:', err)
      if (!navigator.onLine) {
        showToast.warn('You\'re offline — showing cached data')
      } else {
        showToast.error('Failed to load boards — check your connection')
      }
      set({ loading: false, error: { message: err.message || 'Network error', action: 'fetchBoards' } })
    }
  },

  // ============================================================
  // BOARD ACTIONS
  // ============================================================
  setActiveBoard: (boardId) => {
    // No board: forget the key rather than storing the string "null".
    if (boardId) localStorage.setItem(ACTIVE_BOARD_KEY, boardId)
    else localStorage.removeItem(ACTIVE_BOARD_KEY)
    set({ activeBoardId: boardId })
    if (boardId && boardId !== '__all__') {
      const board = get().boards[boardId]
      // Cards and columns stream only for the active board. An agent session
      // board keeps changing while you're elsewhere (the agent's writes are
      // its whole content), so coming back reloads its cards; any other board
      // lazy-loads them once (scoped-load path).
      if (board?.agent_session_id && get()._loadedBoardCards?.has(boardId)) get().fetchBoardCards(boardId, { refresh: true })
      else get().fetchBoardCards(boardId)
      // A board can arrive without its columns (an agent's new board, read by
      // fetchBoards before its columns committed): load them now.
      if (board && !Object.values(get().columns).some((c) => c.board_id === boardId)) {
        get().fetchBoardColumns(boardId)
      }
    }
    // Re-subscribe with the new board filter so realtime is scoped correctly
    if (get().subscriptions.length > 0) {
      get().subscribeToBoards()
    }
  },

  // Lazy-load one board's cards (+ their card_labels), merging without touching
  // already-loaded boards. Idempotent — a board loaded once is skipped.
  // While in flight the id sits in _loadingBoardCards so BoardView can show
  // card skeletons instead of a false "empty board" flash.
  //
  // `refresh` reloads a board already loaded, silently (its cards stay on
  // screen until the new ones land): fetched cards overwrite the held ones,
  // and the board's active cards the fetch no longer returns are dropped.
  // Drafts (temp ids), archived cards and cards mid-write or mid-delete keep
  // their local state.
  fetchBoardCards: async (boardId, { refresh = false } = {}) => {
    if (!boardId || boardId === '__all__') return
    if (!refresh && get()._loadedBoardCards?.has(boardId)) return
    if (!refresh) {
      set((state) => {
        const loadingNext = new Set(state._loadingBoardCards || [])
        loadingNext.add(boardId)
        return { _loadingBoardCards: loadingNext }
      })
    }
    try {
      const cardsRes = await supabase.from('cards').select('*').eq('board_id', boardId).eq('archived', false).order('position')
      if (cardsRes.error) {
        logError('Failed to fetch board cards:', cardsRes.error)
        // Not marked loaded, so opening the board again retries.
        showToast.error("Couldn't load this board's tasks — reopen it to try again")
        return
      }
      const newCards = cardsRes.data || []
      const ids = newCards.map((c) => c.id)
      const clRes = ids.length
        ? await supabase.from('card_labels').select('card_id, label_id').in('card_id', ids)
        : { data: [] }
      set((state) => {
        const cards = { ...state.cards }
        if (refresh) {
          const fetched = new Set(ids)
          for (const [id, c] of Object.entries(cards)) {
            if (c.board_id !== boardId || c.archived || fetched.has(id) || id.startsWith('temp-')) continue
            if (_inFlightCards.has(id)) continue
            delete cards[id]
          }
          newCards.forEach((c) => {
            if (_inFlightCards.has(c.id) || _pendingDeletes.has(c.id)) return
            cards[c.id] = c
          })
        } else {
          newCards.forEach((c) => { if (!state._loadedBoardCards?.has(c.board_id) || !cards[c.id]) cards[c.id] = c })
        }
        const cardLabels = { ...state.cardLabels }
        ;(clRes.data || []).forEach((cl) => {
          const next = new Set(cardLabels[cl.card_id] || [])
          next.add(cl.label_id)
          cardLabels[cl.card_id] = next
        })
        const loadedNext = new Set(state._loadedBoardCards || [])
        loadedNext.add(boardId)
        return { cards, cardLabels, _loadedBoardCards: loadedNext }
      })
    } catch (err) {
      logError('fetchBoardCards failed:', err)
      showToast.error("Couldn't load this board's tasks — reopen it to try again")
    } finally {
      if (!refresh) {
        set((state) => {
          const loadingNext = new Set(state._loadingBoardCards || [])
          loadingNext.delete(boardId)
          return { _loadingBoardCards: loadingNext }
        })
      }
    }
  },

  // One board's columns, merged in (see setActiveBoard).
  fetchBoardColumns: async (boardId) => {
    const { data, error } = await supabase.from('columns').select('*').eq('board_id', boardId).order('position')
    if (error) {
      logError('Failed to fetch board columns:', error)
      return
    }
    if (!data?.length) return
    set((state) => {
      const columns = { ...state.columns }
      data.forEach((c) => { columns[c.id] = c })
      return { columns }
    })
  },

  // Ensure cards for EVERY board are loaded — used by the cross-board surfaces
  // (all-tasks view, ⌘K search, boot due-date reminders). Only fetches boards
  // not already loaded, so it never overwrites in-progress edits on the active
  // board. Awaitable so callers can gate on complete data.
  ensureAllCardsLoaded: async () => {
    if (get()._allCardsLoaded) return
    const loaded = get()._loadedBoardCards || new Set()
    const allBoardIds = Object.keys(get().boards)
    const missing = allBoardIds.filter((id) => !loaded.has(id))
    try {
      const cardsRes = missing.length === 0
        ? { data: [] }
        : await supabase.from('cards').select('*').in('board_id', missing).eq('archived', false).order('position')
      if (cardsRes.error) {
        logError('Failed to fetch all cards:', cardsRes.error)
        showToast.error("Couldn't load every board's tasks — try again")
        return
      }
      const newCards = cardsRes.data || []
      const ids = newCards.map((c) => c.id)
      const clRes = ids.length
        ? await supabase.from('card_labels').select('card_id, label_id').in('card_id', ids)
        : { data: [] }
      set((state) => {
        const cards = { ...state.cards }
        newCards.forEach((c) => { cards[c.id] = c })
        const cardLabels = { ...state.cardLabels }
        ;(clRes.data || []).forEach((cl) => {
          const next = new Set(cardLabels[cl.card_id] || [])
          next.add(cl.label_id)
          cardLabels[cl.card_id] = next
        })
        return { cards, cardLabels, _allCardsLoaded: true, _loadedBoardCards: new Set(allBoardIds) }
      })
    } catch (err) {
      logError('ensureAllCardsLoaded failed:', err)
      showToast.error("Couldn't load every board's tasks — try again")
    }
  },

  // Cheap head-count of a board's archived cards — backs the Archived toggle's
  // count + visibility without pulling the rows. Called when a board is viewed.
  fetchArchivedCount: async (boardId) => {
    if (!boardId || boardId === '__all__') return
    const { count, error } = await supabase
      .from('cards')
      .select('id', { count: 'exact', head: true })
      .eq('board_id', boardId)
      .eq('archived', true)
    if (error) { logError('Failed to fetch archived count:', error); return }
    set((state) => ({ _archivedCounts: { ...state._archivedCounts, [boardId]: count || 0 } }))
  },

  // On-demand load of one board's archived cards (+ their card_labels), merged
  // into the same cards map. Idempotent per board per session. Triggered when
  // the Archived view opens — never on the boot/cross-board hot path.
  fetchArchivedCards: async (boardId) => {
    if (!boardId || boardId === '__all__') return
    if (get()._loadedArchivedBoards?.has(boardId)) return
    try {
      const cardsRes = await supabase.from('cards').select('*').eq('board_id', boardId).eq('archived', true).order('position')
      if (cardsRes.error) {
        logError('Failed to fetch archived cards:', cardsRes.error)
        showToast.error("Couldn't load archived tasks — try again")
        return
      }
      const rows = cardsRes.data || []
      const ids = rows.map((c) => c.id)
      const clRes = ids.length
        ? await supabase.from('card_labels').select('card_id, label_id').in('card_id', ids)
        : { data: [] }
      set((state) => {
        const cards = { ...state.cards }
        rows.forEach((c) => { cards[c.id] = c })
        const cardLabels = { ...state.cardLabels }
        ;(clRes.data || []).forEach((cl) => {
          const next = new Set(cardLabels[cl.card_id] || [])
          next.add(cl.label_id)
          cardLabels[cl.card_id] = next
        })
        const loadedNext = new Set(state._loadedArchivedBoards || [])
        loadedNext.add(boardId)
        return { cards, cardLabels, _loadedArchivedBoards: loadedNext, _archivedCounts: { ...state._archivedCounts, [boardId]: rows.length } }
      })
    } catch (err) {
      logError('fetchArchivedCards failed:', err)
      showToast.error("Couldn't load archived tasks — try again")
    }
  },

  addBoard: async (name, icon, customColumns, workspaceId = null, { projectId = null } = {}) => {
    if (!boardCreateLimiter()) { showToast.warn('Too many boards created — slow down'); return null }
    const sanitizedName = sanitizeTitle(name) || 'Untitled Board'

    // Read user from auth store instead of making a network call
    const user = useAuthStore.getState().user
    if (!user) return null

    const boardId = crypto.randomUUID()

    const validated = boardInsertSchema.safeParse({ id: boardId, name: sanitizedName, icon: icon || null, owner_id: user.id, workspace_id: workspaceId || null, project_id: projectId || null })
    if (!validated.success) {
      logError('Board validation failed:', validated.error.flatten())
      showToast.error('Invalid board data')
      return null
    }

    // Step 1: Insert board (trigger auto-adds owner to board_members)
    const { error } = await supabase
      .from('boards')
      .insert(validated.data)

    if (error) {
      logError('Failed to create board:', error)
      showToast.error('Failed to create board')
      return null
    }

    // Step 2: Fetch board back + insert columns in parallel
    // (board fetch needed because RLS SELECT depends on board_members trigger)
    const defaultColumns = customColumns || ['To Do', 'In Progress', 'Review', 'Done']
    const colInserts = defaultColumns.map((title, i) => ({
      board_id: boardId,
      title,
      position: i,
    }))

    const [boardRes, colsRes] = await Promise.all([
      supabase.from('boards').select().eq('id', boardId).single(),
      supabase.from('columns').insert(colInserts).select(),
    ])

    const board = boardRes.data
    const cols = colsRes.data
    if (!board) {
      logError('Board created but could not be loaded back:', boardRes.error, colsRes.error)
      showToast.error('Failed to create board')
      return null
    }

    set((state) => {
      const columnMap = { ...state.columns }
      ;(cols || []).forEach((c) => { columnMap[c.id] = c })
      return {
        boards: { ...state.boards, [board.id]: board },
        columns: columnMap,
      }
    })
    // Through setActiveBoard, so realtime re-subscribes to the new board.
    get().setActiveBoard(board.id)

    if (colsRes.error) {
      // The board exists but its sections didn't save: say so instead of a
      // success toast over a board with no sections.
      logError('Board created but its sections failed to save:', colsRes.error)
      showToast.error(`Board "${sanitizedName}" created, but its sections didn't save — add them from the board`)
    } else {
      showToast.success(`Board "${sanitizedName}" created`)
    }
    capture('board_created', { template: customColumns ? 'custom' : 'default' })
    useAuthStore.getState().markOnboardingStep('board')
    return board.id
  },

  updateBoardIcon: async (boardId, icon) => {
    const prevBoard = get().boards[boardId]
    set((state) => ({
      boards: { ...state.boards, [boardId]: { ...state.boards[boardId], icon } },
    }))
    const { error } = await supabase.from('boards').update({ icon }).eq('id', boardId)
    if (error) {
      logError('Failed to update board icon:', error)
      if (prevBoard) set((state) => ({ boards: { ...state.boards, [boardId]: prevBoard } }))
      showToast.error('Failed to update board icon')
    }
  },

  renameBoard: async (boardId, name) => {
    const prevBoard = get().boards[boardId]
    set((state) => ({
      boards: { ...state.boards, [boardId]: { ...state.boards[boardId], name } },
    }))
    const { error } = await supabase.from('boards').update({ name }).eq('id', boardId)
    if (error) {
      logError('Failed to rename board:', error)
      if (prevBoard) set((state) => ({ boards: { ...state.boards, [boardId]: prevBoard } }))
      showToast.error('Failed to rename board')
    }
  },

  // Move a board into a project (or out, with null). Owner-only in the DB.
  setBoardProject: async (boardId, projectId) => {
    const prevBoard = get().boards[boardId]
    if (!prevBoard) return
    const project_id = projectId || null
    set((state) => ({
      boards: { ...state.boards, [boardId]: { ...state.boards[boardId], project_id } },
    }))
    const { error } = await supabase.from('boards').update({ project_id }).eq('id', boardId)
    if (error) {
      logError('Failed to move board to project:', error)
      set((state) => ({ boards: { ...state.boards, [boardId]: prevBoard } }))
      showToast.error('Failed to move board')
    }
  },

  setBoardInstructions: async (boardId, text) => {
    const prevBoard = get().boards[boardId]
    if (!prevBoard) return false
    set((state) => ({
      boards: { ...state.boards, [boardId]: { ...state.boards[boardId], instructions: text } },
    }))
    const { error } = await supabase.from('boards').update({ instructions: text }).eq('id', boardId)
    if (error) {
      logError('Failed to save board instructions:', error)
      set((state) => ({ boards: { ...state.boards, [boardId]: prevBoard } }))
      showToast.error('Failed to save instructions')
      return false
    }
    return true
  },

  deleteBoard: async (boardId) => {
    const state = get()
    const prevBoard = state.boards[boardId]
    const prevColumns = Object.values(state.columns).filter((c) => c.board_id === boardId)
    const prevCards = Object.values(state.cards).filter((c) => c.board_id === boardId)
    const prevActiveId = state.activeBoardId

    // Optimistic remove from UI
    set((s) => {
      const { [boardId]: _, ...restBoards } = s.boards
      const columns = {}
      const cards = {}
      Object.values(s.columns).forEach((c) => { if (c.board_id !== boardId) columns[c.id] = c })
      Object.values(s.cards).forEach((c) => { if (c.board_id !== boardId) cards[c.id] = c })
      return { boards: restBoards, columns, cards }
    })
    // The fallback board goes through setActiveBoard: it may never have been
    // opened (its cards aren't loaded) and realtime is still on the old one.
    if (prevActiveId === boardId) {
      const remainingIds = Object.keys(get().boards)
      get().setActiveBoard(remainingIds[0] || null)
    }
    // Undo or a failed delete may put the user back on the restored board.
    const reactivate = (activeBefore) => {
      const now = get().activeBoardId
      if (now !== activeBefore) get().setActiveBoard(now)
    }

    // Realtime UPDATEs for this board are ignored until the delete settles.
    _pendingDeletes.add(boardId)
    let shouldDelete
    let deleteError = null
    try {
      shouldDelete = await undoableDelete('Board deleted — undo?')
      if (shouldDelete) {
        const { error } = await supabase.from('boards').delete().eq('id', boardId)
        deleteError = error
      }
    } finally {
      _pendingDeletes.delete(boardId)
    }

    if (shouldDelete) {
      const error = deleteError
      if (error) {
        logError('Failed to delete board:', error)
        const activeBefore = get().activeBoardId
        set((s) => {
          const columns = { ...s.columns }
          const cards = { ...s.cards }
          prevColumns.forEach((c) => { columns[c.id] = c })
          prevCards.forEach((c) => { cards[c.id] = c })
          // Same rule as the undo branch: only pull the user back to the
          // restored board if they aren't already on another valid one.
          const currentActiveId = s.activeBoardId
          const shouldRestoreActive = currentActiveId === null || !s.boards[currentActiveId]
          return {
            boards: { ...s.boards, [boardId]: prevBoard },
            columns,
            cards,
            activeBoardId: shouldRestoreActive ? prevActiveId : currentActiveId,
          }
        })
        reactivate(activeBefore)
        showToast.error('Failed to delete board — it was restored')
      } else {
        // The DB nulls board_id on the board's chats; mirror it locally.
        emitStoreEvent('board:deleted', { boardId })
      }
    } else {
      const activeBefore = get().activeBoardId
      set((s) => {
        const columns = { ...s.columns }
        const cards = { ...s.cards }
        prevColumns.forEach((c) => { columns[c.id] = c })
        prevCards.forEach((c) => { cards[c.id] = c })
        // Only restore activeBoardId if the user hasn't navigated to another valid board
        const currentActiveId = s.activeBoardId
        const shouldRestoreActive = currentActiveId === null || !s.boards[currentActiveId]
        return { boards: { ...s.boards, [boardId]: prevBoard }, columns, cards, activeBoardId: shouldRestoreActive ? prevActiveId : currentActiveId }
      })
      reactivate(activeBefore)
      showToast.restore('Board restored')
    }
  },

  // ============================================================
  // ARCHIVE (owner, 2026-12-15) — owner-only in the DB, like every board update
  // ============================================================
  archiveBoard: async (boardId) => {
    const state = get()
    const prevBoard = state.boards[boardId]
    if (!prevBoard) return false
    const prevColumns = Object.values(state.columns).filter((c) => c.board_id === boardId)
    const prevCards = Object.values(state.cards).filter((c) => c.board_id === boardId)
    const wasLoaded = state._loadedBoardCards?.has(boardId)
    const wasActive = state.activeBoardId === boardId
    const archived_at = new Date().toISOString()

    set((s) => {
      const { [boardId]: _, ...boards } = s.boards
      const columns = {}
      const cards = {}
      Object.values(s.columns).forEach((c) => { if (c.board_id !== boardId) columns[c.id] = c })
      Object.values(s.cards).forEach((c) => { if (c.board_id !== boardId) cards[c.id] = c })
      const loaded = new Set(s._loadedBoardCards || [])
      loaded.delete(boardId)
      return {
        boards,
        archivedBoards: { ...s.archivedBoards, [boardId]: { ...prevBoard, archived_at } },
        columns,
        cards,
        _loadedBoardCards: loaded,
      }
    })
    if (wasActive) get().setActiveBoard(Object.keys(get().boards)[0] || null)

    const { error } = await supabase.from('boards').update({ archived_at }).eq('id', boardId)
    if (error) {
      logError('Failed to archive board:', error)
      set((s) => {
        const { [boardId]: _, ...archivedBoards } = s.archivedBoards
        const columns = { ...s.columns }
        const cards = { ...s.cards }
        prevColumns.forEach((c) => { columns[c.id] = c })
        prevCards.forEach((c) => { cards[c.id] = c })
        const loaded = new Set(s._loadedBoardCards || [])
        if (wasLoaded) loaded.add(boardId)
        return { boards: { ...s.boards, [boardId]: prevBoard }, archivedBoards, columns, cards, _loadedBoardCards: loaded }
      })
      if (wasActive) get().setActiveBoard(boardId)
      showToast.error('Failed to archive board')
      return false
    }
    showToast.undoable('Board archived', () => get().restoreBoard(boardId))
    return true
  },

  // Not optimistic: the board comes back together with its columns, so it
  // never opens empty. Its cards load when it's opened (or by the next
  // cross-board view, hence _allCardsLoaded: false).
  restoreBoard: async (boardId) => {
    const prev = get().archivedBoards[boardId]
    if (!prev) return false
    const [updateRes, columnsRes] = await Promise.all([
      supabase.from('boards').update({ archived_at: null }).eq('id', boardId),
      supabase.from('columns').select('*').eq('board_id', boardId).order('position'),
    ])
    if (updateRes.error) {
      logError('Failed to restore board:', updateRes.error)
      showToast.error('Failed to restore board')
      return false
    }
    if (columnsRes.error) logError('Failed to load restored board columns:', columnsRes.error)
    set((s) => {
      const { [boardId]: _, ...archivedBoards } = s.archivedBoards
      const columns = { ...s.columns }
      ;(columnsRes.data || []).forEach((c) => { columns[c.id] = c })
      return {
        archivedBoards,
        boards: { ...s.boards, [boardId]: { ...prev, archived_at: null } },
        columns,
        _allCardsLoaded: false,
      }
    })
    return true
  },

  // Delete from the Archived boards dialog: the same undo window as deleteBoard.
  deleteArchivedBoard: async (boardId) => {
    const prev = get().archivedBoards[boardId]
    if (!prev) return
    const putBack = () => set((s) => ({ archivedBoards: { ...s.archivedBoards, [boardId]: prev } }))
    set((s) => {
      const { [boardId]: _, ...archivedBoards } = s.archivedBoards
      return { archivedBoards }
    })
    _pendingDeletes.add(boardId)
    let shouldDelete
    let deleteError = null
    try {
      shouldDelete = await undoableDelete('Board deleted — undo?')
      if (shouldDelete) {
        const { error } = await supabase.from('boards').delete().eq('id', boardId)
        deleteError = error
      }
    } finally {
      _pendingDeletes.delete(boardId)
    }
    if (!shouldDelete) {
      putBack()
      showToast.restore('Board restored')
    } else if (deleteError) {
      logError('Failed to delete archived board:', deleteError)
      putBack()
      showToast.error('Failed to delete board — it was kept')
    } else {
      emitStoreEvent('board:deleted', { boardId })
    }
  },

  // ============================================================
  // GETTERS
  // ============================================================
  getActiveBoard: () => {
    const state = get()
    return state.boards[state.activeBoardId] || null
  },

  getBoardColumns: (boardId) => {
    return Object.values(get().columns)
      .filter((c) => c.board_id === boardId)
      .sort((a, b) => a.position - b.position)
  },

  getBoardCards: (boardId) => {
    return Object.values(get().cards)
      .filter((c) => c.board_id === boardId)
  },
})
