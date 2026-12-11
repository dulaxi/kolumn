import { useState } from 'react'
import { formatDistanceToNow } from 'date-fns'
import { FolderSimple, PushPin, CheckSquare, Clock, Kanban, DotsThree, Archive, ArrowUUpLeft, Trash } from '@phosphor-icons/react'
import Avatar from '../ui/Avatar'
import Button from '../ui/Button'
import Menu from '../ui/Menu'
import ConfirmModal from '../board/ConfirmModal'
import { CARD_CHIP } from '../../constants/buttonStyles'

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
      <div
        role="link"
        tabIndex={0}
        onClick={() => onOpen?.()}
        onKeyDown={(e) => {
          if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault()
            onOpen?.()
          }
        }}
        className="group relative h-37.5 p-3.5 flex flex-col gap-3 rounded-2xl border border-[var(--color-mist)] bg-[var(--surface-page)] hover:bg-[var(--surface-card)] hover:border-[var(--ink-soft)] transition-colors cursor-pointer"
      >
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
          <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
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
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Project actions for ${project.name}`}
                onClick={() => setMenuOpen((o) => !o)}
                className={menuOpen ? '' : 'opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100'}
              >
                <DotsThree size={20} />
              </Button>
            </Menu>
          </div>
        </div>
        <p className="line-clamp-2 text-footnote text-[var(--text-secondary)]">{project.goal}</p>
        <div className="mt-auto flex items-center justify-between">
          <div className="flex items-center gap-1">
            <span className={`${CARD_CHIP} tabular-nums`}><CheckSquare size={16} className="shrink-0" />{stats.done}/{stats.total}</span>
            <span className={CARD_CHIP}>
              <Clock size={16} className="shrink-0" />
              {formatDistanceToNow(new Date(stats.lastEdited), { addSuffix: true })}
            </span>
            <span className={CARD_CHIP}><Kanban size={16} className="shrink-0" />{stats.boards.length}</span>
          </div>
          {stats.memberNames.length > 0 && (
            <span className="flex -space-x-1.5">
              {stats.memberNames.map((n) => <Avatar key={n} name={n} size="sm" ringed />)}
            </span>
          )}
        </div>
      </div>
      {confirmDelete && (
        <ConfirmModal
          title={`Delete ${project.name}?`}
          message="Its boards and chats stay; they just leave the project."
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() => { setConfirmDelete(false); onDelete?.() }}
        />
      )}
    </>
  )
}
