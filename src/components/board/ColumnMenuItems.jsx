import { Gauge, Pencil, Plus, Trash } from '@phosphor-icons/react'
import Menu from '../ui/Menu'

// The column menu's rows, shared by the desktop ⋯ button and the phone tab.
// `onAdd` is given only where no + button sits beside the menu (the phone).
export default function ColumnMenuItems({ wipLimit, onAdd, onRename, onWip, onRemove }) {
  return (
    <>
      {onAdd && (
        <Menu.Item icon={<Plus />} onSelect={onAdd}>
          Add task
        </Menu.Item>
      )}
      <Menu.Item icon={<Pencil />} onSelect={onRename}>
        Rename
      </Menu.Item>
      <Menu.Item icon={<Gauge />} onSelect={onWip}>
        WIP limit{wipLimit ? ` (${wipLimit})` : ''}
      </Menu.Item>
      <Menu.Divider />
      <Menu.Item icon={<Trash />} destructive onSelect={onRemove}>
        Delete
      </Menu.Item>
    </>
  )
}
