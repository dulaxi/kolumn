import { useEffect, useMemo, useState } from 'react'
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import Sidebar from './Sidebar'
import WorkspaceSidebar from './WorkspaceSidebar'
import Header from './Header'
import { HeaderSlotProvider } from './headerSlot'
import SearchDialog from '../SearchDialog'
import ShortcutsSheet from '../ShortcutsSheet'
import SettingsModal from '../settings/SettingsModal'
import CreateBoardModal from '../board/CreateBoardModal'
import Button from '../ui/Button'
import InlineNotice from '../ui/InlineNotice'
import { useSettingsStore } from '../../store/settingsStore'
import { useAuthStore } from '../../store/authStore'
import { useAppTheme } from '../../hooks/useAppTheme'
import { applyMotion } from '../../utils/motion'
import { mountAnnouncer } from '../../utils/announce'
import { useIsDesktop } from '../../hooks/useMediaQuery'
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts'
import { useAppData } from '../../hooks/useAppData'
import { useBoardStore } from '../../store/boardStore'
import { resumeStep } from '../../lib/onboardingSteps'
import OfflineBanner from './OfflineBanner'
import SkipLink from '../marketing/SkipLink'
import InlineErrorBoundary from '../InlineErrorBoundary'
import { SidebarShellError } from './SidebarFallback'

const pageTitles = {
  '/dashboard': 'Home',
  '/boards': 'Boards',
  '/build': 'Builder',
  '/workspace': 'Workspace',
}

