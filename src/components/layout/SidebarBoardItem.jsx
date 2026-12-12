import { useRef } from 'react'
import { SignOut, Trash, PushPin } from '@phosphor-icons/react'
import DynamicIcon from '../board/DynamicIcon'
import IconPicker from '../board/IconPicker'
import Tooltip from '../ui/Tooltip'
import { SIDEBAR_ICON_BTN } from '../../constants/buttonStyles'

/**
 * Single board row used inside the sidebar lists.
 *
 * - Personal boards & workspace boards (owned): editable=true, deletable=true
 * - Workspace boards (non-owner): editable=false (static icon glyph)
 * - Shared boards: editable=false, deletable=false
 */
export default function SidebarBoardItem({
  board,
  active,
  pinned = false,
  editable = false,
  deletable = false,
  leavable = false,
  onSelect,
  onUnpin,
  onUpdateIcon,
  onDelete,
  onLeave,
  iconPickerOpen,
  onToggleIconPicker,
  renaming,
  renameValue,
  onRenameChange,
  onCommitRename,
  onCancelRename,
  onStartRename,
}) {
  const pickerAnchorRef = useRef(null)
  const iconWeight = active ? 'fill' : 'regular'

  // Ink on every row, like Search/Chats (owner's call 2026-12-09): the glyph
  // used to inherit --text-secondary from the Change-icon button around it and
  // only went dark when that button was hovered, so every board but the open
  // one read as disabled. The open board is marked by its mauve fill and the
  // filled glyph instead. The colour sits on this span because DynamicIcon
  // reads its className for size only and drops the rest.
  const iconGlyph = (
    <span data-board-glyph className="inline-flex text-[var(--text-primary)]">
      <DynamicIcon
        name={board.icon || 'cards-three'}
        weight={iconWeight}
        className="w-5 h-5"
      />
    </span>
  )

  return (
    <div
      onClick={() => onSelect?.(board.id)}
      className={`touch-row flex items-center justify-between w-full h-8 pl-2 pr-1 rounded-lg text-body font-[450] transition-colors duration-[var(--dur-hover)] ease-hover group cursor-pointer overflow-hidden relative ${
        active
          ? 'text-[var(--text-primary)] bg-[var(--color-mauve-cream)]'
          : 'text-[var(--text-primary)] hover:bg-[var(--surface-raised)] active:bg-[var(--surface-raised)]'
      }`}
    >
      {/* min-w-0 (not an overflow clip) — the name fades itself; clipping here
          would crop the icon's Tooltip bubble to the width of icon + name
          (short names = clipped tooltip). */}
      <span className="flex items-center gap-2 min-w-0 flex-1">
        {/* 24px hit area (claude.ai sidebar-row button) in the row's 20px icon slot. */}
        {editable ? (
          <Tooltip content="Change icon" placement="right">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onToggleIconPicker?.(board.id)
              }}
              aria-label="Change icon"
              className={`${SIDEBAR_ICON_BTN} -m-0.5`}
            >
              {iconGlyph}
            </button>
          </Tooltip>
        ) : (
          <span className="flex items-center justify-center shrink-0" style={{ width: 20, height: 20 }}>
            {iconGlyph}
          </span>
        )}

        {renaming ? (
          <input
            autoFocus
            value={renameValue}
            onChange={(e) => onRenameChange?.(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onCommitRename?.()
              else if (e.key === 'Escape') onCancelRename?.()
            }}
            onBlur={onCommitRename}
            onClick={(e) => e.stopPropagation()}
            className="flex-1 text-body bg-[var(--surface-card)] border border-[var(--border-default)] rounded-md px-1.5 py-0.5 focus:outline-none focus:border-[var(--border-focus)] min-w-0"
          />
        ) : (
          /* The mask goes on this wrapper, not on the text. The wrapper is
             flex-1 so it always spans the free space, which means a short name
             never reaches the fade — only a name long enough to overflow
             dissolves. Masking the text itself would fade every name, since a
             short one's box IS its text.

             The inner span stays content-sized so double-click-to-rename
             targets the name rather than the empty space beside it. */
          <span className="flex-1 min-w-0 fade-out-right">
            <span
              onDoubleClick={(e) => {
                if (!editable) return
                e.stopPropagation()
                onStartRename?.(board)
              }}
            >
              {board.name}
            </span>
          </span>
        )}
      </span>

      {/* One trailing slot, one icon. A pinned board shows its pin and nothing
          else — deleting it means unpinning first, which is a reasonable
          speed bump on a board you deliberately marked as important.

          Centred by flex rather than absolute positioning: Tooltip wraps its
          child in a span of its own, so `absolute inset-0` on the icon
          positions against THAT wrapper rather than this slot, and the pin
          lands off-centre. */}
      {(pinned || deletable) && (
        <span data-row-actions className="flex items-center justify-center size-6 -mr-1 shrink-0">
          {pinned ? (
            <Tooltip content={onUnpin ? 'Unpin' : 'Pinned to the top'}>
              {onUnpin ? (
                // In the Pinned section the pin is also the way out: click to unpin.
                <button
                  type="button"
                  aria-label={`Unpin ${board.name}`}
                  className={SIDEBAR_ICON_BTN}
                  onClick={(e) => { e.stopPropagation(); onUnpin(board.id) }}
                >
                  <PushPin weight="fill" aria-label="Pinned" className="w-4 h-4 text-[var(--text-primary)]" />
                </button>
              ) : (
                <PushPin
                  weight="fill"
                  aria-label="Pinned"
                  // Ink, not muted. The pin is a state the board is in, and a
                  // greyed state marker reads as disabled — the muted grey on this row
                  // is for the hover-revealed actions beside it (trash, leave),
                  // which are quiet until you reach for them.
                  className="w-4 h-4 text-[var(--text-primary)]"
                />
              )}
            </Tooltip>
          ) : deletable ? (
            // claude.ai's sidebar row button: a 24px box, not a bare glyph.
            <button
              type="button"
              aria-label={`Delete board ${board.name}`}
              className={`${SIDEBAR_ICON_BTN} hover:!text-[var(--text-danger)] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity`}
              onClick={(e) => { e.stopPropagation(); onDelete?.(board.id) }}
            >
              <Trash size={16} />
            </button>
          ) : null}
        </span>
      )}

      {leavable && (
        <span className="flex items-center gap-0.5 shrink-0">
          <Tooltip content="Leave board">
            <SignOut
              role="button"
              aria-label={`Leave board ${board.name}`}
              className="w-4 h-4 text-[var(--text-secondary)] hover:text-[var(--label-red-text)] opacity-0 group-hover:opacity-100 shrink-0"
              onClick={(e) => { e.stopPropagation(); onLeave?.(board.id) }}
            />
          </Tooltip>
        </span>
      )}

      {/* The picker pins itself under this zero-height marker at the row's
          bottom-left edge. */}
      <span ref={pickerAnchorRef} aria-hidden="true" className="absolute left-0 top-full w-0 h-0" />
      {iconPickerOpen && (
        <div onClick={(e) => e.stopPropagation()}>
          <IconPicker
            anchorRef={pickerAnchorRef}
            value={board.icon}
            onChange={(icon) => onUpdateIcon?.(board.id, icon)}
            onClose={() => onToggleIconPicker?.(null)}
          />
        </div>
      )}
    </div>
  )
}
