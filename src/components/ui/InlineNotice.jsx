import { X, WarningCircle, Warning, Info, CheckCircle } from '@phosphor-icons/react'
import { cn } from '../../utils/cn'

// claude.ai's notice (usage banner, measured 2026-12-09, DESIGN.md §6): no
// wash and no coloured border — a hairline box with secondary body text.
// The variant shows only in the icon's colour.
const ICON_TONE = {
  info: 'text-[var(--text-primary)]',
  error: 'text-[var(--text-danger)]',
  warn: 'text-[var(--text-warning)]',
  danger: 'text-[var(--text-danger)]',
  success: 'text-[var(--text-primary)]',
}

const DEFAULT_ICONS = {
  info: Info,
  error: WarningCircle,
  warn: Warning,
  danger: Warning,
  success: CheckCircle,
}

/**
 * InlineNotice — the persistent tier of the feedback grammar: an error or
 * warning that stays on screen until resolved. Follows claude.ai's banner:
 * 1px --border-default, 12px radius, 14px body sans in --text-secondary,
 * no fill. Meaning is carried by the 16px icon's colour (danger / warning).
 *
 * <InlineNotice variant="error" onDismiss={() => setError(null)}>
 *   Something went wrong.
 * </InlineNotice>
 *
 * align="center" keeps the box full width but groups icon, message and
 * action in its middle (a part of the page that failed to load, audit DS32).
 */
export default function InlineNotice({
  variant = 'info',
  icon,
  action,
  onDismiss,
  children,
  align = 'start',
  className = '',
}) {
  const centred = align === 'center'
  const DefaultIcon = DEFAULT_ICONS[variant] || Info
  const iconNode = icon === false ? null : icon ?? <DefaultIcon size={16} />
  const isAlert = variant === 'error' || variant === 'danger'

  return (
    <div
      role={isAlert ? 'alert' : 'status'}
      data-variant={variant}
      className={cn(
        'rounded-xl border border-[var(--border-default)] px-3 py-2.5 text-body text-[var(--text-secondary)] flex items-start gap-2.5',
        centred && 'justify-center items-center',
        className,
      )}
    >
      {iconNode && (
        // h-5 = the 20px line, so the 16px icon centres on the first line.
        <span className={`shrink-0 h-5 flex items-center ${ICON_TONE[variant] || ICON_TONE.info}`}>
          {iconNode}
        </span>
      )}
      <span className={cn('whitespace-pre-wrap break-words', centred ? 'min-w-0' : 'flex-1')}>{children}</span>
      {action}
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className="shrink-0 -mr-1 h-5 flex items-center p-0.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <X size={16} />
        </button>
      )}
    </div>
  )
}
