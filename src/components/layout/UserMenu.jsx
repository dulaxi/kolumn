import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Gear, Keyboard, SignOut, User } from '@phosphor-icons/react'
import { useAuthStore } from '../../store/authStore'
import { resolveProfileColor } from '../../constants/colors'
import DynamicIcon from '../board/DynamicIcon'
import Menu from '../ui/Menu'
import Tooltip from '../ui/Tooltip'

export default function UserMenu({ variant = 'header', collapsed = false }) {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const profile = useAuthStore((s) => s.profile)
  const signOut = useAuthStore((s) => s.signOut)

  const handleSignOut = async () => {
    setOpen(false)
    await signOut()
    navigate('/')
  }

  const { style: profileStyle, fallbackClass } = resolveProfileColor(profile?.color)

  // Sidebar avatar stays the SAME size in collapsed and expanded states
  // (was w-7 collapsed → w-9 expanded; now consistent w-7 in both). Header
  // variant (not "sidebar") still uses the larger w-9 avatar.
  const isSidebar = variant === 'sidebar'
  // Sidebar: a 20px avatar inside claude.ai's 28px single-line row.
  const avatarBox = isSidebar ? 'w-5 h-5' : 'w-9 h-9'
  const innerIcon = isSidebar ? 'w-3 h-3' : 'w-5 h-5'
  const avatar = (
    <span
      className={`${avatarBox} rounded-full flex items-center justify-center shrink-0 ${profile?.icon ? fallbackClass : 'bg-[var(--surface-hover)]'}`}
      style={profile?.icon ? profileStyle : undefined}
    >
      {profile?.icon ? (
        <DynamicIcon name={profile.icon} className={innerIcon} />
      ) : (
        <User className={`${innerIcon} text-[var(--text-secondary)]`} />
      )}
    </span>
  )

  const menuPanel = (
    <>
      {/* claude.ai account menu (2026-12-07): the email alone heads the
          menu — the name is already on the button that opened it. */}
      <p className="px-2.5 pt-1 pb-1.5 text-footnote leading-[17px] text-[var(--text-muted)] truncate">
        {profile?.email || profile?.display_name || ''}
      </p>
      <Menu.Item icon={<Gear size={16} />} onSelect={() => { setOpen(false); window.dispatchEvent(new CustomEvent('kolumn:open-settings')) }}>
        Settings
      </Menu.Item>
      <Menu.Item
        icon={<Keyboard size={16} />}
        shortcut="?"
        onSelect={() => { setOpen(false); window.dispatchEvent(new CustomEvent('kolumn:open-shortcuts')) }}
      >
        Keyboard shortcuts
      </Menu.Item>
      <Menu.Divider />
      <Menu.Item icon={<SignOut size={16} />} onSelect={handleSignOut}>
        Sign out
      </Menu.Item>
    </>
  )

  if (variant === 'sidebar') {
    return (
      <Menu
        open={open}
        onOpenChange={setOpen}
        placement={collapsed ? 'top-start' : 'top-start'}
        panel={menuPanel}
        panelClassName="w-[272px]"
        className={collapsed ? '' : 'flex-1 min-w-0'}
      >
        <Tooltip content={collapsed ? profile?.display_name || 'Account' : undefined} placement="right">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="User menu"
            // Width is either/or, never both: `w-full w-7` resolves by CSS
            // order (w-full wins), which squeezed the collapsed hover fill to
            // a 20×28 sliver. Collapsed = the rail's 28px square, like the
            // bell and the sidebar toggle below it.
            className={`flex items-center h-7 rounded-lg transition-colors text-left hover:bg-[var(--fill-ghost-hover)] ${
              collapsed ? 'justify-center w-7' : 'w-full gap-2 px-2'
            }`}
          >
            {avatar}
            {!collapsed && (
              <span className="text-body font-[450] text-[var(--text-primary)] truncate flex-1 min-w-0">
                {profile?.display_name || 'User'}
              </span>
            )}
          </button>
        </Tooltip>
      </Menu>
    )
  }

  return (
    <Menu
      open={open}
      onOpenChange={setOpen}
      placement="bottom-end"
      panel={menuPanel}
      panelClassName="w-[272px]"
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="User menu"
        className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer ${profile?.icon ? fallbackClass : 'bg-[var(--surface-hover)]'}`}
        style={profile?.icon ? profileStyle : undefined}
      >
        {profile?.icon ? (
          <DynamicIcon name={profile.icon} className="w-5 h-5" />
        ) : (
          <User className="w-5 h-5 text-[var(--text-secondary)]" />
        )}
      </button>
    </Menu>
  )
}