export default function AppLayout() {
  const profile = useAuthStore((s) => s.profile)
  const collapsed = useSettingsStore((s) => s.sidebarCollapsed)
  const workspaceSidebarOpen = useSettingsStore((s) => s.workspaceSidebarOpen)
  const motion = useSettingsStore((s) => s.motion)
  const font = useSettingsStore((s) => s.font)
  const isDesktop = useIsDesktop()
  const location = useLocation()
  const navigate = useNavigate()
  const toggleSidebar = useSettingsStore((s) => s.toggleSidebar)
  // While the phone drawer is open the page behind it is inert: Tab stays
  // in the drawer and screen readers don't wander behind it (audit A12).
  const mobileMenuOpen = useSettingsStore((s) => s.mobileMenuOpen)
  const drawerOpen = !isDesktop && mobileMenuOpen

  const [searchOpen, setSearchOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settingsSection, setSettingsSection] = useState('general')
  // null | { workspaceId } — create-board modal opens over whatever page
  // you're on (no pre-navigation); only after creation do we go to /boards.
  const [createBoard, setCreateBoard] = useState(null)

  const { showMigration, migrating, handleMigrate, handleSkipMigration } = useAppData()

  // Apply the resolved theme (following the OS under 'system'). Public pages
  // re-apply light themselves (usePublicTheme).
  useAppTheme()

  useEffect(() => {
    applyMotion(motion)
  }, [motion])

  // The app's polite live region, in place before its first message.
  useEffect(() => { mountAnnouncer() }, [])

  useEffect(() => {
    document.documentElement.style.removeProperty('font-family')
  }, [font])

  // Listen for global "open this dialog" events so menus can trigger them
  useEffect(() => {
    const openSearch = () => setSearchOpen(true)
    const openShortcuts = () => setShortcutsOpen(true)
    const openSettings = (e) => {
      setSettingsSection(e?.detail?.section || 'general')
      setSettingsOpen(true)
    }
    const openCreateBoard = (e) => {
      setCreateBoard({ workspaceId: e?.detail?.workspaceId || null, projectId: e?.detail?.projectId || null })
    }
    window.addEventListener('kolumn:focus-search', openSearch)
    window.addEventListener('kolumn:open-shortcuts', openShortcuts)
    window.addEventListener('kolumn:open-settings', openSettings)
    window.addEventListener('kolumn:create-board', openCreateBoard)
    return () => {
      window.removeEventListener('kolumn:focus-search', openSearch)
      window.removeEventListener('kolumn:open-shortcuts', openShortcuts)
      window.removeEventListener('kolumn:open-settings', openSettings)
      window.removeEventListener('kolumn:create-board', openCreateBoard)
    }
  }, [])

  // Reopen Settings after returning from a focused route that lives outside
  // this layout (e.g. the /plans page's Back button). That route unmounts
  // AppLayout, so a same-tick custom event would land before this listener
  // exists — a sessionStorage breadcrumb survives the remount instead.
  useEffect(() => {
    const pane = sessionStorage.getItem('kolumn:reopen-settings')
    if (pane) {
      sessionStorage.removeItem('kolumn:reopen-settings')
      setSettingsSection(pane)
      setSettingsOpen(true)
    }
  }, [])

  // Global keyboard shortcuts.
  //
  // Search / sidebar / cheatsheet bindings are suppressed while one of
  // our dialogs is already on screen — otherwise pressing `/` while the
  // `?` sheet is open would stack a search modal on top. The `?` toggle
  // stays live so users can dismiss the sheet with the same key that
  // opened it.
  //
  // `n` (new card) and `Esc` (close panel) fire global custom events
  // that BoardsPage listens for. They live here so the listener is
  // installed once at the layout level instead of being re-installed
  // every time BoardsPage mounts.
  const aDialogIsOpen = searchOpen || shortcutsOpen || settingsOpen || !!createBoard
  const onBoardsPage = location.pathname.startsWith('/boards')

  const shortcuts = useMemo(() => [
    { key: 'k', mod: true, when: () => !aDialogIsOpen, handler: (e) => { e.preventDefault(); setSearchOpen(true) } },
    { key: 'b', mod: true, when: () => !aDialogIsOpen, handler: (e) => { e.preventDefault(); toggleSidebar() } },
    { key: '/', when: () => !aDialogIsOpen, handler: (e) => { e.preventDefault(); setSearchOpen(true) } },
    { key: '?', shift: true, handler: (e) => { e.preventDefault(); setShortcutsOpen((v) => !v) } },
    {
      key: 'Escape',
      allowInInput: true,
      handler: () => {
        window.dispatchEvent(new CustomEvent('kolumn:close-panel'))
        const active = document.activeElement
        if (active?.tagName === 'INPUT' || active?.tagName === 'TEXTAREA') active.blur()
      },
    },
    // Not under an open dialog (a card, the label manager, a confirm): the
    // new task would open behind it.
    { key: 'n', when: () => onBoardsPage && !aDialogIsOpen && !document.querySelector('[aria-modal="true"]'), handler: () => window.dispatchEvent(new CustomEvent('kolumn:new-card')) },
  ], [toggleSidebar, aDialogIsOpen, onBoardsPage])
  useKeyboardShortcuts(shortcuts)

  // Match the base path for title — on /boards, show the active board name
  const basePath = '/' + (location.pathname.split('/')[1] || '')
  // /chat/:id uses the wide project-page layout (conversation + card rail);
  // the /chat list keeps the narrow reading column. Filter(Boolean) so a
  // trailing slash on the bare list route (/chat/) doesn't misclassify as detail.
  const isChatDetail = basePath === '/chat' && location.pathname.split('/').filter(Boolean).length > 1
  const activeBoardName = useBoardStore((s) => s.boards[s.activeBoardId]?.name)
  const title = basePath === '/boards' && activeBoardName
    ? activeBoardName
    : pageTitles[basePath] || 'Kolumn'

  // Un-onboarded profiles (new OAuth signups, abandoned flows) finish
  // onboarding before seeing the shell. Existing users are backfilled.
  // Must come after every hook above — never between hooks.
  if (profile && !profile.onboarded_at) {
    return <Navigate to={`/onboarding?step=${resumeStep(profile)}`} replace />
  }

  return (
    <div className="h-screen flex flex-col bg-[var(--surface-board)] overflow-hidden">
      {/* First tab stop on every page: past the sidebar to <main> (audit
          A13). Visually hidden until it takes keyboard focus. */}
      <SkipLink />
      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
      <ShortcutsSheet open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} initialSection={settingsSection} />
      {createBoard && (
        <CreateBoardModal
          workspaceId={createBoard.workspaceId}
          projectId={createBoard.projectId}
          onClose={() => setCreateBoard(null)}
          onCreated={() => navigate('/boards')}
        />
      )}
      <OfflineBanner />
      <InlineErrorBoundary
        name="sidebar"
        fallback={(retry) => (isDesktop ? <SidebarShellError onRetry={retry} collapsed={collapsed} /> : null)}
      >
        <Sidebar />
      </InlineErrorBoundary>
      <WorkspaceSidebar />
      <div
        inert={drawerOpen || undefined}
        className={`flex-1 min-h-0 flex flex-col slide-motion transition-[margin] duration-(--dur-layout) ${
          isDesktop
            ? workspaceSidebarOpen
              ? 'ml-[calc(3rem+280px)]'
              // --sidebar-w is Sidebar.jsx's expanded width; border-box,
              // so this offset sits flush against its 1px border.
              : collapsed ? 'ml-12' : 'ml-(--sidebar-w)'
            : 'ml-0'
        }`}
      >
        <HeaderSlotProvider>
        <InlineErrorBoundary name="header">
          <Header />
        </InlineErrorBoundary>
        {/* Page heading — OUTSIDE the scroll container so it stays pinned.
            /boards owns its own heading row (inline with Share/Sort/Filter). */}
        {/* Shown on phones too — the 48px phone bar carries no title. */}
        {!['/dashboard', '/workspace', '/boards', '/build', '/chat', '/projects'].includes(basePath) && (
          <div className="shrink-0 px-4 sm:px-8 w-full max-w-5xl mx-auto">
            <header className="flex items-end h-9 md:h-9 shrink-0 mb-6">
              <h1 className="font-heading font-[425] text-page-title tracking-tight text-[var(--text-primary)] flex items-center gap-2 min-w-0">
                <span className="truncate">{title}</span>
              </h1>
            </header>
          </div>
        )}
        {/* Dashboard on phones: no bottom padding, or its sticky composer
            dock would stop 48px short of the screen edge (padding insets
            the sticky area). */}
        {/* id + tabIndex -1: the skip link's target, and where focus goes
            when a control on the page disappears with nothing to replace
            it (FreePlanPill). outline-none: a whole page needs no ring. */}
        <main id="main" tabIndex={-1} className={`outline-none flex-1 min-h-0 flex flex-col ${basePath === '/boards' ? 'px-4 sm:px-8' : `px-4 sm:px-8 pb-12 ${basePath === '/dashboard' ? 'max-sm:pb-0' : ''} ${isChatDetail ? 'max-w-7xl' : 'max-w-5xl'} mx-auto overflow-y-auto w-full subtle-scrollbar`} ${isDesktop && basePath === '/boards' ? 'pt-4' : ''}`}>
          {/* Migration banner */}
          {showMigration && (
            <InlineNotice variant="success" className="mb-4 justify-between">
              <div className="flex-1">
                <p className="text-body font-medium text-[var(--text-primary)]">Local data detected</p>
                <p className="text-caption text-[var(--text-secondary)] mt-0.5">
                  Import your existing boards and notes into your account?
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button variant="ghost" size="sm" onClick={handleSkipMigration}>Skip</Button>
                <Button variant="secondary" size="sm" onClick={handleMigrate} disabled={migrating} loading={migrating} loadingText="Importing">
                  Import data
                </Button>
              </div>
            </InlineNotice>
          )}
          <Outlet />
        </main>
        </HeaderSlotProvider>
      </div>
    </div>
  )
}
