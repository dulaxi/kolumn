import { Link } from 'react-router-dom'
import { FolderSimple } from '@phosphor-icons/react'
import SidebarRowMenu from './SidebarRowMenu'
import { SIDEBAR_LIST_ROW, SIDEBAR_ROW_ACTIVE, SIDEBAR_ROW_REST } from '../../constants/buttonStyles'

// A pinned project's row in the sidebar's Pinned section. A real link like
// the nav rows above it (Tab reaches it, middle-click opens a tab), with the
// same box, glyph slot and trailing pin slot as SidebarBoardItem so the two
// read as one list. Its ⋯ menu: Unpin, and for the owner Archive and Delete.
export default function SidebarProjectItem({ project, active, onNavigate, onUnpin, onArchive, onDelete }) {
  return (
    <Link
      to={`/projects/${project.id}`}
      data-testid="pinned-row"
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      className={`${SIDEBAR_LIST_ROW} justify-between pl-2 pr-1 group relative ${active ? SIDEBAR_ROW_ACTIVE : SIDEBAR_ROW_REST}`}
    >
      <span className="flex items-center gap-2 min-w-0 flex-1">
        <span className="flex items-center justify-center shrink-0 size-5">
          <FolderSimple className="text-[var(--text-primary)]" weight={active ? 'fill' : 'regular'} />
        </span>
        <span className="flex-1 min-w-0 fade-out-right">
          <span>{project.name}</span>
        </span>
      </span>
      <SidebarRowMenu
        name={project.name}
        pinned
        onTogglePin={onUnpin ? () => onUnpin(project.id) : undefined}
        onArchive={onArchive ? () => onArchive(project.id) : undefined}
        onDelete={onDelete ? () => onDelete(project.id) : undefined}
      />
    </Link>
  )
}
