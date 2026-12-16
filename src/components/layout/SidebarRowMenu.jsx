import { useRef, useState } from 'react'
import { Archive, DotsThree, FolderSimple, PencilSimple, PushPin, SignOut, Trash } from '@phosphor-icons/react'
import Menu from '../ui/Menu'
import { SIDEBAR_ICON_BTN, HOVER_REVEAL } from '../../constants/buttonStyles'

// The ⋯ at the end of a sidebar row (owner, 2026-12-15; claude.ai's sidebar
// row: a 24px button, hidden until the row is hovered, kept while its menu
// is open). Its box sits 6px in from the row's right edge (the row's 4px
// padding + mr-0.5), mirroring the board icon's 6px on the left (owner,
// 2026-12-16); the bottom-end menu lines up with it. One trailing control per row, in
// place of the old bare pin / trash / leave icons.
//
// Rows show only what the row can do: pass a handler to offer its item.
// Order is the owner's (2026-12-15): Move to project, Pin, Rename, Delete or
// Leave, then a divider and Archive last. This menu alone departs from the
// app's "destructive last" rule (boardMenuRows.js, ProjectCard).
export default function SidebarRowMenu({
  name,
  pinned = false,
  onTogglePin,
  onRename,
  projects,
  projectId = null,
  onMoveToProject,
  onArchive,
  onDelete,
  onLeave,
}) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef(null)
  const pick = (fn) => () => { setOpen(false); fn() }

  return (
    // The panel is portalled, but React still bubbles its clicks through
    // here to the row, which would open the board / follow the project link.
    <span data-row-actions className="flex items-center justify-center size-6 mr-0.5 shrink-0" onClick={(e) => { e.preventDefault(); e.stopPropagation() }}>
    <Menu
      open={open}
      onOpenChange={setOpen}
      placement="bottom-end"
      // Portalled: the sidebar list scrolls and would clip the panel.
      portal
      panelClassName="w-52"
      panel={
        <>
          {onMoveToProject && projects && (
            <Menu.Sub label="Move to project" icon={<FolderSimple />}>
              <Menu.Item selected={!projectId} onSelect={pick(() => projectId && onMoveToProject(null))}>
                No project
              </Menu.Item>
              {projects.map((p) => (
                <Menu.Item key={p.id} selected={projectId === p.id} onSelect={pick(() => projectId !== p.id && onMoveToProject(p.id))}>
                  {p.name}
                </Menu.Item>
              ))}
            </Menu.Sub>
          )}
          {onTogglePin && (
            <Menu.Item icon={<PushPin weight={pinned ? 'fill' : 'regular'} />} onSelect={pick(onTogglePin)}>
              {pinned ? 'Unpin' : 'Pin'}
            </Menu.Item>
          )}
          {onRename && <Menu.Item icon={<PencilSimple />} onSelect={pick(onRename)}>Rename</Menu.Item>}
          {onDelete && (
            // Focus back on the ⋯ first (where a closing menu puts it anyway):
            // the delete picks the next row to focus from the one holding focus.
            <Menu.Item icon={<Trash />} destructive onSelect={pick(() => { triggerRef.current?.focus(); onDelete(triggerRef.current) })}>Delete</Menu.Item>
          )}
          {onLeave && <Menu.Item icon={<SignOut />} destructive onSelect={pick(onLeave)}>Leave board</Menu.Item>}
          {onArchive && (onMoveToProject || onTogglePin || onRename || onDelete || onLeave) && <Menu.Divider />}
          {onArchive && <Menu.Item icon={<Archive />} onSelect={pick(onArchive)}>Archive</Menu.Item>}
        </>
      }
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label={`More options for ${name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        // The row's own click opens the board / project; this one doesn't.
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen((o) => !o) }}
        className={`${SIDEBAR_ICON_BTN} ${open ? 'text-[var(--text-primary)]' : HOVER_REVEAL}`}
      >
        <DotsThree size={20} />
      </button>
    </Menu>
    </span>
  )
}
