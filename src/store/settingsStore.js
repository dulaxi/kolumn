import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { applyTheme } from '../utils/theme'
import { applyMotion } from '../utils/motion'

// v0 → v1: the theme setting used 'default' to mean light; it is now an
// explicit 'system' | 'light' | 'dark'. Persisted 'default' becomes 'light'
// (preserving the user's effective theme rather than switching them to
// system-following behavior they never chose).
//
// v1 → v2: the mono card font was SF Mono, a macOS-only system font that fell
// through to generic monospace on every other platform. It is now a bundled
// JetBrains Mono. A stale 'sf-mono' has to be rewritten rather than left to
// fall back: nothing matches it any more, so the card would silently render
// in Inter AND the Settings control would find no option to put its thumb
// under, leaving the row with no selection showing at all.
//
// v2 → v3: favoriteBoards (a list of board ids) became pins, one ordered list
// of { kind: 'project' | 'board', id } so projects can be pinned too. Order is
// kept; favoriteBoards is deleted.
//
// v3 → v4: userTools, the composer's saved /commands, defaults to [].
//
// v4 → v5: the composer's scope ('board' | 'selected' | 'all') and mode
// ('auto' | 'ask') pickers, defaulting to 'board' and 'auto'.
//
// v5 → v6: boardShow ('all' | 'pinned') is dropped. A pinned board now
// lives only in the Pinned section, so "Pinned only" could show nothing.
//
// Migrations are cumulative — zustand runs this once with whatever version
// was stored, so both branches must stay here, not be replaced.
export function migrateSettingsState(persistedState, version) {
  let state = persistedState
  if (state?.theme === 'default') {
    state = { ...state, theme: 'light' }
  }
  if (state?.font === 'sf-mono') {
    state = { ...state, font: 'jetbrains-mono' }
  }
  if (state && 'favoriteBoards' in state) {
    const { favoriteBoards, ...rest } = state
    state = {
      ...rest,
      pins: rest.pins || (favoriteBoards || []).map((id) => ({ kind: 'board', id })),
    }
  }
  // `version` is undefined when called directly (tests): only a real older save gets it.
  if (version !== undefined && version < 4 && state && !Array.isArray(state.userTools)) {
    state = { ...state, userTools: [] }
  }
  if (version !== undefined && version < 5 && state) {
    state = { composerScope: 'board', composerMode: 'auto', ...state }
  }
  if (state && 'boardShow' in state) {
    const { boardShow: _show, ...rest } = state
    state = rest
  }
  return state
}

// What survives a reload. The mobile menu and the workspace sidebar are
// moments, not preferences: they start closed. The workspace sidebar
// collapses the main one while open, so save the collapse state it will
// restore, not its own.
export function persistedSettings(state) {
  const { mobileMenuOpen: _menu, workspaceSidebarOpen, _sidebarBeforeWorkspace, ...rest } = state
  return workspaceSidebarOpen ? { ...rest, sidebarCollapsed: _sidebarBeforeWorkspace } : rest
}

