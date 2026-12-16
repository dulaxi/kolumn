import { useMemo, useRef, useState } from 'react'
import { CaretDown, Cube, CubeFocus, MagnifyingGlass, Plus, UsersThree } from '@phosphor-icons/react'
import Tooltip from '../ui/Tooltip'
import Badge from '../ui/Badge'
import Menu from '../ui/Menu'

import { useWorkspacesStore } from '../../store/workspacesStore'
import { resolveWorkspaceColor } from '../../constants/colors'
import WorkspaceCreateModal from '../workspace/WorkspaceCreateModal'

const ROW_BASE = 'flex items-center h-8 rounded-lg text-body transition-colors duration-[var(--dur-hover)] ease-hover overflow-hidden'

// All workspaces render with the Cube glyph; identity is via color.
// resolveWorkspaceColor handles both new (color-name) and legacy
// (Phosphor-icon-name → hash fallback) `workspace.icon` values.
function WorkspaceGlyph({ workspace }) {
  return (
    <Cube
      className="w-5 h-5"
      weight="fill"
      style={{ color: resolveWorkspaceColor(workspace) }}
    />
  )
}

/**
 * WorkspaceDropdown — replaces the legacy Workspace nav row in the sidebar.
 *
 * - Trigger: looks like a nav row (icon + name + chevron-down). The name
 *   reflects the currently-active workspace, or "Personal" if null.
 * - Panel: search input on top, scrollable list of options (All + each
 *   workspace), "Manage workspaces" link at the bottom to access the
 *   sub-sidebar (members, invitations, settings).
 * - Selection: writes activeWorkspaceId to workspacesStore. Sidebar.jsx
 *   reads that value and filters the boards lists accordingly.
 *
 * Collapsed mode: shows the workspace glyph only, no name/chevron. Clicking
 * still opens the dropdown.
 */
