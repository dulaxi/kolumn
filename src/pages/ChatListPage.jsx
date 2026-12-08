import { useState, useMemo, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

import { ChatsCircle, MagnifyingGlass, X } from '@phosphor-icons/react'
import { useChatStore } from '../store/chatStore'
import { formatDistanceToNow } from 'date-fns'
import EmptyState from '../components/ui/EmptyState'
import Button from '../components/ui/Button'
import ConfirmModal from '../components/board/ConfirmModal'
import { PageHeader } from '../components/layout/headerSlot'
import { TOOLBAR_BTN, TOOLBAR_BTN_FILL_PRIMARY, TOOLBAR_ICON_BTN, TOOLBAR_ICON_FILL } from '../constants/buttonStyles'
import Tooltip from '../components/ui/Tooltip'

export default function ChatListPage() {
  const navigate = useNavigate()
  const conversations = useChatStore((s) => s.conversations)
  const deleteConversation = useChatStore((s) => s.deleteConversation)
  const [search, setSearch] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(null)
  // Search is a 28px icon in the header (claude.ai's Projects/Recents); the
  // field opens under it on demand and stays while it holds a query.
  const [searchOpen, setSearchOpen] = useState(false)
  const searchRef = useRef(null)
  const showSearch = searchOpen || search.trim() !== ''
  useEffect(() => { if (searchOpen) searchRef.current?.focus() }, [searchOpen])

  const sorted = useMemo(() => {
    const all = Object.values(conversations).sort(
      (a, b) => (b.starred === true) - (a.starred === true) || b.updated_at.localeCompare(a.updated_at)
    )
    if (!search.trim()) return all
    const q = search.trim().toLowerCase()
    return all.filter((c) => c.title.toLowerCase().includes(q))
  }, [conversations, search])

  return (
    <div className="w-full py-6">
      {/* Header — desktop: portaled into the 45px bar; mobile: inline here */}
      <PageHeader align="narrow">
        <h1 className="font-heading font-[425] text-2xl leading-8 tracking-tight text-[var(--text-primary)]">Chat</h1>
        <div className="flex items-center gap-1 shrink-0">
          <Tooltip content="Search">
            <button
              type="button"
              aria-label="Search conversations"
              aria-expanded={showSearch}
              onClick={() => (showSearch ? (setSearch(''), setSearchOpen(false)) : setSearchOpen(true))}
              className={`${TOOLBAR_ICON_BTN} ${showSearch ? 'bg-[var(--color-mauve-cream)] text-[var(--text-primary)]' : TOOLBAR_ICON_FILL}`}
            >
              <MagnifyingGlass className="w-5 h-5" />
            </button>
          </Tooltip>
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className={`${TOOLBAR_BTN} ${TOOLBAR_BTN_FILL_PRIMARY} ml-2`}
          >
            New chat
          </button>
        </div>
      </PageHeader>

      {/* Search — opened from the header icon */}
      {showSearch && (
      <div className="relative mb-4">
        <MagnifyingGlass size={16} weight="regular" className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
        <input
          type="text"
          value={search}
          ref={searchRef}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Escape') { setSearch(''); setSearchOpen(false) } }}
          placeholder="Search conversations..."
          aria-label="Search conversations"
          className="w-full h-9 pl-9 pr-3 text-sm rounded-lg border-[0.5px] border-[var(--border-default)] bg-[var(--surface-page)] focus:outline-none focus:border-[var(--text-primary)] placeholder:text-[var(--text-faint)] transition-colors"
        />
      </div>
      )}

      {/* Conversation list */}
      {sorted.length > 0 ? (
        <div className="flex flex-col gap-1">
          {sorted.map((conv) => (
            <div
              key={conv.id}
              className="w-full flex items-center gap-3 h-[52px] px-3 rounded-lg text-left hover:bg-[var(--surface-hover)] transition-colors cursor-pointer group"
              onClick={() => navigate(`/chat/${conv.id}`)}
            >
              <ChatsCircle size={20} weight="regular" className="shrink-0 text-[var(--text-faint)] group-hover:text-[var(--text-muted)]" />
              <div className="flex-1 min-w-0">
                <div className="text-sm text-[var(--text-primary)] truncate">{conv.title}</div>
                <div className="text-[11px] text-[var(--text-faint)]">
                  {formatDistanceToNow(new Date(conv.updated_at), { addSuffix: true })}
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={(e) => { e.stopPropagation(); setConfirmDelete(conv) }}
                className="shrink-0 opacity-0 group-hover:opacity-100 text-[var(--text-faint)] hover:text-[var(--label-red-text)] hover:bg-[var(--surface-raised)]"
                aria-label="Delete conversation"
              >
                <X className="w-3.5 h-3.5" />
              </Button>
            </div>
          ))}
        </div>
      ) : search.trim() ? (
        <div className="text-center py-12 text-sm text-[var(--text-muted)]">
          No conversations matching "{search}"
        </div>
      ) : (
        <EmptyState
          klay="converse"
          klayLabel="Klay having a conversation"
          title="Looking to start a chat?"
          body="Ask questions about your boards, get summaries, or work through your project with Claude."
          action={
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className={`${TOOLBAR_BTN} ${TOOLBAR_BTN_FILL_PRIMARY}`}
            >
              New chat
            </button>
          }
        />
      )}

      {confirmDelete && (
        <ConfirmModal
          title="Delete conversation?"
          message="This permanently removes the conversation and its messages."
          onConfirm={() => {
            deleteConversation(confirmDelete.id)
            setConfirmDelete(null)
          }}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  )
}
