import { Link, NavLink } from 'react-router-dom'
import { Blueprint, ChatsCircle, FolderSimple, MagnifyingGlass, UsersThree } from '@phosphor-icons/react'
import { useAuthStore } from '../../store/authStore'
import WorkspaceDropdown from './WorkspaceDropdown'
import InlineErrorBoundary from '../InlineErrorBoundary'
import Tooltip from '../ui/Tooltip'
import Badge from '../ui/Badge'

// `touch-row` grows to 44px / 15px on a phone with a finger (index.css).
const ROW_BASE = 'touch-row flex w-full items-center h-8 rounded-lg text-body font-[450] transition-colors duration-[var(--dur-hover)] ease-hover overflow-hidden'

function activeClasses(isActive) {
  return isActive
    ? 'bg-[var(--color-mauve-cream)] text-[var(--text-primary)]'
    : 'text-[var(--text-primary)] hover:bg-[var(--surface-raised)] active:bg-[var(--surface-raised)]'
}

function layoutClasses(collapsed) {
  // claude.ai's row padding, 0 4 0 8 (pick 29, 2026-12-10; was 6 / 8): the
  // 32px height holds, only the right edge moves 4px out.
  return collapsed ? 'justify-center px-2' : 'gap-2 pl-2 pr-1'
}

function IconSlot({ children, badge }) {
  return (
    <span className="relative flex items-center justify-center" style={{ width: 20, height: 20 }}>
      {children}
      {badge}
    </span>
  )
}

function NavLinkRow({ to, end, icon: Icon, label, collapsed, onNavigate, badge, badgeCollapsed, dimmed, tooltip, active }) {
  const body = (isActive) => (
    <>
      <IconSlot badge={collapsed ? badgeCollapsed : null}>
        <Icon className={`w-5 h-5 shrink-0 ${dimmed ? 'opacity-40' : ''}`} weight={isActive ? 'fill' : 'regular'} />
      </IconSlot>
      {!collapsed && (
        <>
          <span className={`truncate flex-1 ${dimmed ? 'opacity-40' : ''}`}>{label}</span>
          {badge}
        </>
      )}
    </>
  )
  return (
    <Tooltip content={collapsed ? (tooltip || label) : undefined} placement="right">
      {active === undefined ? (
        <NavLink
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) => `${ROW_BASE} ${activeClasses(isActive)} ${layoutClasses(collapsed)}`}
        >
          {({ isActive }) => body(isActive)}
        </NavLink>
      ) : (
        // `active` replaces the route match (the Projects row goes plain while a
        // pinned project is the one selection). NavLink always sets
        // aria-current when its own match holds, so an overridden row is a Link.
        <Link
          to={to}
          onClick={onNavigate}
          aria-current={active ? 'page' : undefined}
          className={`${ROW_BASE} ${activeClasses(active)} ${layoutClasses(collapsed)}`}
        >
          {body(active)}
        </Link>
      )}
    </Tooltip>
  )
}

export default function SidebarNav({
  collapsed,
  isDesktop,
  workspaceSidebarOpen,
  toggleWorkspaceSidebar,
  navigate,
  closeMobileMenu,
  invitationCount = 0,
  projectsActive,
}) {
  const invBadge = invitationCount > 0 ? (
    <Badge>{invitationCount}</Badge>
  ) : null

  // Builder is a paid surface — free tier sees a dimmed row that routes to
  // the plan picker with an Upgrade pill (claude.ai-style locked nav item).
  const tier = useAuthStore((s) => s.profile?.tier)
  const builderLocked = tier === 'free'
  const upgradeBadge = (
    <span className="shrink-0 px-1.5 py-px rounded-full border border-[var(--border-default)] font-mono text-micro text-[var(--text-accent)]">
      Upgrade
    </span>
  )

  return (
    <div className="flex flex-col gap-px">
      {/* Search — fires global event, no route */}
      <Tooltip content={collapsed ? 'Search' : undefined} placement="right">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('kolumn:focus-search'))}
          className={`${ROW_BASE} touch-search ${activeClasses(false)} ${layoutClasses(collapsed)}`}
        >
          <IconSlot>
            <MagnifyingGlass className="shrink-0" />
          </IconSlot>
          {!collapsed && <span className="truncate flex-1 text-left">Search</span>}
        </button>
      </Tooltip>

      <NavLinkRow to="/chat" end icon={ChatsCircle} label="Chats" collapsed={collapsed} onNavigate={closeMobileMenu} />
      <NavLinkRow to="/projects" icon={FolderSimple} label="Projects" collapsed={collapsed} onNavigate={closeMobileMenu} active={projectsActive} />
      <NavLinkRow
        to={builderLocked ? '/plans' : '/build'}
        icon={Blueprint}
        label="Builder"
        collapsed={collapsed}
        onNavigate={closeMobileMenu}
        dimmed={builderLocked}
        badge={builderLocked ? upgradeBadge : null}
        tooltip={builderLocked ? 'Builder — upgrade to unlock' : undefined}
      />
      {/* Calendar + Notes removed — see App.jsx note. */}

      {/* Workspace — desktop becomes a dropdown filter; mobile keeps a plain NavLink */}
      {isDesktop ? (
        // Its own boundary: if the switcher fails it steps aside quietly and
        // Search / Chats / Builder above keep working (B2, 2026-12-09).
        <InlineErrorBoundary name="workspace switcher" fallback={() => null}>
          <WorkspaceDropdown
            collapsed={collapsed}
            invitationCount={invitationCount}
            onManageClick={() => {
              if (!workspaceSidebarOpen) {
                toggleWorkspaceSidebar()
                navigate('/workspace')
              }
            }}
          />
        </InlineErrorBoundary>
      ) : (
        <NavLinkRow
          to="/workspace"
          icon={UsersThree}
          label="Workspace"
          collapsed={false}
          onNavigate={closeMobileMenu}
          badge={invBadge}
        />
      )}
    </div>
  )
}
