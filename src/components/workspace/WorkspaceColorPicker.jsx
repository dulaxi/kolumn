import { WORKSPACE_COLOR_OPTIONS } from '../../constants/colors'
import ColorSwatches from '../ui/ColorSwatches'

// The workspace header's colour popover: the shared swatch look (DS18).
export default function WorkspaceColorPicker({ value, onChange }) {
  return (
    <ColorSwatches
      ariaLabel="Workspace color"
      options={WORKSPACE_COLOR_OPTIONS}
      value={value}
      onChange={onChange}
      className="grid grid-cols-7 gap-2 p-1"
    />
  )
}
