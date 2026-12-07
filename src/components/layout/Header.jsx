import { Plus, SidebarSimple } from '@phosphor-icons/react'
import { useSettingsStore } from '../../store/settingsStore'
import { useIsDesktop } from '../../hooks/useMediaQuery'
import { useHeaderSlot } from './headerSlot'
import Button from '../ui/Button'
import Tooltip from '../ui/Tooltip'
import { triggerCreateBoard } from '../../utils/createBoardEvent'

export default function Header() {
  const isDesktop = useIsDesktop()
  const toggleMobileMenu = useSettingsStore((s) => s.toggleMobileMenu)
  const slot = useHeaderSlot()

  // On desktop, nav controls live in the sidebar (avatar, bell) and SearchDialog
  // (⌘K), so this 45px bar (claude.ai's header height, 2026-12-07) holds
  // each page's title + primary buttons instead — pages portal them into
  // this slot, bottom-aligned. See headerSlot.jsx.
  if (isDesktop) {
    return (
      <header className="relative min-h-[45px] shrink-0 bg-[var(--surface-page)] flex items-end">
        <div ref={slot?.setNode} className="w-full" />
      </header>
    )
  }

  // Phone / small tablet (≤700px): claude.ai's 48px bar — the sidebar
  // button at the left, one action at the right, nothing else. Search,
  // account and notifications all live in the drawer; the page carries its
  // own title.
  return (
    <header className="relative h-12 shrink-0 bg-[var(--surface-page)] flex items-center justify-between px-2.5">
      <Button variant="ghost" size="icon-sm" onClick={toggleMobileMenu} aria-label="Open sidebar" className="size-8">
        <SidebarSimple className="w-5 h-5" />
      </Button>
      <Tooltip content="New board" placement="bottom">
        <Button variant="ghost" size="icon-sm" onClick={() => triggerCreateBoard()} aria-label="New board" className="size-8">
          <Plus className="w-5 h-5" />
        </Button>
      </Tooltip>
    </header>
  )
}
