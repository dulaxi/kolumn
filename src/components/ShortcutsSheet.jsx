import { X } from '@phosphor-icons/react'
import Modal from './ui/Modal'
import Kbd from './ui/Kbd'
import { DIALOG_PANEL } from '../constants/dialogStyles'
import { ICON_BTN } from '../constants/buttonStyles'
import { isMacPlatform } from '../hooks/useKeyboardShortcuts'
import Tooltip from './ui/Tooltip'

// `mod` is ⌘ on a Mac and Ctrl elsewhere, the same rule useKeyboardShortcuts
// applies when it matches the key press.
const ITEMS = [
  { keys: ['mod', 'K'], desc: 'Open search' },
  { keys: ['/'], desc: 'Focus search' },
  { keys: ['mod', 'B'], desc: 'Toggle sidebar' },
  { keys: ['?'], desc: 'Show / hide shortcuts' },
  { keys: ['Esc'], desc: 'Close any open dialog' },
]

// Built like Claude's shortcuts dialog (owner's pick, 2026-12-09): sans rows,
// one plain chip per key. Was mono rows with a single mauve chip, and mauve
// means "selected".
export default function ShortcutsSheet({ open, onClose }) {
  if (!open) return null
  const mod = isMacPlatform() ? '⌘' : 'Ctrl'

  return (
    <Modal open={open} onClose={onClose} contentClassName="flex items-center justify-center">
      <div className={`${DIALOG_PANEL} w-full max-w-md mx-4 p-6`}>
        <div className="flex items-start justify-between mb-3">
          <h2 className="text-heading font-semibold text-[var(--text-primary)] leading-6">Keyboard shortcuts</h2>
          <Tooltip content="Close" placement="bottom">
            <button type="button" onClick={onClose} aria-label="Close" className={`${ICON_BTN} -mr-1`}>
              <X />
            </button>
          </Tooltip>
        </div>

        <ul className="divide-y divide-[var(--border-subtle)]">
          {ITEMS.map(({ keys, desc }) => (
            <li key={desc} className="flex items-center gap-3 py-2.5 text-body text-[var(--text-primary)]">
              <span className="flex-1 truncate">{desc}</span>
              <span className="flex gap-1">
                {keys.map((k) => (
                  <Kbd key={k}>{k === 'mod' ? mod : k}</Kbd>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Modal>
  )
}
