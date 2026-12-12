import { useEffect, useMemo, useRef } from 'react'
import { format, isToday, isYesterday } from 'date-fns'
import { ArrowLeft, ArrowRight, ArrowsOutSimple, X } from '@phosphor-icons/react'
import Button from '../ui/Button'
import Tooltip from '../ui/Tooltip'
import ChatMessage from '../chat/ChatMessage'
import { useChatStore } from '../../store/chatStore'
import { messageCount } from '../../store/chatPlace'
import { groupExchanges } from '../../lib/chatExchanges'

const EMPTY = []

function relativeDay(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  if (isToday(d)) return 'Today'
  if (isYesterday(d)) return 'Yesterday'
  return format(d, 'MMM d')
}

// The board panel's read-only look at one chat: the whole conversation,
// oldest first, with no reply box. "Open chat" is the way to talk. Rendered
// inside BoardPanel's shell; `onOpen` gets that shell's rect so the chat page
// can grow out of it.
export default function BoardChatPeek({ threadId, onBack, onOpen, onClose }) {
  const rootRef = useRef(null)
  const conversation = useChatStore((s) => s.conversations[threadId])
  const messages = useChatStore((s) => s.messages[threadId] || EMPTY)
  const count = useChatStore((s) => messageCount(s.messages, threadId))

  useEffect(() => {
    useChatStore.getState().ensureMessagesLoaded(threadId)
  }, [threadId])

  // groupExchanges is newest-first (the chat page's order); a peek reads down.
  const exchanges = useMemo(() => groupExchanges(messages).reverse(), [messages])

  const open = () => {
    const shell = rootRef.current?.closest('aside') || rootRef.current
    onOpen?.(shell ? shell.getBoundingClientRect() : null)
  }

  const day = relativeDay(conversation?.updated_at)
  const title = conversation?.title || 'New chat'

  return (
    <div ref={rootRef} className="flex flex-col h-full min-h-0">
      <div className="flex items-center gap-1 h-12 px-2 shrink-0 shadow-[inset_0_-1px_0_var(--border-default)]">
        <Tooltip content="Back to chats">
          <Button variant="ghost" size="icon-sm" aria-label="Back to chats" onClick={onBack}>
            <ArrowLeft size={20} />
          </Button>
        </Tooltip>
        <span className="flex-1 min-w-0 truncate text-body font-[520] text-[var(--text-primary)]">{title}</span>
        <Tooltip content="Open chat">
          <Button variant="ghost" size="icon-sm" aria-label="Open chat" onClick={open}>
            <ArrowsOutSimple size={20} />
          </Button>
        </Tooltip>
        <Tooltip content="Close">
          <Button variant="ghost" size="icon-sm" aria-label="Close" onClick={onClose}>
            <X size={20} />
          </Button>
        </Tooltip>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto subtle-scrollbar p-4">
        {exchanges.map((exchange) => (
          <div key={exchange.key}>
            {exchange.user && <ChatMessage message={exchange.user} compact />}
            {exchange.replies.map((msg) => (
              <ChatMessage key={msg.id} message={msg} compact />
            ))}
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between gap-3 p-3 shrink-0 shadow-[inset_0_1px_0_var(--border-default)]">
        <span className="text-caption text-[var(--text-secondary)]">
          {day ? `${day} · ` : ''}{count} {count === 1 ? 'message' : 'messages'}
        </span>
        <Button variant="primary" size="sm" onClick={open}>
          Open chat
          <ArrowRight size={20} />
        </Button>
      </div>
    </div>
  )
}
