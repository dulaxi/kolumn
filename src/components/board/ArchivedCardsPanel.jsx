import { ArrowCounterClockwise, Trash, X } from '@phosphor-icons/react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import Tooltip from '../ui/Tooltip'
import { DIALOG_PANEL, DIALOG_TITLE } from '../../constants/dialogStyles'
import { ICON_BTN, ROW_ICON_BTN, TOUCH_SHOW, NAMED_REVEAL_MOTION } from '../../constants/buttonStyles'

// Archived tasks — a dialog built like Activity (owner's pick, 2026-12-09).
// Was an inline honey box; honey means "warning", and the box sat loose in
// the board header where the columns painted over it.
export default function ArchivedCardsPanel({ open = true, archivedCards, columns, onClose, onRestore, onDelete }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      contentClassName="grid items-center justify-items-center overflow-y-auto subtle-scrollbar md:p-10 p-4"
    >
      <div className={`${DIALOG_PANEL} flex flex-col text-left p-6 max-sm:p-5 w-full max-w-lg`}>
        <div className="flex items-start justify-between">
          <h2 className={DIALOG_TITLE}>Archived tasks</h2>
          <button type="button" onClick={onClose} aria-label="Close" className={`${ICON_BTN} -mr-1`}>
            <X />
          </button>
        </div>
        <p className="mt-1 text-body text-[var(--text-secondary)]">
          Hidden from the board. Restore puts a task back in its column.
        </p>

        {archivedCards.length === 0 ? (
          <p className="mt-6 mb-2 text-body text-[var(--text-muted)] text-center">No archived tasks.</p>
        ) : (
          <ul className="mt-4 -mx-2.5 flex flex-col gap-0.5 max-h-[60vh] overflow-y-auto subtle-scrollbar">
            {archivedCards.map((card) => (
              <li
                key={card.id}
                className="group flex items-center gap-3 px-2.5 py-1.5 rounded-lg hover:bg-[var(--fill-ghost-hover)] focus-within:bg-[var(--fill-ghost-hover)]"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-body font-[450] text-[var(--text-primary)] truncate">{card.title}</p>
                  <p className="text-caption text-[var(--text-muted)] truncate">
                    {columns[card.column_id]?.title || 'Unknown section'}
                  </p>
                </div>
                <div className={`flex items-center gap-1 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 ${TOUCH_SHOW} ${NAMED_REVEAL_MOTION}`}>
                  <Button variant="secondary" size="sm" onClick={() => onRestore(card.id)}>
                    <ArrowCounterClockwise />
                    Restore
                  </Button>
                  <Tooltip content="Delete permanently" placement="top">
                    <button
                      type="button"
                      onClick={() => onDelete(card.id)}
                      aria-label={`Delete ${card.title} permanently`}
                      className={`${ROW_ICON_BTN} hover:text-[var(--text-danger)]`}
                    >
                      {/* 20px, a button's icon size, like the 28px Restore beside it (audit DB20). */}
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
