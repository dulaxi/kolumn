import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { X } from '@phosphor-icons/react'

import { useAuthStore } from '../../store/authStore'
import { useIsDesktop } from '../../hooks/useMediaQuery'
import { useHeaderSlot } from './headerSlot'
import { SIDEBAR_ICON_BTN } from '../../constants/buttonStyles'

// "Free plan · Upgrade" pill, centered in the 64px header bar (claude.ai
// style). Renders only for free-tier users on desktop; portals into the
// header slot so it stays pinned above the scrolling page body. Dismissal
// is in-memory only — the pill returns on every reload.
export default function FreePlanPill() {
  const tier = useAuthStore((s) => s.profile?.tier)
  const slot = useHeaderSlot()
  const isDesktop = useIsDesktop()
  const [dismissed, setDismissed] = useState(false)

  if (tier !== 'free' || !isDesktop || !slot?.node || dismissed) return null

  return createPortal(
    <div className="absolute inset-x-0 top-0 h-bar flex items-center justify-center pointer-events-none">
      <div className="pointer-events-auto inline-flex items-center gap-1.5 h-control pl-2 pr-1.5 rounded-lg bg-[var(--surface-raised)] font-mono text-caption text-[var(--text-secondary)] select-none">
        Free plan
        <span aria-hidden="true" className="w-[3px] h-[3px] rounded-full bg-[var(--ink-soft)] opacity-40 mt-0.5" />
        <Link
          to="/plans"
          className="underline underline-offset-[3px] decoration-[var(--text-faint)] hover:decoration-current hover:text-[var(--text-primary)] transition-colors duration-[var(--dur-hover)] ease-hover"
        >
          Upgrade
        </Link>
        <button
          type="button"
          onClick={() => {
            setDismissed(true)
            // The button unmounts with the pill; send focus to the page
            // instead of letting it drop to <body> (audit A21).
            document.getElementById('main')?.focus()
          }}
          aria-label="Dismiss"
          className={`${SIDEBAR_ICON_BTN} -my-1`}
        >
          <X size={16} />
        </button>
      </div>
    </div>,
    slot.node,
  )
}
