import { Link, NavLink } from 'react-router-dom'
import { FolderSimple, MagnifyingGlass, Robot, Scroll, UsersThree } from '@phosphor-icons/react'
import { useAgentStore } from '../../store/agentStore'
import { useBoardStore } from '../../store/boardStore'
import { needsYouTotal, visibleSessions } from '../../store/agentSessions'
import WorkspaceDropdown from './WorkspaceDropdown'
import InlineErrorBoundary from '../InlineErrorBoundary'
import Tooltip from '../ui/Tooltip'
import Badge from '../ui/Badge'
import { SIDEBAR_ROW as ROW_BASE, SIDEBAR_ROW_ACTIVE, SIDEBAR_ROW_REST } from '../../constants/buttonStyles'

function activeClasses(isActive) {
  return isActive ? SIDEBAR_ROW_ACTIVE : SIDEBAR_ROW_REST
}

function layoutClasses(collapsed) {
  // claude.ai's row padding, 0 4 0 8 (pick 29, 2026-12-10; was 6 / 8): the
  // 32px height holds, only the right edge moves 4px out.
  return collapsed ? 'justify-center px-2' : 'gap-2 pl-2 pr-1'
}

function IconSlot({ children, badge }) {
  return (
    <span className="relative flex items-center justify-center size-5">
      {children}
      {badge}
    </span>
  )
}

// The collapsed rail's mark on an icon: a dot, never a count (DESIGN §2,
// owner's pick B 2026-12-09; Agents, owner 2026-12-17). Honey = needs you.
// Its 2px ring is the row's own fill, so it cuts cleanly on a selected row.
function RailDot({ selected }) {
  return (
    <span
      aria-hidden="true"
      className={`absolute top-0 right-0 size-2 rounded-full bg-[var(--text-warning)] ${selected ? 'shadow-[0_0_0_2px_var(--color-mauve-cream)]' : 'shadow-[0_0_0_2px_var(--surface-sidebar)]'}`}
    />
  )
}

function NavLinkRow({ to, end, icon: Icon, label, collapsed, onNavigate, badge, dotCollapsed, ariaLabel, dimmed, tooltip, active }) {
  // Collapsed, the label is hidden: the row's name comes from here instead.
  const name = ariaLabel || (collapsed ? (tooltip || label) : undefined)
  const body = (isActive) => (
    <>
      <IconSlot badge={collapsed && dotCollapsed ? <RailDot selected={isActive} /> : null}>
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
          aria-label={name}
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
          aria-label={name}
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

  // Agents shows how many things are asking for you: cards flagged
  // needs-you plus sessions waiting on an answer — over the sessions the
  // Agents page shows, so every count has a row there to clear it.
  const sessions = useAgentStore((s) => s.sessions)
  const boards = useBoardStore((s) => s.boards)
  const needsYou = needsYouTotal(visibleSessions(sessions, boards))

  return (
    <div className="flex flex-col gap-0.5">
      {/* Search — fires global event, no route */}
      <Tooltip content={collapsed ? 'Search' : undefined} placement="right">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('kolumn:focus-search'))}
          aria-label={collapsed ? 'Search' : undefined}
          className={`${ROW_BASE} touch-search ${activeClasses(false)} ${layoutClasses(collapsed)}`}
        >
          <IconSlot>
            <MagnifyingGlass className="shrink-0" />
          </IconSlot>
          {!collapsed && <span className="truncate flex-1 text-left">Search</span>}
        </button>
      </Tooltip>

      <NavLinkRow to="/threads" end icon={Scroll} label="Threads" collapsed={collapsed} onNavigate={closeMobileMenu} />
      <NavLinkRow to="/projects" icon={FolderSimple} label="Projects" collapsed={collapsed} onNavigate={closeMobileMenu} active={projectsActive} />
      <NavLinkRow
        to="/agents"
        icon={Robot}
        label="Agents"
        collapsed={collapsed}
        onNavigate={closeMobileMenu}
        badge={needsYou > 0 ? <Badge>{needsYou}</Badge> : null}
        dotCollapsed={needsYou > 0}
        tooltip={needsYou > 0 ? `Agents · ${needsYou} need${needsYou === 1 ? 's' : ''} you` : undefined}
        ariaLabel={collapsed && needsYou > 0 ? `Agents, ${needsYou} need${needsYou === 1 ? 's' : ''} you` : undefined}
      />
      {/* Calendar + Notes removed — see App.jsx note. */}

      {/* Workspace — desktop becomes a dropdown filter; mobile keeps a plain NavLink */}
      {isDesktop ? (
        // Its own boundary: if the switcher fails it steps aside quietly and
        // Search / Threads / Agents above keep working (B2, 2026-12-09).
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
