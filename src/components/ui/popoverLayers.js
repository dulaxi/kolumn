import { createContext } from 'react'

// Layers that belong to an open Popover but render elsewhere in the DOM
// (Menu.Sub's portalled panel). Popover provides a Set; a layer adds its
// node while mounted, and a click inside one is not an outside click.
// Context follows the React tree, so a nested submenu finds the same set.
export const PopoverLayers = createContext(null)

// Set only while a Popover is a phone bottom sheet: { drill, setDrill }. A
// Menu.Sub in the sheet drills in — it puts { id, node, back } here and the
// sheet shows `node` (a back row and the Sub's items) in place of the panel.
export const SheetDrill = createContext(null)
