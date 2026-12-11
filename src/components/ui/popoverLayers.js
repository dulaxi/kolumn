import { createContext } from 'react'

// Layers that belong to an open Popover but render elsewhere in the DOM
// (Menu.Sub's portalled panel). Popover provides a Set; a layer adds its
// node while mounted, and a click inside one is not an outside click.
// Context follows the React tree, so a nested submenu finds the same set.
export const PopoverLayers = createContext(null)
