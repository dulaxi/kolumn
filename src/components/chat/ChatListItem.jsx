import { useState } from 'react'
import { DotsThree, PencilSimple, Star, Trash } from '@phosphor-icons/react'
import ChatRow from './ChatRow'
import RenameChatDialog from './RenameChatDialog'
import Menu from '../ui/Menu'
import Button from '../ui/Button'
import ConfirmModal from '../board/ConfirmModal'
import { useChatStore } from '../../store/chatStore'
import Presence from '../ui/presence'

// A ChatRow wired to the chat store: its ⋯ menu stars, renames and deletes
// (delete asks first). The same row on the Chats page, a project page and
// the board panel.
export default function ChatListItem({ chat, detail, to, onOpen }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const pick = (fn) => () => { setMenuOpen(false); fn() }

  const menu = (
    <Menu
      open={menuOpen}
      onOpenChange={setMenuOpen}
      placement="bottom-start"
      portal
      panelClassName="w-44"
      panel={
        <>
          <Menu.Item icon={<Star weight={chat.starred ? 'fill' : 'regular'} />} onSelect={pick(() => useChatStore.getState().toggleStarred(chat.id))}>
            {chat.starred ? 'Unstar' : 'Star'}
          </Menu.Item>
          <Menu.Item icon={<PencilSimple />} onSelect={pick(() => setRenaming(true))}>Rename</Menu.Item>
          <Menu.Divider />
          <Menu.Item icon={<Trash />} destructive onSelect={pick(() => setConfirmDelete(true))}>Delete</Menu.Item>
        </>
      }
    >
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`More options for ${chat.title}`}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((o) => !o)}
      >
        <DotsThree size={20} weight="bold" />
      </Button>
    </Menu>
  )

  return (
    <>
      <ChatRow title={chat.title} detail={detail} to={to} onOpen={onOpen} menu={menu} menuOpen={menuOpen} />
      <Presence value={renaming}>
        {(_, shown) => (
          <RenameChatDialog
            open={shown}
            title={chat.title}
            onSave={(t) => useChatStore.getState().renameConversation(chat.id, t)}
            onClose={() => setRenaming(false)}
          />
        )}
      </Presence>
      <Presence value={confirmDelete}>
        {(_, shown) => (
          <ConfirmModal
            open={shown}
            title="Delete thread?"
            message="This permanently removes the thread and its messages."
            onConfirm={() => {
              useChatStore.getState().deleteConversation(chat.id)
              setConfirmDelete(false)
            }}
            onCancel={() => setConfirmDelete(false)}
          />
        )}
      </Presence>
    </>
  )
}
