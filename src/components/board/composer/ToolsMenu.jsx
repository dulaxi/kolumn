import { Plus, SlidersHorizontal } from '@phosphor-icons/react'
import { TOOL_GROUPS } from '../../../lib/composerTools'
import Button from '../../ui/Button'
import Menu from '../../ui/Menu'
import { toolIcon } from './toolIcons'

export const CmdMark = ({ cmd }) => <span className="font-mono text-[var(--text-accent)]">{cmd}</span>

/** The Tools button and its menu: your tools, "Create a tool", then the catalog. */
export default function ToolsMenu({ open, onOpenChange, userTools, onPick, onCreate }) {
  const row = (t) => (
    <Menu.Item key={t.cmd} icon={toolIcon(t.icon)} description={t.hint} shortcut={<CmdMark cmd={t.cmd} />} onSelect={() => onPick(t)}>
      {t.label}
    </Menu.Item>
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
              {userTools.map(row)}
            </>
          )}
          <Menu.Item icon={<Plus />} description="Save a prompt you run often as a /command" onSelect={onCreate}>
            Create a tool
          </Menu.Item>
          <Menu.Divider />
          {TOOL_GROUPS.map((g) => (
            <div key={g.group}>
              <Menu.Label>{g.group}</Menu.Label>
              {g.items.map(row)}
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
        onClick={() => onOpenChange(!open)}
      >
        <SlidersHorizontal size={20} />
        Tools
      </Button>
    </Menu>
  )
}
