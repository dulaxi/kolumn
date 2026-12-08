import PixelKlay from '../klay/PixelKlay'

function mergeClassNames(...parts) {
  return parts.filter(Boolean).join(' ')
}

/**
 * EmptyState — centered illustration + title + optional body + optional action.
 * Used for "nothing here yet" placeholders (empty lists, empty boards, no
 * search results with a call to action, etc).
 *
 * Pass EITHER `icon` (a Phosphor component) or `klay` (an animation name) —
 * Klay is reserved for the rare, meaningful empty states that carry the
 * product's story (chat / builder / workspace), not every list.
 *
 * <EmptyState
 *   klay="converse"
 *   title="Looking to start a chat?"
 *   body="Ask questions about your boards…"
 *   action={<Button onClick={...}>New chat</Button>}
 * />
 */
export default function EmptyState({ icon: Icon, klay, klayLabel, title, body, action, className = '' }) {
  return (
    <div
      className={mergeClassNames(
        'flex flex-col items-center justify-center text-center gap-1 py-16',
        className,
      )}
    >
      {klay ? (
        <div className="mb-3">
          <PixelKlay animation={klay} scale={9} label={klayLabel || 'Klay'} />
        </div>
      ) : (
        Icon && <Icon size={56} weight="light" className="text-[var(--text-faint)]" />
      )}
      {/* claude.ai empty state (measured 2026-12-07): 22px display title,
          14px muted body up to 448px wide, the action 20px below. */}
      {title && <h3 className="font-heading font-[425] text-[22px] leading-7 text-[var(--text-primary)]">{title}</h3>}
      {body && <p className="mt-1 text-sm text-[var(--text-muted)] max-w-md">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
