import { WORKSPACE_COLORS } from '../../constants/colors'
import ColorSwatches from '../ui/ColorSwatches'

const OPTIONS = WORKSPACE_COLORS.map((c) => ({ value: c.name, color: c.hex, label: c.name, tooltip: c.name }))

// The workspace header's colour popover: the shared swatch look (DS18).
export default function WorkspaceColorPicker({ value, onChange }) {
  return (
    <ColorSwatches
      ariaLabel="Workspace color"
      options={OPTIONS}
      value={value}
      onChange={onChange}
      className="grid grid-cols-7 gap-2 p-1"
    />
  )
}
