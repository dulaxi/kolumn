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
import Button from '../ui/Button'
import GeneralSection from './GeneralSection'
import ProfileSection from './ProfileSection'
import AccountSection from './AccountSection'
import PrivacySection from './PrivacySection'
import BillingSection from './BillingSection'

// Nav registry. `keywords` powers the v1 search: substring match dims
// non-matching nav items and auto-selects the first match.
const SECTIONS = [
  {
    id: 'general',
    label: 'General',
    icon: Sliders,
    keywords: [
      'general', 'appearance', 'theme', 'system', 'light', 'dark', 'font', 'mona sans', 'sf mono',
      'profile', 'avatar', 'icon', 'display name', 'full name', 'color',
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

  return (
    <Modal open={open} onClose={handleClose} ariaLabel="Settings">
      {/* claude.ai settings structure (2026-12-07): 1024×800, r16, one
          surface (nav and pane share it, no divider), ring + raised shadow.
          Under 640px it stacks like claude.ai's phone settings: title + ✕,
          full-width search, a sideways-scrolling row of section pills,
          then the pane. */}
      <div className="relative flex max-sm:flex-col h-[calc(100dvh-2rem)] max-h-[800px] w-[calc(100vw-2rem)] max-w-[1024px] overflow-hidden rounded-2xl bg-[var(--surface-sidebar)] shadow-[var(--overlay-ring),var(--shadow-raised)]">
        {/* Left nav */}
        <nav
          aria-label="Settings sections"
          className="flex w-[13.5rem] max-sm:w-full shrink-0 flex-col"
        >
          <h2 className="shrink-0 px-5 pt-5 pb-3 max-sm:pr-14 font-heading font-[425] text-[22px] leading-7 text-[var(--text-primary)]">Settings</h2>
          <div className="shrink-0 px-3 pb-1 max-sm:px-5 max-sm:pb-3">
            <Input
              aria-label="Search settings"
              placeholder="Search"
              value={query}
              onChange={handleQueryChange}
              variant="filled"
              leadingIcon={<MagnifyingGlass size={14} />}
            />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-3 pt-1 max-sm:flex-none max-sm:overflow-x-auto max-sm:px-5 max-sm:py-0">
            <ul className="flex flex-col gap-px max-sm:flex-row max-sm:gap-1">
              {SECTIONS.map((section) => {
                const ActiveIcon = section.icon
                const active = section.id === activeId
                const dimmed = !sectionMatches(section, query)
                return (
                  <li key={section.id} className="max-sm:shrink-0">
                    <button
                      type="button"
                      onClick={() => setActiveId(section.id)}
                      aria-current={active ? 'page' : undefined}
                      className={`flex h-8 w-full cursor-pointer items-center gap-3 rounded-lg pl-2 pr-1.5 max-sm:w-auto max-sm:px-3 text-left text-sm font-[450] transition-colors ${
                        active
                          ? 'bg-[var(--surface-hover)] text-[var(--text-primary)]'
                          : 'text-[var(--text-primary)] hover:bg-[var(--surface-hover)]'
                      } ${dimmed ? 'opacity-40' : ''}`}
                    >
                      <ActiveIcon size={16} weight={active ? 'fill' : 'regular'} className="shrink-0 max-sm:hidden" />
                      <span className="min-w-0 flex-1 truncate">{section.label}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        </nav>

        {/* Content pane */}
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto px-8 pb-6 pt-12 max-sm:px-5 max-sm:pt-5">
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

        {/* One ✕ for both layouts — top-right of the whole modal. */}
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={handleClose}
          aria-label="Close settings"
          className="absolute right-3 top-3 max-sm:top-4"
        >
          {/* 20px X — claude.ai dialog close (button audit). */}
          <X size={20} />
        </Button>
      </div>
    </Modal>
  )
}