export default function WorkspaceDropdown({
  collapsed,
  onManageClick,
  invitationCount = 0,
}) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const inputRef = useRef(null)
  const triggerRef = useRef(null)

  const workspaces = useWorkspacesStore((s) => s.workspaces)
  const activeWorkspaceId = useWorkspacesStore((s) => s.activeWorkspaceId)
  const setActiveWorkspace = useWorkspacesStore((s) => s.setActiveWorkspace)

  const workspaceList = useMemo(() => Object.values(workspaces), [workspaces])
  // activeWorkspaceId encoding: null = All workspaces (aggregate, default),
  // 'personal' = Personal (virtual; only owned + shared boards), UUID = real workspace.
  const isAll = activeWorkspaceId === null
  const isPersonal = activeWorkspaceId === 'personal'
  const activeWorkspace = !isAll && !isPersonal ? workspaces[activeWorkspaceId] : null

  const q = search.trim().toLowerCase()
  const filtered = useMemo(() => {
    if (!q) return workspaceList
    return workspaceList.filter((w) => w.name?.toLowerCase().includes(q))
  }, [workspaceList, q])
  const personalMatchesSearch = !q || 'personal'.includes(q)

  const handlePick = (id) => {
    setActiveWorkspace(id)
    setOpen(false)
    setSearch('')
  }

  const handleOpenChange = (next) => {
    setOpen(next)
    if (next) {
      setSearch('')
    }
  }

  const triggerLabel = isAll
    ? 'All workspaces'
    : isPersonal
      ? 'Personal'
      : activeWorkspace?.name || 'All workspaces'
  const triggerGlyph = isAll
    ? <CubeFocus className="w-5 h-5" />
    : isPersonal
      ? <Cube className="w-5 h-5" />
      : activeWorkspace
        ? <WorkspaceGlyph workspace={activeWorkspace} />
        : <CubeFocus className="w-5 h-5" />

  // ── Panel: Menu rows (DESIGN.md §4 menus: 28px rows at px-10, ghost
  // hover, accent tick on the chosen one) under the bare search row every
  // menu-with-search uses (labels, assignees). ↓ from the search box steps
  // into the rows (ui/menuKeys.js).
  const panel = (
    <>
      <div className="relative -mx-1.5 px-1.5 pb-1.5 mb-1 border-b border-[var(--border-subtle)]">
        <MagnifyingGlass size={16} data-icon-exempt="picker-muted" aria-hidden className="absolute left-4 top-1.5 text-[var(--text-muted)] pointer-events-none" />
        <input
          ref={inputRef}
          autoFocus
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search workspaces"
          aria-label="Search workspaces"
          className="w-full h-7 pl-8 pr-2.5 text-body bg-transparent border-0 focus:outline-none placeholder:text-[var(--text-muted)] text-[var(--text-primary)]"
        />
      </div>
      <div className="max-h-[18rem] overflow-y-auto subtle-scrollbar">
        {!q && (
          <Menu.Item icon={<CubeFocus />} selected={isAll} onSelect={() => handlePick(null)}>All workspaces</Menu.Item>
        )}
        {personalMatchesSearch && (
          <Menu.Item icon={<Cube />} selected={isPersonal} onSelect={() => handlePick('personal')}>Personal</Menu.Item>
        )}
        {filtered.length === 0 && !personalMatchesSearch ? (
          <Menu.Item disabled>{workspaceList.length === 0 ? 'No workspaces yet' : 'No matches'}</Menu.Item>
        ) : filtered.map((ws) => (
          <Menu.Item key={ws.id} icon={<WorkspaceGlyph workspace={ws} />} selected={ws.id === activeWorkspaceId} onSelect={() => handlePick(ws.id)}>
            {ws.name}
          </Menu.Item>
        ))}
      </div>
      <Menu.Divider />
      <Menu.Item icon={<UsersThree className="text-[var(--text-secondary)]" />} onSelect={() => { setOpen(false); onManageClick?.() }}>
        <span className="flex items-center gap-2">Manage workspaces{invitationCount > 0 && <Badge className="shrink-0">{invitationCount}</Badge>}</span>
      </Menu.Item>
      <Menu.Item icon={<Plus className="text-[var(--text-secondary)]" />} onSelect={() => { setOpen(false); setCreateOpen(true) }}>
        Create workspace
      </Menu.Item>
    </>
  )

  // ── Trigger + Menu (portalled, so the sidebar's scroll can't clip it) ──
  return (
    <>
      <Menu
        open={open}
        onOpenChange={handleOpenChange}
        placement="bottom-start"
        portal
        panelClassName="w-[18rem]"
        panel={panel}
        // A column, so the Tooltip's inline-flex anchor stretches to the
        // row's full width like every NavLinkRow above it (they sit straight
        // in SidebarNav's flex column). In a block box it shrank to its
        // content: the collapsed rail's workspace row was 36px, not 39, its
        // icon 1.5px left of the column and its hover pill short.
        className="flex w-full flex-col"
      >
      <Tooltip content={collapsed ? triggerLabel : undefined} placement="right">
        <button
          ref={triggerRef}
          type="button"
          onClick={() => handleOpenChange(!open)}
          aria-haspopup="menu"
          aria-expanded={open}
          className={`${ROW_BASE} w-full ${
            collapsed ? 'justify-center px-2' : 'gap-2 py-1.5 px-2'
          } text-[var(--text-primary)] hover:bg-[var(--fill-ghost-hover)] active:bg-[var(--fill-ghost-hover)]`}
        >
          <span className="shrink-0 flex items-center justify-center" style={{ width: 20, height: 20 }}>
            {triggerGlyph}
          </span>
          {!collapsed && (
            <>
              <span className="truncate flex-1 text-left">{triggerLabel}</span>
              {invitationCount > 0 && (
                <Badge className="shrink-0">{invitationCount}</Badge>
              )}
              <CaretDown size={16} className="text-[var(--text-secondary)] shrink-0" />
            </>
          )}
        </button>
      </Tooltip>
      </Menu>

      <WorkspaceCreateModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </>
  )
}
