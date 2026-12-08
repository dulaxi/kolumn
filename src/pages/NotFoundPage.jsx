import NotFoundState from '../components/ui/NotFoundState'
import { usePublicTheme } from '../hooks/usePublicTheme'

export default function NotFoundPage() {
  // The catch-all route sits outside AppLayout: pinned light like the
  // other public pages.
  usePublicTheme()
  return (
    <div className="min-h-screen bg-[var(--surface-page)] flex flex-col items-center justify-center px-4">
      <NotFoundState
        size="page"
        logo
        klayPx={3}
        eyebrow="404"
        title="Page not found"
        body="Klay looked everywhere. The link may be old, or the page moved."
        actions={[
          { label: 'Back to Dashboard', to: '/dashboard' },
          { label: 'Go to Boards', to: '/boards', variant: 'ghost' },
        ]}
      />
    </div>
  )
}