export const useSettingsStore = create(
  persist(
    (set, get) => ({
      sidebarCollapsed: false,
      theme: 'system',
      motion: 'system', // 'system' | 'full' | 'reduced' — see utils/motion.js
      font: 'mona-sans',
      mobileMenuOpen: false,
      pins: [], // [{ kind: 'project' | 'board', id }], ordered by when pinned
      boardSort: 'name',   // 'name' | 'created'
      collapsedSpaces: {}, // { [workspaceId]: true } — persists workspace collapse state
      boardsCollapsed: false,
      sharedBoardsCollapsed: false,
      labelStyle: 'default',
      iconStyle: 'boxed',
      workspaceSidebarOpen: false,
      _sidebarBeforeWorkspace: false,
      ghostBoards: {}, // { [boardId]: true } — per-board "ghost mode" armed state
      // The composer's saved /commands: { cmd, label, hint, icon, blanks, prompt }.
      userTools: [],
      addUserTool: (tool) => set((s) => ({ userTools: [...s.userTools, tool] })),
      // The composer's pickers: what Kolumn may change, and whether it asks first.
      composerScope: 'board', // 'board' | 'selected' | 'all'
      composerMode: 'auto',   // 'auto' | 'ask'
      setComposerScope: (composerScope) => set({ composerScope }),
      setComposerMode: (composerMode) => set({ composerMode }),
      // The composer put away under the board (its hover grab bar); ⌘J or the
      // handle at the bottom edge brings it back.
      composerHidden: false,
      setComposerHidden: (composerHidden) => set({ composerHidden }),
      removeUserTool: (cmd) => set((s) => ({ userTools: s.userTools.filter((t) => t.cmd !== cmd) })),
      toggleSidebar: () =>
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setSidebarCollapsed: (val) => set({ sidebarCollapsed: val }),
      openWorkspaceSidebar: () => set((s) => ({
        workspaceSidebarOpen: true,
        _sidebarBeforeWorkspace: s.sidebarCollapsed,
        sidebarCollapsed: true,
      })),
      closeWorkspaceSidebar: () => set((s) => ({
        workspaceSidebarOpen: false,
        sidebarCollapsed: s._sidebarBeforeWorkspace,
      })),
      toggleWorkspaceSidebar: () => {
        const s = get()
        if (s.workspaceSidebarOpen) {
          set({ workspaceSidebarOpen: false, sidebarCollapsed: s._sidebarBeforeWorkspace })
        } else {
          set({ workspaceSidebarOpen: true, _sidebarBeforeWorkspace: s.sidebarCollapsed, sidebarCollapsed: true })
        }
      },
      toggleMobileMenu: () => set((s) => ({ mobileMenuOpen: !s.mobileMenuOpen })),
      closeMobileMenu: () => set({ mobileMenuOpen: false }),
      setTheme: (theme) => {
        set({ theme })
        applyTheme(theme)
      },
      setMotion: (motion) => {
        set({ motion })
        applyMotion(motion)
      },
      setFont: (font) => set({ font }),
      togglePin: (kind, id) => {
        const pins = get().pins
        const has = pins.some((p) => p.kind === kind && p.id === id)
        set({
          pins: has
            ? pins.filter((p) => !(p.kind === kind && p.id === id))
            : [...pins, { kind, id }],
        })
      },
      isPinned: (kind, id) => get().pins.some((p) => p.kind === kind && p.id === id),
      toggleSpaceCollapsed: (workspaceId) => set((s) => {
        const next = { ...s.collapsedSpaces }
        if (next[workspaceId]) delete next[workspaceId]
        else next[workspaceId] = true
        return { collapsedSpaces: next }
      }),
      toggleBoardsCollapsed: () => set((s) => ({ boardsCollapsed: !s.boardsCollapsed })),
      toggleSharedBoardsCollapsed: () => set((s) => ({ sharedBoardsCollapsed: !s.sharedBoardsCollapsed })),
      // Cycle through the three label render styles on tap:
      //   default (/text prose) → alt (outline pill) → dot (color dot) → …
      toggleLabelStyle: () => set((s) => {
        const next = { default: 'alt', alt: 'dot', dot: 'default' }
        return { labelStyle: next[s.labelStyle] || 'alt' }
      }),
      toggleIconStyle: () => set((s) => ({ iconStyle: s.iconStyle === 'plain' ? 'boxed' : 'plain' })),
      toggleGhostMode: (boardId) => set((s) => {
        const next = { ...s.ghostBoards }
        if (next[boardId]) delete next[boardId]
        else next[boardId] = true
        return { ghostBoards: next }
      }),
      isGhostArmed: (boardId) => !!get().ghostBoards[boardId],

      // Sidebar board list: how it is ordered, and whether it is filtered.
      // Local like the rest of this store — a per-device view preference, not
      // data. 'created' reads the created_at the boards query already selects;
      // nothing here needs a schema change.
      setBoardSort: (boardSort) => set({ boardSort }),
    }),
    {
      name: 'kolumn-settings',
      version: 6,
      migrate: migrateSettingsState,
      partialize: persistedSettings,
    }
  )
)
