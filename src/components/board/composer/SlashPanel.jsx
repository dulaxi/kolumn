import { PANEL } from '../../../constants/composer'
import { cn } from '../../../utils/cn'
import { useMediaQuery } from '../../../hooks/useMediaQuery'
import Menu from '../../ui/Menu'
import { toolIcon } from './toolIcons'
import { CmdMark } from './ToolsMenu'

/**
 * The /command list above the bar, filtered as you type. The textarea keeps
 * focus. The keyboard footer is dropped on touch screens, like ⌘J.
 */
export default function SlashPanel({ items, active, onPick, onHover }) {
  const touch = useMediaQuery('(pointer: coarse)')
  return (
    <div
      role="listbox"
      aria-label="Tools"
      onMouseDown={(e) => e.preventDefault()}
      className={cn(PANEL, 'absolute bottom-full left-0 mb-2 z-50 p-1.5 w-[380px] max-w-full max-h-80 overflow-auto')}
    >
      {items.map((t, i) => (
        <Menu.Item
          key={t.cmd}
          role="option"
          aria-selected={i === active}
          icon={toolIcon(t.icon)}
          description={t.hint}
          shortcut={<CmdMark cmd={t.cmd} />}
          className={i === active ? 'bg-[var(--fill-ghost-hover)]' : ''}
          onMouseEnter={() => onHover(i)}
          onSelect={() => onPick(t)}
        >
          {t.label}
        </Menu.Item>
      ))}
      {!touch && (
        <div className="px-2.5 pt-1.5 pb-1 text-caption text-[var(--text-secondary)]">
          ↑↓ to choose · Tab to fill in · Enter to run
        </div>
      )}
    </div>
  )
}
