import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation } from 'react-router-dom'
import { CaretDown, List, Minus, Plus, X } from '@phosphor-icons/react'
import KolumnLockup from '../layout/KolumnLockup'
import Popover from '../ui/Popover'
import Button from '../ui/Button'
import { lockBodyScroll, unlockBodyScroll } from '../ui/Modal'
import { NAV_LINKS, NAV_MENUS, PRIMARY_CTA, SIGN_IN } from '../../content/marketing-nav'
import useMarketingUser from './useMarketingUser'
import { NAV_DESKTOP_QUERY } from '../../constants/breakpoints'

// Chrome spec §3.1: sticky bar 68 / 84 (from 640) / 88px (from 1104) = --mk-nav-h, 1312px container at
// 1440, flat links + hover menus, Sign in (secondary) + Get started (ink).
//
// Breakpoints follow claude.com (DESIGN.md §9, 2026-12-07); they are the
// nav-tablet: (834) / nav-desktop: (1104) variants, mirrored for JS in
// src/constants/breakpoints.js:
//   ≥1104  full desktop bar.
//   834–1104  links hide, the auth buttons stay, and the menu opens as a
//             480px sheet from the right.
//   <834  logo + toggle; the menu is a full-width sheet with the buttons
//         pinned at the bottom.
// The bar and the sheet both use --page-margin, so the logo lines up with
// the page content at every width.

const CONTAINER = 'max-w-[90rem] mx-auto'
const CONTAINER_STYLE = { width: 'calc(100% - 2 * var(--page-margin))' }
const LINK = 'inline-flex items-center h-10 pl-3 pr-2 rounded-lg text-prose leading-6 font-normal text-[var(--text-primary)] hover:opacity-70 transition-opacity duration-(--dur-hover-long)'

// Sign in (secondary) / Get started (primary) are `Button size="nav"` (owner
// pick 2026-12-12, marketing pass): the primitive's fills, pressed step,
// focus ring and 60ms hover. Links stay links (asChild).
function NavButton({ variant, to, href, className, children }) {
  return (
    <Button asChild variant={variant} size="nav" className={className ? `whitespace-nowrap ${className}` : 'whitespace-nowrap'}>
      {href ? <a href={href}>{children}</a> : <Link to={to}>{children}</Link>}
    </Button>
  )
}

