import { useState } from 'react'
import { SelectionPlus, ArrowSquareOut, PencilSimple } from '@phosphor-icons/react'
import Menu from '../../ui/Menu'
import { isMacPlatform } from '../../../hooks/useKeyboardShortcuts'
import { useMediaQuery } from '../../../hooks/useMediaQuery'
import RenameCardDialog from './RenameCardDialog'
import { clampMenuX } from './cardMenuPlacement'
import { useCardSelection, useCardContextMenu } from '../../../store/cardSelection'

// One right-click menu for the whole board (on touch: a long press, opened by
// useBoardDnd), anchored at the pointer: a fixed 1px element at the click
// point wrapping a controlled Menu, portalled so it can flip and no ancestor
// clips it.
export default function CardContextMenu({ boardId, onOpenCard }) {
  const menu = useCardContextMenu((s) => s.menu)
  const close = useCardContextMenu((s) => s.close)
  const selected = useCardSelection((s) => s.boardId === boardId && !!menu && s.ids.includes(menu.cardId))
  const [renameId, setRenameId] = useState(null)
  // Touch screens reach this menu by long press and pick by tap: no ⌘ click hint.
  const touch = useMediaQuery('(pointer: coarse)')

  const cardId = menu?.cardId
  return (
    <>
      {menu && (
        <div className="fixed z-50" style={{ left: clampMenuX(menu.x, window.innerWidth), top: menu.y }}>
          <Menu
            open
            portal
            onOpenChange={(o) => { if (!o) close() }}
            placement="bottom-start"
            panelClassName="w-[260px]"
            panel={
              <>
                <Menu.Item
                  icon={<SelectionPlus />}
                  shortcut={touch ? undefined : isMacPlatform() ? '⌘ click' : 'Ctrl click'}
                  onSelect={() => { useCardSelection.getState().toggle(boardId, cardId); close() }}
                >
                  {selected ? 'Remove from selection' : 'Add to selection'}
                </Menu.Item>
                <Menu.Divider />
                <Menu.Item icon={<ArrowSquareOut />} onSelect={() => { close(); onOpenCard?.(cardId) }}>
                  Open card
                </Menu.Item>
                <Menu.Item icon={<PencilSimple />} onSelect={() => { close(); setRenameId(cardId) }}>
                  Rename
                </Menu.Item>
              </>
            }
          >
            <span className="block w-px h-px" />
          </Menu>
        </div>
      )}
      {renameId && <RenameCardDialog cardId={renameId} open onClose={() => setRenameId(null)} />}
    </>
  )
}
