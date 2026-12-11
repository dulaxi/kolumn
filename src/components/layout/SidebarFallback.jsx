import { ArrowsClockwise } from '@phosphor-icons/react'
import Button from '../ui/Button'
import Tooltip from '../ui/Tooltip'
import KolumnLogo from './KolumnLogo'
import KolumnLockup from './KolumnLockup'

// Sidebar failure states (owner's pick 2026-12-09, B2): the sidebar keeps its
// shape and whatever still works keeps working. The message is a muted 14px
// line — the sidebar rows' own size — and a 28px secondary "Try again",
// text only like every dialog's Cancel. No coloured notice box.

function Message({ text, onRetry }) {
  return (
    <div role="alert" className="px-2">
      <p className="text-body text-[var(--text-muted)]">{text}</p>
      <Button variant="secondary" size="sm" onClick={onRetry} className="mt-2">
        Try again
      </Button>
    </div>
  )
}

// Inside the sidebar, in place of the board lists: logo, Search, Chats,
// Builder and the workspace switcher above it are untouched.
export function SidebarListError({ onRetry }) {
  return (
    <div className="mt-4 pt-4 border-t border-[var(--border-subtle)]">
      <Message text="Your boards didn’t load." onRetry={onRetry} />
    </div>
  )
}

// Last resort, when the whole sidebar crashed: an empty sidebar of the
// right size (so the page doesn't jump) holding the logo and the message.
// Desktop only — on a phone the sidebar is an off-screen drawer.
export function SidebarShellError({ onRetry, collapsed }) {
  return (
    <aside className={`fixed top-0 left-0 h-dvh z-40 flex flex-col bg-[var(--surface-sidebar)] border-r border-[var(--border-default)] ${collapsed ? 'w-12' : 'w-(--sidebar-w)'}`}>
      <div className={`flex items-center shrink-0 ${collapsed ? 'justify-center h-12' : 'px-4 h-[45px]'}`}>
        {collapsed ? <KolumnLogo size={16} /> : <KolumnLockup text={20} />}
      </div>
      <div className={collapsed ? 'flex justify-center pt-2' : 'px-2 pt-4'}>
        {collapsed ? (
          <Tooltip content="Sidebar didn’t load. Try again" placement="right">
            <Button variant="secondary" size="icon-sm" onClick={onRetry} aria-label="Sidebar didn’t load. Try again">
              <ArrowsClockwise size={16} />
            </Button>
          </Tooltip>
        ) : (
          <Message text="The sidebar didn’t load." onRetry={onRetry} />
        )}
      </div>
    </aside>
  )
}
