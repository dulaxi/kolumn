import { useState, useEffect } from 'react'
import {
  IdentificationCard,
  MagnifyingGlass,
  ShieldCheck,
  CreditCard,
  Sliders,
  X,
} from '@phosphor-icons/react'
import Modal from '../ui/Modal'
import Input from '../ui/Input'
import { ICON_BTN } from '../../constants/buttonStyles'
import GeneralSection from './GeneralSection'
import ProfileSection from './ProfileSection'
import AccountSection from './AccountSection'
import PrivacySection from './PrivacySection'
import BillingSection from './BillingSection'
import Tooltip from '../ui/Tooltip'

// Nav registry. `keywords` powers the v1 search: substring match dims
// non-matching nav items and auto-selects the first match.
const SECTIONS = [
  {
    id: 'general',
    label: 'General',
    icon: Sliders,
    keywords: [
      'general', 'appearance', 'theme', 'system', 'light', 'dark', 'font', 'inter', 'jetbrains mono', 'mono',
      'profile', 'picture', 'shuffle', 'avatar', 'display name', 'full name',
    ],
  },
  {
    id: 'account',
    label: 'Account',
    icon: IdentificationCard,
    keywords: [
      'account', 'email', 'password', 'sign out', 'log out', 'sessions', 'devices',
      'delete account', 'danger',
    ],
  },
  {
    id: 'privacy',
    label: 'Privacy',
    icon: ShieldCheck,
    keywords: ['privacy', 'data protection', 'policy', 'export', 'backup', 'json', 'data'],
  },
  {
    id: 'billing',
    label: 'Billing',
    icon: CreditCard,
    keywords: ['billing', 'plan', 'upgrade', 'downgrade', 'tier', 'pro', 'free', 'limits', 'payment', 'invoices', 'cancel'],
  },
]

function sectionMatches(section, query) {
  const q = query.trim().toLowerCase()
  if (!q) return true
  return section.keywords.some((k) => k.includes(q))
}

export default function SettingsModal({ open, onClose, initialSection = 'general' }) {
  const [activeId, setActiveId] = useState('general')
  const [query, setQuery] = useState('')

  // When the modal opens, jump to the requested pane (e.g. reopened on
  // Billing after returning from the /plans page). Only fires on the
  // open transition, so clicking between panes while open is unaffected.
  useEffect(() => {
    if (open) setActiveId(initialSection)
  }, [open, initialSection])

  const handleQueryChange = (e) => {
    const next = e.target.value
    setQuery(next)
    const matches = SECTIONS.filter((s) => sectionMatches(s, next))
    if (matches.length > 0 && !matches.some((s) => s.id === activeId)) {
      setActiveId(matches[0].id)
    }
  }

  const handleClose = () => {
    setQuery('')
    setActiveId('general')
    onClose()
  }

  // Nothing matches: say so instead of fading every section out.
  const noMatches = query.trim() !== '' && !SECTIONS.some((section) => sectionMatches(section, query))

  return (
    <Modal open={open} onClose={handleClose} ariaLabel="Settings">
      {/* claude.ai settings (measured 2026-12-07): 1024×800, r16. A 44px
          header bar (15px title + ✕) over a divider; a 212px nav on the
          sidebar surface with a hairline on its right; the pane on the
          card surface, 16px in. Under 640px the nav becomes a sideways
          row of section pills above the pane. */}
      <div className="relative flex flex-col h-[calc(100dvh-2rem)] max-h-[800px] w-[calc(100vw-2rem)] max-w-[1024px] overflow-hidden rounded-2xl bg-[var(--surface-card)] shadow-[var(--overlay-ring),var(--shadow-settings)]">
        <div className="flex h-11 shrink-0 items-center justify-between border-b border-[var(--border-default)] pl-4 pr-2">
          <h2 className="text-prose leading-5 font-semibold text-[var(--text-primary)]">Settings</h2>
          <Tooltip content="Close" placement="bottom">
            <button type="button" onClick={handleClose} aria-label="Close settings" className={ICON_BTN}>
              <X />
            </button>
          </Tooltip>
        </div>

        <div className="flex min-h-0 flex-1 max-sm:flex-col">
          {/* Left nav */}
          <nav
            aria-label="Settings sections"
            className="flex w-[212px] max-sm:w-full shrink-0 flex-col bg-[var(--surface-sidebar)] border-r border-[var(--border-default)] max-sm:border-r-0 max-sm:bg-transparent"
          >
            <div className="shrink-0 px-2 pt-3 pb-1 max-sm:px-4 max-sm:pb-3">
              <Input
                aria-label="Search settings"
                placeholder="Search"
                value={query}
                onChange={handleQueryChange}
                variant="filled"
                leadingIcon={<MagnifyingGlass size={16} />}
              />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-2 pt-1 max-sm:flex-none max-sm:overflow-x-auto max-sm:px-4 max-sm:py-0">
              {noMatches && (
                <p role="status" className="px-2.5 py-1.5 text-body text-[var(--text-muted)] break-words">
                  No settings match “{query.trim()}”
                </p>
              )}
              <ul hidden={noMatches} className="flex flex-col gap-px max-sm:flex-row max-sm:gap-1">
                {SECTIONS.map((section) => {
                  const ActiveIcon = section.icon
                  const active = section.id === activeId
                  // A search hides the sections it doesn't match (audit DS38).
                  if (!sectionMatches(section, query)) return null
                  return (
                    <li key={section.id} className="max-sm:shrink-0">
                      <button
                        type="button"
                        onClick={() => setActiveId(section.id)}
                        aria-current={active ? 'page' : undefined}
                        className={`flex w-full cursor-pointer items-center gap-3 rounded-lg py-1 pl-2 pr-1.5 max-sm:h-control max-sm:py-0 max-sm:w-auto max-sm:px-3 text-left text-body font-[450] transition-colors duration-[var(--dur-hover)] ease-hover ${
                          active
                            ? 'bg-[var(--color-mauve-cream)] text-[var(--text-primary)]'
                            : 'text-[var(--text-primary)] hover:bg-[var(--fill-ghost-hover)]'
                        }`}
                      >
                        <ActiveIcon weight={active ? 'fill' : 'regular'} className="shrink-0 max-sm:hidden" />
                        <span className="min-w-0 flex-1 truncate">{section.label}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          </nav>

          {/* Content pane */}
          <div className="min-h-0 min-w-0 flex-1 overflow-y-auto px-4 pt-4 pb-6 max-sm:pt-5">
            {activeId === 'general' && (
              <>
                <ProfileSection />
                <GeneralSection />
              </>
            )}
            {activeId === 'account' && <AccountSection onClose={handleClose} />}
            {activeId === 'privacy' && <PrivacySection />}
            {activeId === 'billing' && <BillingSection onClose={handleClose} />}
          </div>
        </div>
      </div>
    </Modal>
  )
}
