import { useState } from 'react'
import { FolderSimple, PushPin, CheckSquare, Clock, Kanban, DotsThree, Archive, ArrowUUpLeft, Trash } from '@phosphor-icons/react'
import Menu from '../ui/Menu'
import ConfirmModal from '../board/ConfirmModal'
import MemberAvatars from './MemberAvatars'
import { CARD_CHIP, ROW_ICON_BTN, HOVER_REVEAL } from '../../constants/buttonStyles'
import { PROJECT_TILE, PROJECT_TILE_OPEN } from './projectTileStyles'
import { shortDayLabel } from '../../utils/dateUtils'
import Presence from '../ui/presence'

// A project on the Projects list. Presentational: the page passes stats and
// callbacks. Only the owner (`canEdit`) can archive or delete.
export default function ProjectCard({
  project, stats, pinned = false, canEdit = false,
  onOpen, onTogglePin, onArchive, onUnarchive, onDelete,
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const archived = Boolean(project.archivedAt)

  return (
    <>
      <div className={`${PROJECT_TILE} h-37.5`}>
        <button
          type="button"
          data-card-open=""
          aria-label={`Open ${project.name}`}
          onClick={() => onOpen?.()}
          className={PROJECT_TILE_OPEN}
        />
        <div className="flex items-center gap-2.5">
          <div className="flex w-9 h-9 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-raised)]">
            <FolderSimple size={20} className="text-[var(--text-primary)]" />
          </div>
          <div className="flex min-w-0 grow flex-col gap-0.5">
            <div className="flex items-center gap-1.5">
              <span className="text-body font-[450] flex-1 min-w-0 truncate text-[var(--text-primary)]">{project.name}</span>
              {pinned && <PushPin size={16} weight="fill" className="shrink-0 text-[var(--text-primary)]" />}
            </div>
            <span className="text-caption text-[var(--text-secondary)] truncate">
              {stats.boardNames || 'No boards yet'}
            </span>
          </div>
          <div className="relative shrink-0">
            <Menu
              open={menuOpen}
              onOpenChange={setMenuOpen}
              placement="bottom-end"
              portal
              panel={
                <>
                  <Menu.Item icon={<PushPin size={20} weight={pinned ? 'fill' : 'regular'} />} onSelect={() => { setMenuOpen(false); onTogglePin?.() }}>
                    {pinned ? 'Unpin' : 'Pin'}
                  </Menu.Item>
                  {canEdit && (
                    <>
                      {archived ? (
                        <Menu.Item icon={<ArrowUUpLeft size={20} />} onSelect={() => { setMenuOpen(false); onUnarchive?.() }}>Unarchive</Menu.Item>
                      ) : (
                        <Menu.Item icon={<Archive size={20} />} onSelect={() => { setMenuOpen(false); onArchive?.() }}>Archive</Menu.Item>
                      )}
                      <Menu.Divider />
                      <Menu.Item destructive icon={<Trash size={20} />} onSelect={() => { setMenuOpen(false); setConfirmDelete(true) }}>Delete</Menu.Item>
                    </>
                  )}
                </>
              }
            >
              <button
                type="button"
                aria-label={`Project actions for ${project.name}`}
                onClick={() => setMenuOpen((o) => !o)}
                className={`${ROW_ICON_BTN} ${menuOpen ? '' : HOVER_REVEAL}`}
              >
                <DotsThree size={20} />
              </button>
            </Menu>
          </div>
        </div>
        {/* The goal is optional (audit W3), so a project without one shows no empty line. */}
        {project.goal && <p className="line-clamp-2 text-footnote text-[var(--text-secondary)]">{project.goal}</p>}
        <div className="mt-auto flex items-center justify-between">
          <div className="flex items-center gap-1">
            <span className={`${CARD_CHIP} tabular-nums`}><CheckSquare size={16} className="shrink-0" />{stats.done}/{stats.total}</span>
            <span className={CARD_CHIP}>
              <Clock size={16} className="shrink-0" />
              {shortDayLabel(stats.lastEdited)}
            </span>
            <span className={CARD_CHIP}><Kanban size={16} className="shrink-0" />{stats.boards.length}</span>
          </div>
          <span className="relative">
            <MemberAvatars names={stats.memberNames} />
          </span>
        </div>
      </div>
      <Presence value={confirmDelete}>
        {(_, shown) => (
          <ConfirmModal
            open={shown}
            title={`Delete ${project.name}?`}
            message="Its boards and threads stay; they just leave the project."
            onCancel={() => setConfirmDelete(false)}
            onConfirm={() => { setConfirmDelete(false); onDelete?.() }}
          />
        )}
      </Presence>
    </>
  )
}