function NavMenu({ menu }) {
  const [open, setOpen] = useState(false)
  const width = menu.columns.length > 1 ? 'w-[26rem]' : 'w-[14rem]'
  return (
    // pb-2/-mb-2 extends the hover region down over the 6px gap between the
    // trigger and the Popover panel without shifting the nav's layout. Without
    // it, moving the cursor from the button toward the menu crosses dead space
    // that belongs to neither, firing onMouseLeave and closing the menu before
    // it can be reached.
    <div
      className="relative pb-2 -mb-2"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <Popover
        open={open}
        onOpenChange={setOpen}
        placement="bottom-start"
        motion="dropdown"
        /* Popover's own surface: --overlay-ring + --shadow-overlay, no
           outline (DESIGN.md §4); 12px corners and 8px padding here. */
        panelClassName={`nav-menu-panel nav-menu-dim ${width} p-2 rounded-xl`}
        panel={
          <>
          <p className="px-3 pt-2.5 pb-2 text-caption text-[var(--text-muted)]">{menu.label}</p>
          <div className={`grid gap-2 ${menu.columns.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {menu.columns.map((column, i) => (
              <ul key={i} className="flex flex-col">
                {column.map((link) => (
                  <li key={link.to}>
                    <Link
                      to={link.to}
                      onClick={() => setOpen(false)}
                      className="flex items-center h-9 px-3 rounded-lg text-prose text-[var(--text-primary)] hover:bg-[var(--fill-ghost-hover)] transition-colors duration-(--dur-hover) ease-hover"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            ))}
          </div>
          </>
        }
      >
        <button
          type="button"
          aria-expanded={open}
          aria-haspopup="menu"
          onClick={() => setOpen((v) => !v)}
          /* Keyboard opens it with Enter / Space (the click) or ↓ — not on
             focus, which dropped the panel over the next tab stop. */
          onKeyDown={(e) => { if (e.key === 'ArrowDown' && !open) { e.preventDefault(); setOpen(true) } }}
          className={`${LINK} gap-1 cursor-pointer`}
        >
          {menu.label}
          <CaretDown size={16} className={`transition-transform duration-(--dur-toggle) ${open ? 'rotate-180' : ''}`} />
        </button>
      </Popover>
    </div>
  )
}

function MobileAccordion({ menu, index }) {
  const [open, setOpen] = useState(false)
  return (
    <li className="border-b border-[var(--border-subtle)] animate-nav-row" style={{ '--i': index }}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between h-14 text-reading text-[var(--text-primary)] cursor-pointer"
      >
        {menu.label}
        {open ? <Minus size={20} /> : <Plus size={20} />}
      </button>
      {open && (
        <ul className="pb-2">
          {menu.columns.flat().map((link) => (
            <li key={link.to}>
              <Link to={link.to} className="flex items-center h-11 text-prose text-[var(--text-secondary)]">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}

export default function MarketingNav() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { pathname } = useLocation()
  const user = useMarketingUser()

  // Close the overlay on navigation and release the scroll lock on unmount.
  useEffect(() => setMenuOpen(false), [pathname])
  useEffect(() => {
    if (!menuOpen) return undefined
    lockBodyScroll()
    return () => unlockBodyScroll()
  }, [menuOpen])
  // Widening past the desktop breakpoint hides the sheet with CSS; close it
  // too, or the scroll lock would outlive the menu it belongs to.
  useEffect(() => {
    if (!menuOpen) return undefined
    const mq = window.matchMedia(NAV_DESKTOP_QUERY)
    const onChange = (e) => { if (e.matches) setMenuOpen(false) }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [menuOpen])

  // The single Open/Close toggle. While the menu is open it is rendered via
  // the portal below (fixed at the same on-screen spot) instead of inline
  // in the mobile bar — see the note on the portal for why: lockBodyScroll
  // makes #root (and everything left inside it, this button included)
  // inert, so a click-to-close control has to live outside #root too.
  // Its fixed top is the bar's own padding (py-4 sm:py-6), so it doesn't
  // move when the menu opens.
  const toggleButton = (
    <button
      type="button"
      onClick={() => setMenuOpen((v) => !v)}
      aria-expanded={menuOpen}
      aria-controls="marketing-mobile-menu"
      aria-label={menuOpen ? 'Close menu' : 'Open menu'}
      className={`w-9 h-9 -mr-2 flex items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors duration-(--dur-hover) ease-hover cursor-pointer${menuOpen ? ' fixed top-4 sm:top-6 z-[70] bg-[var(--surface-page)] hover:bg-[var(--surface-raised)]' : ' hover:bg-[var(--fill-ghost-hover)]'}`}
      style={menuOpen ? { right: 'var(--page-margin)' } : undefined}
    >
      {menuOpen ? <X size={20} /> : <List size={20} />}
    </button>
  )

  const authControls = user ? (
    <NavButton variant="primary" to="/dashboard">Open Kolumn</NavButton>
  ) : (
    <>
      <NavButton variant="secondary" href={SIGN_IN.to}>{SIGN_IN.label}</NavButton>
      <NavButton variant="primary" to={PRIMARY_CTA.to}>{PRIMARY_CTA.label}</NavButton>
    </>
  )

  return (
    <nav aria-label="Main" className="sticky top-0 z-50 bg-[var(--surface-page)]">
      {/* One bar at every width — 68px under 640, 84px above (py + h-9
          controls), 88px from 1104 (h-10 links) = --mk-nav-h; keep the
          two in step. What sits on the right depends on the breakpoint. */}
      <div className={`flex items-center justify-between py-4 sm:py-6 ${CONTAINER}`} style={CONTAINER_STYLE}>
        <Link to="/" aria-label="Kolumn — home" className="flex items-center hover:opacity-90 transition-opacity duration-(--dur-hover-long)">
          <KolumnLockup text={28} />
        </Link>
        {/* One right-hand group; each piece shows or hides by width, so the
            auth links exist once in the DOM. */}
        <div className="flex items-center gap-4">
          <div className="hidden nav-desktop:flex items-center">
            {NAV_LINKS.map((link) => (
              <Link key={link.to} to={link.to} className={LINK}>{link.label}</Link>
            ))}
            {NAV_MENUS.map((menu) => (
              <NavMenu key={menu.label} menu={menu} />
            ))}
          </div>
          <div className="hidden nav-tablet:flex items-center gap-3">{authControls}</div>
          {/* Keeps the toggle's slot while it is portaled out (see below), so
              the auth buttons don't shift when the menu opens. */}
          <div className="flex nav-desktop:hidden nav-tablet:-ml-3">
            {menuOpen ? <span aria-hidden="true" className="w-9 h-9 -mr-2" /> : toggleButton}
          </div>
        </div>
      </div>

      {/* Portaled to document.body — lockBodyScroll() (below) sets `inert`
          + aria-hidden on #root while this is open (same mechanism Modal
          uses to hide the background), and this overlay (plus the toggle
          button, fixed in the same on-screen spot it occupies when inline)
          lives inside #root in the component tree. Without the portal,
          both would inert themselves: the overlay's own links and the
          close button would be unclickable and invisible to assistive
          tech. Never reached during a Node/server render — it's inside the
          `menuOpen &&` guard and menuOpen starts false, so keep the portal
          call under that guard and never reference document at module
          scope. */}
      {menuOpen &&
        createPortal(
          <>
            {toggleButton}
            {/* 834–1104: the page stays visible beside the sheet; clicking it closes the menu. */}
            <div
              aria-hidden="true"
              onClick={() => setMenuOpen(false)}
              className="hidden nav-tablet:block nav-desktop:hidden fixed inset-x-0 top-(--mk-nav-h) bottom-0 z-40 bg-[var(--color-ink)]/10"
            />
            <div
              id="marketing-mobile-menu"
              role="dialog"
              aria-label="Menu"
              className="nav-desktop:hidden fixed inset-x-0 nav-tablet:left-auto nav-tablet:w-[480px] nav-tablet:border-l nav-tablet:border-[var(--border-subtle)] top-(--mk-nav-h) bottom-0 z-50 bg-[var(--surface-page)] px-(--page-margin) flex flex-col animate-nav-sheet"
            >
              <ul className="flex-1 overflow-y-auto">
                {NAV_LINKS.map((link, i) => (
                  <li key={link.to} className="border-b border-[var(--border-subtle)] animate-nav-row" style={{ '--i': i }}>
                    <Link to={link.to} className="flex items-center h-14 text-reading text-[var(--text-primary)]">
                      {link.label}
                    </Link>
                  </li>
                ))}
                {NAV_MENUS.map((menu, i) => (
                  <MobileAccordion key={menu.label} menu={menu} index={NAV_LINKS.length + i} />
                ))}
                {!user && (
                  <li className="border-b border-[var(--border-subtle)] animate-nav-row nav-tablet:hidden" style={{ '--i': NAV_LINKS.length + NAV_MENUS.length }}>
                    <a href={SIGN_IN.to} className="flex items-center h-14 text-reading text-[var(--text-primary)]">
                      {SIGN_IN.label}
                    </a>
                  </li>
                )}
              </ul>
              <div className="flex gap-3 py-4 nav-tablet:hidden">
                {/* 44px in the phone sheet: finger-sized (§9 Nav). */}
                {user ? (
                  <NavButton variant="primary" to="/dashboard" className="flex-1 h-11">Open Kolumn</NavButton>
                ) : (
                  <>
                    <NavButton variant="secondary" href={SIGN_IN.to} className="flex-1 h-11">{SIGN_IN.label}</NavButton>
                    <NavButton variant="primary" to={PRIMARY_CTA.to} className="flex-1 h-11">{PRIMARY_CTA.label}</NavButton>
                  </>
                )}
              </div>
            </div>
          </>,
          document.body,
        )}
    </nav>
  )
}
