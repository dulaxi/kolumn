import { SidebarSimple } from '@phosphor-icons/react'
import UserMenu from './UserMenu'
import NotificationBell from './NotificationBell'
import Tooltip from '../ui/Tooltip'

export default function SidebarBottom({ isDesktop = true, collapsed, showCollapsed, onToggle, workspaceSidebarOpen }) {
  const tooltipText = workspaceSidebarOpen
    ? 'Close workspaces to expand'
    : collapsed ? 'Expand sidebar' : 'Collapse sidebar'

  return (
    // claude.ai footer (2026-12-07): 45px, hairline top border, 28px controls.
    <div className={`border-t border-[var(--border-subtle)] ${showCollapsed ? 'px-1 py-2 flex flex-col items-center gap-1' : 'px-2 h-[45px] shrink-0 flex items-center gap-0.5'}`}>
      <UserMenu variant="sidebar" collapsed={showCollapsed} />
      <NotificationBell
        placement="top"
        tooltipPlacement={showCollapsed ? 'right' : 'top'}
      />
      {/* Collapsing is a docked-sidebar idea; the drawer closes with its ✕. */}
      {isDesktop && <Tooltip content={tooltipText} placement={showCollapsed ? 'right' : 'top'}>
        <button
          onClick={onToggle}
          disabled={workspaceSidebarOpen}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="size-7 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--fill-ghost-hover)] transition-colors disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-[var(--text-muted)] shrink-0 inline-flex items-center justify-center"
        >
          <SidebarSimple size={20} />
        </button>
      </Tooltip>}
    </div>
  )
}
