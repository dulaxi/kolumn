import { Plus, SlidersHorizontal, Trash } from '@phosphor-icons/react'
import { TOOL_GROUPS } from '../../../lib/composerTools'
import { useSettingsStore } from '../../../store/settingsStore'
import Button from '../../ui/Button'
import Menu from '../../ui/Menu'
import { toolIcon } from './toolIcons'

export const CmdMark = ({ cmd }) => <span className="font-mono text-[var(--text-accent)]">{cmd}</span>

/**
 * The Tools button and its menu: your tools (each with a trailing Delete),
 * "Create a tool", then the catalog.
 */
export default function ToolsMenu({ open, onOpenChange, userTools, onPick, onCreate, disabled = false }) {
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
      <Button
        variant="ghost"
        size="icon-sm"
        role="menuitem"
        data-menu-item
        aria-label={`Delete ${t.cmd}`}
        className="absolute right-1 top-1/2 -translate-y-1/2"
        onClick={() => useSettingsStore.getState().removeUserTool(t.cmd)}
      >
        <Trash size={20} />
      </Button>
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
      <Button
        variant="ghost"
        size="sm"
        className="!px-2 !gap-1.5"
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => onOpenChange(!open)}
      >
        <SlidersHorizontal size={20} />
        Tools
      </Button>
    </Menu>
  )
}
