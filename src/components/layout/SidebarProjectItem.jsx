import { FolderSimple, PushPin } from '@phosphor-icons/react'
import Tooltip from '../ui/Tooltip'
import { SIDEBAR_ICON_BTN } from '../../constants/buttonStyles'

// A pinned project's row in the sidebar's Pinned section. Same box, glyph slot
// and trailing pin slot as SidebarBoardItem so the two read as one list.
export default function SidebarProjectItem({ project, active, onSelect, onUnpin }) {
  return (
    <div
      data-testid="pinned-row"
      onClick={() => onSelect?.(project.id)}
      className={`touch-row flex items-center justify-between w-full h-8 pl-2 pr-1 rounded-lg text-body font-[450] transition-colors duration-[var(--dur-hover)] ease-hover group cursor-pointer overflow-hidden relative ${
        active
          ? 'text-[var(--text-primary)] bg-[var(--color-mauve-cream)]'
          : 'text-[var(--text-primary)] hover:bg-[var(--surface-raised)] active:bg-[var(--surface-raised)]'
      }`}
    >
      <span className="flex items-center gap-2 min-w-0 flex-1">
        <span className="flex items-center justify-center shrink-0" style={{ width: 20, height: 20 }}>
          <FolderSimple className="w-5 h-5 text-[var(--text-primary)]" weight={active ? 'fill' : 'regular'} />
        </span>
        <span className="flex-1 min-w-0 fade-out-right">
          <span>{project.name}</span>
        </span>
      </span>
      <span data-row-actions className="flex items-center justify-center size-6 -mr-1 shrink-0">
        <Tooltip content="Unpin">
          <button
            type="button"
            aria-label={`Unpin ${project.name}`}
            className={SIDEBAR_ICON_BTN}
            onClick={(e) => { e.stopPropagation(); onUnpin?.(project.id) }}
          >
            <PushPin size={16} weight="fill" className="text-[var(--text-primary)]" />
          </button>
        </Tooltip>
      </span>
    </div>
  )
}
