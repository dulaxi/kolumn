import { useEffect, useCallback, useState, lazy, Suspense } from 'react'
import { createPortal } from 'react-dom'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { IconContext } from '@phosphor-icons/react'
import { ICON_DEFAULTS, MARKETING_ICON_DEFAULTS } from './constants/icons'
import AppLayout from './components/layout/AppLayout'
import ProtectedRoute from './components/auth/ProtectedRoute'
import ChatToThreads from './components/layout/ChatToThreads'
import ErrorBoundary from './components/ErrorBoundary'
import Spinner from './components/ui/Spinner'
import MarketingLayout from './components/marketing/MarketingLayout'
import { marketingRouteElements } from './components/marketing/MarketingRoutes'
import ScrollToTop from './components/marketing/ScrollToTop'
import HeadMeta from './components/marketing/HeadMeta'
import { useIsMobile } from './hooks/useMediaQuery'


const LandingPage = lazy(() => import('./pages/LandingPage'))
const OnboardingPage = lazy(() => import('./pages/OnboardingPage'))
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'))
const UpdatePasswordPage = lazy(() => import('./pages/UpdatePasswordPage'))
const UpgradeProPage = lazy(() => import('./pages/UpgradeProPage'))
const PlanPickerPage = lazy(() => import('./pages/PlanPickerPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const BoardsPage = lazy(() => import('./pages/BoardsPage'))
const AgentsPage = lazy(() => import('./pages/AgentsPage'))
// Calendar + Notes were removed from the product (files deleted in the
// 2026-08-05 repo cleanup). If a calendar returns, build it as a board
// view-toggle, not a page; notes data + noteStore still exist server-side.
const SettingsRedirect = lazy(() => import('./components/settings/SettingsRedirect'))
const WorkspacePage = lazy(() => import('./pages/WorkspacePage'))
const ChatPage = lazy(() => import('./pages/ChatPage'))
const ChatListPage = lazy(() => import('./pages/ChatListPage'))
const ProjectsPage = lazy(() => import('./pages/ProjectsPage'))
const ProjectPage = lazy(() => import('./pages/ProjectPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))
// Dev-only pages: the import() sits behind import.meta.env.DEV so a
// production build drops the chunks entirely (the routes below are DEV-gated
// too). `npm run og` and `npm run visual` run on the dev server.
const AssetPreviewSandbox = import.meta.env.DEV ? lazy(() => import('./pages/AssetPreviewSandbox')) : null
const AgentsLookSandbox = import.meta.env.DEV ? lazy(() => import('./pages/sandbox/AgentsLookSandbox')) : null
const AgentCardsSandbox = import.meta.env.DEV ? lazy(() => import('./pages/sandbox/AgentCardsSandbox')) : null
const SystemCatalog = import.meta.env.DEV ? lazy(() => import('./pages/sandbox/SystemCatalog')) : null

function UndoListener() {
  const handleClick = useCallback((e) => {
    const undoBtn = e.target.closest('[data-undo-id]')
    if (undoBtn) {
      const id = undoBtn.getAttribute('data-undo-id')
      window.dispatchEvent(new CustomEvent(`kolumn:undo:${id}`))
    }
  }, [])

  useEffect(() => {
    document.addEventListener('click', handleClick)
    return () => document.removeEventListener('click', handleClick)
  }, [handleClick])

  return null
}

export default function App() {
  // Toaster can't exist during SSR (it portals to document.body, which
  // Node doesn't have) — a prerendered page's tree structurally never
  // includes it. Gating its first client render behind an effect makes
  // hydrateRoot's very first pass match that "nothing here" shape exactly;
  // it mounts one tick later, imperceptibly, since no toast is ever active
  // this early anyway. Without the gate, hydration for this fiber has
  // nothing server-rendered to reconcile against and logs an isolated
  // (but avoidable) `[hydrate] recovered` mismatch for it specifically.
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  // Phones get toasts at the bottom, in thumb reach and clear of the 48px
  // bar; desktop keeps top-center. The hook is window-safe for prerender.
  const isMobile = useIsMobile()

  return (
    <IconContext.Provider value={ICON_DEFAULTS}>
    <BrowserRouter>
      <ScrollToTop />
      <HeadMeta />
      <UndoListener />

      <Suspense fallback={<div className="min-h-screen bg-[var(--surface-page)] flex items-center justify-center"><Spinner size={20} /></div>}>
        <Routes>
          {/* Marketing is prerendered with no provider, so it opts out of the
              product icon defaults to keep client and static markup identical. */}
          <Route path="/" element={<IconContext.Provider value={MARKETING_ICON_DEFAULTS}><ErrorBoundary><LandingPage /></ErrorBoundary></IconContext.Provider>} />
          <Route element={<IconContext.Provider value={MARKETING_ICON_DEFAULTS}><MarketingLayout /></IconContext.Provider>}>{marketingRouteElements()}</Route>
          {import.meta.env.DEV && (
            <Route path="/sandbox/asset-preview" element={<ErrorBoundary><AssetPreviewSandbox /></ErrorBoundary>} />
          )}
          {import.meta.env.DEV && (
            <Route path="/sandbox/agents-look" element={<ErrorBoundary><AgentsLookSandbox /></ErrorBoundary>} />
          )}
          {import.meta.env.DEV && (
            <Route path="/sandbox/agent-cards" element={<ErrorBoundary><AgentCardsSandbox /></ErrorBoundary>} />
          )}
          {import.meta.env.DEV && (
            <Route path="/sandbox/system" element={<ErrorBoundary><SystemCatalog /></ErrorBoundary>} />
          )}
          {import.meta.env.DEV && (
            <Route path="/sandbox/upgrade-pro" element={<ErrorBoundary><UpgradeProPage /></ErrorBoundary>} />
          )}
          <Route path="/onboarding" element={<ErrorBoundary><OnboardingPage /></ErrorBoundary>} />
          <Route path="/forgot-password" element={<ErrorBoundary><ForgotPasswordPage /></ErrorBoundary>} />
          <Route path="/update-password" element={<ErrorBoundary><UpdatePasswordPage /></ErrorBoundary>} />
          {/* Auth-protected but renders OUTSIDE AppLayout — checkout-style
              focused view, no sidebar. */}
          <Route
            path="/upgrade/pro"
            element={
              <ProtectedRoute>
                <ErrorBoundary><UpgradeProPage /></ErrorBoundary>
              </ProtectedRoute>
            }
          />
          <Route
            path="/plans"
            element={
              <ProtectedRoute>
                <ErrorBoundary><PlanPickerPage /></ErrorBoundary>
              </ProtectedRoute>
            }
          />
          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="dashboard" element={<ErrorBoundary><DashboardPage /></ErrorBoundary>} />
            <Route path="threads" element={<ErrorBoundary><ChatListPage /></ErrorBoundary>} />
            <Route path="threads/:id" element={<ErrorBoundary><ChatPage /></ErrorBoundary>} />
            <Route path="chat" element={<ChatToThreads />} />
            <Route path="chat/:id" element={<ChatToThreads />} />
            <Route path="projects" element={<ErrorBoundary><ProjectsPage /></ErrorBoundary>} />
            <Route path="projects/:id" element={<ErrorBoundary><ProjectPage /></ErrorBoundary>} />
            <Route path="boards/*" element={<ErrorBoundary><BoardsPage /></ErrorBoundary>} />
            <Route path="agents" element={<ErrorBoundary><AgentsPage /></ErrorBoundary>} />
            <Route path="build" element={<Navigate to="/agents" replace />} />
            <Route path="workspace" element={<ErrorBoundary><WorkspacePage /></ErrorBoundary>} />
            <Route path="settings" element={<SettingsRedirect />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>

      {mounted && createPortal(
        <Toaster
          position={isMobile ? 'bottom-center' : 'top-center'}
          toastOptions={{
            duration: 3000,
          }}
          // Portal-to-body + explicit z-index above any Modal (default 40 —
          // see the full app-wide z-index ledger in Modal.jsx).
          // Modals also portal to body — without ALSO portaling the Toaster,
          // it would render inside <div id="root"> (z-auto) and any modal
          // would visually cover it regardless of the local z-index value.
          //
          // Positioned AFTER the Suspense/Routes tree (not before), and
          // gated on `mounted` (see above): a portal fiber preceding a
          // Suspense boundary that a prerendered page's SSR tree doesn't
          // itself render (Toaster can't run in Node — no document) throws
          // off hydrateRoot's DOM-matching for everything that follows it
          // inside #root, even though the portal produces no DOM at this
          // position. Confirmed empirically while wiring up
          // marketing-page prerendering (task-12): moving this portal after
          // the routed content took hydration on /pricing from a full-tree
          // "[hydrate] recovered" mismatch down to one isolated warning for
          // this fiber alone; the `mounted` gate above clears that last one
          // by giving this nothing to hydrate against on the first pass.
          // Keep it last, and keep the gate.
          containerStyle={{ zIndex: 100 }}
          containerProps={{ role: 'status', 'aria-live': 'polite' }}
        />,
        document.body,
      )}
    </BrowserRouter>
    </IconContext.Provider>
  )
}
