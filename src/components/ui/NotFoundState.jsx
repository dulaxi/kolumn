import { Link } from 'react-router-dom'
import PixelKlay from '../klay/PixelKlay'
import KolumnLockup from '../layout/KolumnLockup'
import Button from './Button'

/**
 * NotFoundState — the app's single "it isn't here" surface.
 *
 * Klay's `look` animation is the shared signal for lost things; scale is
 * the only difference between the full-page 404 (headline treatment) and
 * in-app dead ends (quiet treatment). Every instance MUST offer a way
 * out — the workspace state used to be a dead end with no action at all.
 *
 * <NotFoundState
 *   eyebrow="404"
 *   title="This page wandered off"
 *   body="Klay looked everywhere. The link may be old, or the page moved."
 *   actions={[{ label: 'Back to Dashboard', to: '/dashboard' },
 *             { label: 'Go to Boards', to: '/boards', variant: 'ghost' }]}
 * />
 */
export default function NotFoundState({
  eyebrow,
  title,
  body,
  actions = [],
  klayPx = 2,
  size = 'inline',
  logo = false,
  className = '',
}) {
  const isPage = size === 'page'
  return (
    <div className={`flex flex-col items-center justify-center text-center px-6 ${className}`}>
      {/* Standalone pages (the 404) render outside the app chrome, so the
          logo has to come along — in-app states already sit under it. */}
      {/* claude.ai's 404 (measured 2026-12-09) pins the logo to the top
          edge instead of stacking it on the content. */}
      {logo && (
        <KolumnLockup text={20} className="fixed top-6 left-1/2 -translate-x-1/2" />
      )}

      <PixelKlay animation="look" px={klayPx} label="Klay looking around" />

      {eyebrow && (
        <span className="font-mono text-caption tracking-[0.14em] text-[var(--text-muted)] mt-4">
          {eyebrow}
        </span>
      )}

      <h1
        className={
          isPage
            ? 'font-heading text-heading leading-7 font-[425] text-[var(--text-primary)] mt-5 mb-2'
            : 'text-prose font-medium text-[var(--text-primary)] mt-2.5 mb-1'
        }
      >
        {title}
      </h1>

      {body && (
        <p
          className={`text-balance ${
            isPage ? 'text-body leading-5 text-[var(--text-secondary)] mb-6 max-w-[448px]' : 'text-footnote text-[var(--text-muted)] mb-3.5 max-w-sm'
          }`}
        >
          {body}
        </p>
      )}

      {actions.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {actions.map(({ label, to, variant = 'primary' }) => (
            <Button
              key={label}
              asChild
              variant={variant}
              size={isPage ? 'lg' : 'sm'}
            >
              <Link to={to}>{label}</Link>
            </Button>
          ))}
        </div>
      )}
    </div>
  )
}
