import { useRef } from 'react'
import DynamicIcon from '../board/DynamicIcon'
import IconPicker from '../board/IconPicker'
import Tooltip from '../ui/Tooltip'
import SidebarRowMenu from './SidebarRowMenu'
import { SIDEBAR_ICON_BTN, SIDEBAR_LIST_ROW, SIDEBAR_ROW_ACTIVE, SIDEBAR_ROW_REST, ROW_OPEN_RING } from '../../constants/buttonStyles'

/**
 * Single board row used inside the sidebar lists.
 *
 * - Personal boards & workspace boards (owned): editable=true, deletable=true
 * - Workspace boards (non-owner): editable=false (static icon glyph)
 * - Shared boards: editable=false, deletable=false, leavable=true
 *
 * Its one trailing control is the ⋯ menu (SidebarRowMenu): Pin, and for the
 * owner Rename, Move to project, Archive and Delete; Leave for a shared board.
 */
export default function SidebarBoardItem({
  board,
  active,
  pinned = false,
  editable = false,
  deletable = false,
  leavable = false,
  onSelect,
  onTogglePin,
  onUpdateIcon,
  onDelete,
  onLeave,
  onArchive,
  projects,
  onMoveToProject,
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

  // Ink on every row, like Search/Threads (owner's call 2026-12-09): the glyph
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
    // The row itself takes the mouse click anywhere on it; the keyboard
    // reaches the board through the name button below (a real <button>, so
    // the row's icon / delete buttons aren't nested inside another button).
    // That button's click bubbles here, so Enter and Space open the board.
    // The row draws the button's focus ring on its own edge (FOCUS_OUTLINE),
    // like the board card does for its open button.
    <div
      data-row=""
      onClick={() => onSelect?.(board.id)}
      className={`${SIDEBAR_LIST_ROW} justify-between pl-2 pr-1 group cursor-pointer relative ${ROW_OPEN_RING} ${
        active ? SIDEBAR_ROW_ACTIVE : SIDEBAR_ROW_REST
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
          <span className="flex items-center justify-center shrink-0 size-5">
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
            aria-label="Board name"
            className="flex-1 text-body bg-[var(--surface-card)] border border-[var(--border-default)] rounded-md px-1.5 py-0.5 focus:outline-none focus:border-[var(--border-focus)] min-w-0"
          />
        ) : (
          /* The mask goes on this wrapper, not on the text. The wrapper is
             flex-1 so it always spans the free space, which means a short name
             never reaches the fade — only a name long enough to overflow
             dissolves. Masking the text itself would fade every name, since a
             short one's box IS its text.

             The inner span stays content-sized so double-click-to-rename
             targets the name rather than the empty space beside it.

             The wrapper is the row's keyboard target: no click handler of its
             own (its click bubbles to the row), aria-current on the open
             board, F2 renames where double-click does. */
          <button
            type="button"
            data-row-open=""
            aria-current={active ? 'page' : undefined}
            onKeyDown={(e) => {
              if (e.key === 'F2' && editable) {
                e.preventDefault()
                onStartRename?.(board)
              }
            }}
            className="flex-1 min-w-0 fade-out-right text-left cursor-pointer outline-none"
          >
            <span
              onDoubleClick={(e) => {
                if (!editable) return
                e.stopPropagation()
                onStartRename?.(board)
              }}
            >
              {board.name}
            </span>
          </button>
        )}
      </span>

      {!renaming && (
        <SidebarRowMenu
          name={board.name}
          pinned={pinned}
          onTogglePin={onTogglePin ? () => onTogglePin(board.id) : undefined}
          onRename={editable && onStartRename ? () => onStartRename(board) : undefined}
          // Owner-only in the DB, like every board update (deletable = owner).
          projects={deletable ? projects : undefined}
          projectId={board.project_id || null}
          onMoveToProject={deletable && onMoveToProject ? (id) => onMoveToProject(board.id, id) : undefined}
          onArchive={deletable && onArchive ? () => onArchive(board.id) : undefined}
          onDelete={deletable && onDelete ? (control) => onDelete(board.id, control) : undefined}
          onLeave={leavable && onLeave ? () => onLeave(board.id) : undefined}
        />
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
