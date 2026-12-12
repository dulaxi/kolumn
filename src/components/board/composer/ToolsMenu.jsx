import { Plus, SlidersHorizontal, Trash } from '@phosphor-icons/react'
import { TOOL_GROUPS } from '../../../lib/composerTools'
import { useSettingsStore } from '../../../store/settingsStore'
import { showToast } from '../../../utils/toast'
import Button from '../../ui/Button'
import Menu from '../../ui/Menu'
import Tooltip from '../../ui/Tooltip'
import { menuRows } from '../../ui/menuKeys'
import { useIsMobile } from '../../../hooks/useMediaQuery'
import { toolIcon } from './toolIcons'

export const CmdMark = ({ cmd }) => <span className="font-mono text-[var(--text-accent)]">{cmd}</span>

// Deletes a saved tool with a receipt whose Undo puts it back where it was
// (unless a tool with that command exists again by then).
function deleteUserTool(tool) {
  const store = useSettingsStore.getState()
  const index = store.userTools.findIndex((t) => t.cmd === tool.cmd)
  store.removeUserTool(tool.cmd)
  showToast.undoable(`Deleted ${tool.cmd}`, () => {
    useSettingsStore.setState((s) => {
      if (s.userTools.some((t) => t.cmd === tool.cmd)) return {}
      const userTools = [...s.userTools]
      userTools.splice(Math.min(index, userTools.length), 0, tool)
      return { userTools }
    })
  })
}

/**
 * The Tools button and its menu: your tools (each with a trailing Delete),
 * "Create a tool", then the catalog.
 */
export default function ToolsMenu({ open, onOpenChange, userTools, onPick, onCreate, disabled = false }) {
  // A phone-width row can't fit the label next to "N cards" and the pickers.
  const narrow = useIsMobile()
  const row = (t, className) => (
    <Menu.Item key={t.cmd} icon={toolIcon(t.icon)} description={t.hint} shortcut={<CmdMark cmd={t.cmd} />} onSelect={() => onPick(t)} className={className}>
      {t.label}
    </Menu.Item>
  )
  // The trash sits inside the row's right edge (a sibling, since a row is
  // itself a button); it is a menu row for the arrow keys too.
  const userRow = (t) => (
    <div key={t.cmd} className="relative">
      {row(t, 'pr-10')}
      <span className="absolute right-1 top-1/2 -translate-y-1/2 flex">
        <Tooltip content={`Delete ${t.cmd}`}>
          <Button
            variant="ghost"
            size="icon-sm"
            role="menuitem"
            data-menu-item
            aria-label={`Delete ${t.cmd}`}
            className="hover:text-[var(--text-danger)]"
            onClick={(e) => {
              // Focus moves to the row after this one (the next tool, or Create
              // a tool), which outlives the deleted row, so it isn't lost.
              const rows = menuRows(e.currentTarget.closest('[role="menu"]'))
              rows[rows.indexOf(e.currentTarget) + 1]?.focus()
              deleteUserTool(t)
            }}
          >
            <Trash size={20} />
          </Button>
        </Tooltip>
      </span>
    </div>
  )
  return (
    <Menu
      open={open}
      onOpenChange={onOpenChange}
      placement="top-start"
      panelClassName="w-[380px] max-h-[70vh] overflow-auto"
      panel={
        <>
          {userTools.length > 0 && (
            <>
              <Menu.Label>Your tools</Menu.Label>
              {userTools.map(userRow)}
            </>
          )}
          <Menu.Item icon={<Plus />} description="Save a prompt you run often as a /command" onSelect={onCreate}>
            Create a tool
          </Menu.Item>
          <Menu.Divider />
          {TOOL_GROUPS.map((g) => (
            <div key={g.group}>
              <Menu.Label>{g.group}</Menu.Label>
              {g.items.map((t) => row(t))}
            </div>
          ))}
        </>
      }
    >
      {/* Icon-only on phones, so it names itself in a tooltip there. */}
      <Tooltip content={narrow ? 'Tools' : null}>
        <Button
          variant="ghost"
          size={narrow ? 'icon-sm' : 'sm'}
          className={narrow ? 'shrink-0' : 'px-2 gap-1.5 shrink-0'}
          aria-label={narrow ? 'Tools' : undefined}
          aria-haspopup="menu"
          aria-expanded={open}
          disabled={disabled}
          onClick={() => onOpenChange(!open)}
        >
          <SlidersHorizontal size={20} />
          {!narrow && 'Tools'}
        </Button>
      </Tooltip>
    </Menu>
  )
}
