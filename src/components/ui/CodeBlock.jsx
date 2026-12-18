import { useEffect, useRef, useState } from 'react'
import { Check, Copy } from '@phosphor-icons/react'
import Button from './Button'
import { showToast } from '../../utils/toast'
import { COPY_FEEDBACK_MS } from '../../constants/motion'
import { cn } from '../../utils/cn'

// claude.ai's inline code (measured 2026-12-10: mono 13.5, r4, p 1/4, 5%
// fill) on Kolumn's scales: 13px mono, 6px radius (the smallest step),
// --fill-field. Spread onto a <code>.
export const INLINE_CODE =
  'font-mono text-footnote leading-[inherit] px-1 py-px rounded-md bg-[var(--fill-field)] text-[var(--text-primary)]'

/**
 * CodeBlock — claude.ai's code card: 12px radius, hairline edge, a header
 * with the language (12px secondary) and a ghost copy button whose icon
 * swaps Copy → Check for COPY_FEEDBACK_MS; a failed copy raises an error
 * toast. Body: 13px JetBrains Mono, long lines wrap (never a sideways
 * scroll — owner 2026-12-17), no syntax colour.
 */
export default function CodeBlock({ code = '', language, className = '', ...rest }) {
  const [copied, setCopied] = useState(false)
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])

  const copy = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(code)
      setCopied(true)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), COPY_FEEDBACK_MS)
    } catch {
      showToast.error("Couldn't copy the code")
    }
  }

  return (
    <div
      className={cn(
        'rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-primary)]',
        className,
      )}
      {...rest}
    >
      <div className="flex items-center justify-between gap-2 pl-[var(--pad-md)] pr-[var(--pad-xs)] pt-[var(--pad-xs)]">
        <span className="truncate text-caption text-[var(--text-secondary)]">{language}</span>
        <Button variant="ghost" size="icon-sm" onClick={copy} aria-label={copied ? 'Copied' : 'Copy code'}>
          {copied ? (
            <Check size={16} aria-hidden="true" className="text-[var(--color-lime-dark)]" />
          ) : (
            <Copy size={16} aria-hidden="true" />
          )}
        </Button>
      </div>
      <pre className="whitespace-pre-wrap break-words px-[var(--pad-md)] pb-[var(--pad-md)] pt-1 font-mono text-footnote leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  )
}
