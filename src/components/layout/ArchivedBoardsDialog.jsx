import { ArrowCounterClockwise, Trash, X } from '@phosphor-icons/react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import Tooltip from '../ui/Tooltip'
import DynamicIcon from '../board/DynamicIcon'
import { DIALOG_PANEL, DIALOG_TITLE } from '../../constants/dialogStyles'
import { ICON_BTN, ROW_ICON_BTN, TOUCH_SHOW, NAMED_REVEAL_MOTION } from '../../constants/buttonStyles'

// Archived boards (owner, 2026-12-15), opened from a sidebar board section's
// menu. Built exactly like its sibling, Archived tasks (ArchivedCardsPanel):
// same dialog, same rows, Restore + delete-permanently revealed on hover.
// Lists only boards you own: only the owner can restore or delete one.
export default function ArchivedBoardsDialog({ open = true, boards, placeOf, onClose, onRestore, onDelete }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      contentClassName="grid items-center justify-items-center overflow-y-auto subtle-scrollbar md:p-10 p-4"
    >
      <div className={`${DIALOG_PANEL} flex flex-col text-left p-6 max-sm:p-5 w-full max-w-lg`}>
        <div className="flex items-start justify-between">
          <h2 className={DIALOG_TITLE}>Archived boards</h2>
          <button type="button" onClick={onClose} aria-label="Close" className={`${ICON_BTN} -mr-1`}>
            <X />
          </button>
        </div>
        <p className="mt-1 text-body text-[var(--text-secondary)]">
          Hidden from the sidebar and search. Restore puts a board back where it was.
        </p>

        {boards.length === 0 ? (
          <p className="mt-6 mb-2 text-body text-[var(--text-muted)] text-center">No archived boards.</p>
        ) : (
          <ul className="mt-4 -mx-2.5 flex flex-col gap-0.5 max-h-[60vh] overflow-y-auto subtle-scrollbar">
            {boards.map((board) => (
              <li
                key={board.id}
                className="group flex items-center gap-3 px-2.5 py-1.5 rounded-lg hover:bg-[var(--fill-ghost-hover)] focus-within:bg-[var(--fill-ghost-hover)]"
              >
                <span className="inline-flex shrink-0 text-[var(--text-primary)]">
                  <DynamicIcon name={board.icon || 'cards-three'} className="w-5 h-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-body font-[450] text-[var(--text-primary)] truncate">{board.name}</p>
                  <p className="text-caption text-[var(--text-muted)] truncate">{placeOf(board)}</p>
                </div>
                <div className={`flex items-center gap-1 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 ${TOUCH_SHOW} ${NAMED_REVEAL_MOTION}`}>
                  <Button variant="secondary" size="sm" onClick={() => onRestore(board.id)}>
                    <ArrowCounterClockwise />
                    Restore
                  </Button>
                  <Tooltip content="Delete permanently" placement="top">
                    <button
                      type="button"
                      onClick={() => onDelete(board.id)}
                      aria-label={`Delete ${board.name} permanently`}
                      className={`${ROW_ICON_BTN} hover:text-[var(--text-danger)]`}
                    >
                      <Trash />
                    </button>
                  </Tooltip>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  )
}
