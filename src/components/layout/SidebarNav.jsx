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
        badgeCollapsed={needsYou > 0 ? <Badge className="absolute -top-1.5 -right-2">{needsYou}</Badge> : null}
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
