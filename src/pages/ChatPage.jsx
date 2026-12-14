import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { motion, useAnimate } from 'motion/react'
import { DotsThree, PencilSimple, Star, Trash } from '@phosphor-icons/react'
import { useChatStore } from '../store/chatStore'
import { useBoardStore } from '../store/boardStore'
import { useProjectsStore } from '../store/projectsStore'
import { placeCrumbs, markReturningFromChat, clearReturningFromChat } from '../lib/chatPlaceCrumbs'
import useReducedMotion from '../hooks/useReducedMotion'
import { EXPAND_MS, EASE_DECELERATE } from '../constants/motion'
import { groupExchanges } from '../lib/chatExchanges'
import ChatMessage from '../components/chat/ChatMessage'
import ChatInput from '../components/chat/ChatInput'
import TypingIndicator from '../components/chat/TypingIndicator'
import CardRail from '../components/chat/CardRail'
import ConfirmModal from '../components/board/ConfirmModal'
import NotFoundState from '../components/ui/NotFoundState'
import Menu from '../components/ui/Menu'
import Button from '../components/ui/Button'
import Breadcrumb from '../components/ui/Breadcrumb'
import Kbd from '../components/ui/Kbd'
import { PageHeader } from '../components/layout/headerSlot'
import Presence from '../components/ui/presence'

// The chat composer with nothing in it (whitespace counts as nothing). It
// autofocuses on arrival, so it must not swallow the way back.
function isEmptyComposer(t) {
  return t instanceof HTMLTextAreaElement && !!t.closest('[data-chat-composer]') && !t.value.trim()
}

// Esc belongs to whatever layer is open: a modal, a menu, or a field being
// typed in (the empty composer excepted). Otherwise it goes back to the board.
function escIsTaken(e) {
  if (e.defaultPrevented) return true
  const t = e.target
  if (t instanceof Element && !isEmptyComposer(t)) {
    if (t.closest('input, textarea, select')) return true
    if (t.isContentEditable || t.closest('[contenteditable]:not([contenteditable="false"])')) return true
  }
  return !!document.querySelector('[aria-modal="true"], [role="menu"]')
}

export default function ChatPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const reducedMotion = useReducedMotion()
  const boards = useBoardStore((s) => s.boards)
  const projects = useProjectsStore((s) => s.projects)
  const conversation = useChatStore((s) => s.conversations[id])
  const messages = useChatStore((s) => s.messages[id]) || []
  const streaming = useChatStore((s) => !!s.streaming[id])
  const addMessage = useChatStore((s) => s.addMessage)
  const sendMessage = useChatStore((s) => s.sendMessage)
  const renameConversation = useChatStore((s) => s.renameConversation)
  const toggleStarred = useChatStore((s) => s.toggleStarred)
  const deleteConversation = useChatStore((s) => s.deleteConversation)
  const setRailGroupBy = useChatStore((s) => s.setRailGroupBy)
  const retryMessage = useChatStore((s) => s.retryMessage)
  const stopStreaming = useChatStore((s) => s.stopStreaming)

  const [menuOpen, setMenuOpen] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const [draft, setDraft] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  // hasConversation is in the deps so a deep-link/refresh to a thread outside
  // the boot cache — where conversations[id] is undefined at mount, before
  // hydrateFromServer() lands — retries ensureMessagesLoaded once the thread
  // appears (false→true). loadedThreads inside ensureMessagesLoaded makes the
  // extra call idempotent, so this never double-fetches.
  const hasConversation = !!conversation
  useEffect(() => {
    useChatStore.getState().ensureMessagesLoaded(id)
    useChatStore.getState().setActiveConversation(id)
    return () => useChatStore.getState().setActiveConversation(null)
  }, [id, hasConversation])

  useEffect(() => {
    const handler = () => navigate('/boards')
    window.addEventListener('kolumn:ai-navigate-board', handler)
    return () => window.removeEventListener('kolumn:ai-navigate-board', handler)
  }, [navigate])

  // Mention resolution + the card rail need every board's cards, not just
  // the active board's (boot only loads the active board) — mirrors the
  // same call in AllBoardsView.jsx.
  useEffect(() => {
    useBoardStore.getState().ensureAllCardsLoaded()
  }, [])

  // Where this chat lives, and the way back to its board (board chats only).
  // Opened from the board's peek (fromRect, then fromBoard once the rect is
  // dropped), the entry behind this one IS backTo: step back to it, so
  // history doesn't grow and the browser's Back does the same thing.
  // Otherwise (a deep link, another way in) push backTo.
  const fromRect = location.state?.fromRect
  const fromBoard = !!(fromRect || location.state?.fromBoard)
  const backToRef = useRef(null)
  const fromBoardRef = useRef(fromBoard)
  useEffect(() => {
    fromBoardRef.current = fromBoard
  }, [fromBoard])
  const goBack = useCallback(() => {
    if (!backToRef.current) return
    markReturningFromChat(id, { explicit: true })
    if (fromBoardRef.current) navigate(-1)
    else navigate(backToRef.current)
  }, [navigate, id])
  const { items: crumbs, backTo } = useMemo(
    () => placeCrumbs(conversation, { boards, projects }, { onBack: goBack, onNavigate: (href) => navigate(href) }),
    [conversation, boards, projects, goBack, navigate],
  )
  useEffect(() => {
    backToRef.current = backTo
  }, [backTo])

  useEffect(() => {
    if (!backTo) return undefined
    const onKey = (e) => {
      if (e.key !== 'Escape' || escIsTaken(e)) return
      goBack()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [backTo, goBack])

  // The board panel plays its shrink back when it mounts on this chat's peek
  // with the return marker set (see chatPlaceCrumbs.js). Opened from the
  // peek, the browser's Back is a way back too, so the marker goes down now,
  // while still on this page: the panel reads it while rendering, before any
  // later listener or cleanup could write it. Esc and the crumb write their
  // own explicit marker in goBack. Any other way in clears a stale one.
  useEffect(() => {
    if (!backTo) return
    if (fromBoard) markReturningFromChat(id)
    else clearReturningFromChat()
  }, [backTo, fromBoard, id])

  // Grow: opened from the board panel's peek, the page starts at the panel's
  // top-left and grows to its own box: one uniform scale (panel width / page
  // width, so text never stretches), a translate, opacity 0.6 → 1; on
  // --dur-expand / --ease-decelerate. The rect is then swapped for fromBoard
  // in history so a refresh or Back/Forward doesn't replay it. Reduced
  // motion: a plain page change.
  const [scope, animate] = useAnimate()
  const grown = useRef(false)
  useLayoutEffect(() => {
    if (!fromRect) {
      grown.current = false // ready for the next open from a panel
      return
    }
    if (!hasConversation || grown.current) return
    grown.current = true
    const el = scope.current
    const box = el?.getBoundingClientRect()
    if (!reducedMotion && box && box.width > 0) {
      animate(
        el,
        {
          x: [fromRect.x - box.x, 0],
          y: [fromRect.y - box.y, 0],
          scale: [fromRect.width / box.width, 1],
          opacity: [0.6, 1],
        },
        { duration: EXPAND_MS / 1000, ease: EASE_DECELERATE },
      )
    }
  }, [fromRect, hasConversation, reducedMotion, animate, scope])
  // A router navigate must wait for useEffect (it is a no-op in layout).
  useEffect(() => {
    if (fromRect && grown.current) {
      navigate(`${location.pathname}${location.search}`, { replace: true, state: { fromBoard: true } })
    }
  }, [fromRect, hasConversation, navigate, location.pathname, location.search])

  const exchanges = useMemo(() => groupExchanges(messages), [messages])
  const firstUserText = useMemo(() => messages.find((m) => m.role === 'user')?.text, [messages])

  // The rail is its own scroll area (wheel over it scrolls just the cards).
  // Mirroring the page scroller's deltas into it keeps the two in sync when
  // the conversation is scrolled: the rail follows until its end, then holds.
  const railRef = useRef(null)
  useEffect(() => {
    const el = railRef.current
    const scroller = el?.closest('main')
    if (!scroller) return
    let last = scroller.scrollTop
    const onScroll = () => {
      const delta = scroller.scrollTop - last
      last = scroller.scrollTop
      el.scrollTop += delta
    }
    scroller.addEventListener('scroll', onScroll, { passive: true })
    return () => scroller.removeEventListener('scroll', onScroll)
  }, [])

  if (!conversation) {
    return (
      <div className="flex h-full items-center justify-center">
        <NotFoundState
          title="This thread is gone"
          body="It may have been deleted on another device."
          actions={[{ label: 'Back to threads', to: '/threads' }]}
        />
      </div>
    )
  }

  const handleSend = (text) => {
    addMessage(id, { role: 'user', text })
    sendMessage(id, text)
  }

  const commitRename = () => {
    renameConversation(id, draft)
    setRenaming(false)
  }

  return (
    <motion.div ref={scope} style={{ transformOrigin: '0 0' }} className="w-full">
      {/* The top bar: where this chat lives; on the right, the way back. */}
      {crumbs.length > 0 && (
        <PageHeader>
          <Breadcrumb items={crumbs} className="flex-1" />
          {backTo && (
            <span className="ml-auto flex shrink-0 items-center gap-1.5 text-caption text-[var(--text-secondary)]">
              <Kbd>Esc</Kbd>
              Back to board
            </span>
          )}
        </PageHeader>
      )}
      <div className="mt-2 grid w-full grid-cols-7 xl:grid-cols-12 lg:mt-4">
        {/* Left column: header, composer, conversation */}
        <div className="col-span-7 flex flex-col">
          {/* Header */}
          <div className="mb-3">
            <div className="mb-2 flex items-start gap-3">
              {renaming ? (
                <input
                  autoFocus
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitRename()
                    if (e.key === 'Escape') setRenaming(false)
                  }}
                  onBlur={commitRename}
                  aria-label="Rename thread"
                  className="mt-0.5 min-w-0 flex-1 border-b border-[var(--border-focus)] bg-transparent font-heading font-[425] text-hero tracking-tight text-[var(--text-primary)] focus:outline-none"
                />
              ) : (
                <h1 className="mt-0.5 min-w-0 font-heading font-[425] text-hero tracking-tight text-[var(--text-primary)] line-clamp-2 break-words">
                  {conversation.title}
                </h1>
              )}
              <div className="ml-auto flex shrink-0 items-center gap-1">
                <Menu
                  open={menuOpen}
                  onOpenChange={setMenuOpen}
                  placement="bottom-end"
                  panelClassName="w-44"
                  panel={
                    <>
                      <Menu.Item
                        icon={<PencilSimple size={16} />}
                        onSelect={() => {
                          setMenuOpen(false)
                          setDraft(conversation.title)
                          setRenaming(true)
                        }}
                      >
                        Rename
                      </Menu.Item>
                      <Menu.Divider />
                      <Menu.Item
                        icon={<Trash size={16} />}
                        destructive
                        onSelect={() => {
                          setMenuOpen(false)
                          setConfirmDelete(true)
                        }}
                      >
                        Delete
                      </Menu.Item>
                    </>
                  }
                >
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Thread options"
                    onClick={() => setMenuOpen((o) => !o)}
                  >
                    <DotsThree size={20} weight="bold" />
                  </Button>
                </Menu>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={conversation.starred ? 'Unstar thread' : 'Star thread'}
                  aria-pressed={!!conversation.starred}
                  onClick={() => toggleStarred(id)}
                >
                  <Star
                    size={18}
                    weight={conversation.starred ? 'fill' : 'regular'}
                    className={conversation.starred ? 'text-[var(--color-honey)]' : ''}
                  />
                </Button>
              </div>
            </div>
            {firstUserText && (
              <p className="text-prose leading-[inherit] text-[var(--text-secondary)] line-clamp-2 break-words">{firstUserText}</p>
            )}
          </div>

          {/* Composer */}
          <div data-chat-composer className="contents">
            <ChatInput onSend={handleSend} onStop={() => stopStreaming(id)} autoFocus docked={false} busy={streaming} />
          </div>

          {/* Conversation — newest exchange first */}
          <div className="mt-6 flex flex-col pb-8">
            {exchanges.map((exchange, i) => (
              <div key={exchange.key} className={i > 0 ? 'mt-5 border-t border-[var(--border-subtle)] pt-5' : ''}>
                {exchange.user && <ChatMessage message={exchange.user} />}
                {exchange.replies.map((msg) => (
                  <ChatMessage
                    key={msg.id}
                    message={msg}
                    busy={i === 0 && streaming}
                    onRetry={msg.error && !msg.error.isLimit ? () => retryMessage(id, msg.id) : undefined}
                  />
                ))}
                {i === 0 && streaming && !exchange.replies.some((r) => r.text) && <TypingIndicator />}
              </div>
            ))}
          </div>
        </div>

        {/* Right rail: mentioned cards. Stacks below the conversation until xl.
            On xl it pins (sticky, self-start so the grid doesn't stretch it)
            and scrolls internally — directly under the pointer, or in sync
            with the conversation via the delta-mirror effect above. */}
        <div
          ref={railRef}
          className="col-span-7 mt-4 xl:col-span-5 xl:mt-0 xl:pl-12 xl:pr-2 xl:sticky xl:top-4 xl:self-start xl:max-h-[calc(100vh-6rem)] xl:overflow-y-auto overscroll-contain subtle-scrollbar"
        >
          <CardRail
            key={id}
            messages={messages}
            groupBy={conversation?.railGroupBy || 'mentioned'}
            onGroupByChange={(mode) => setRailGroupBy(id, mode)}
          />
        </div>

        <Presence value={confirmDelete}>
          {(_, shown) => (
            <ConfirmModal
              open={shown}
              title="Delete thread?"
              message="This permanently removes the thread and its messages."
              onConfirm={() => {
                deleteConversation(id)
                navigate('/threads')
              }}
              onCancel={() => setConfirmDelete(false)}
            />
          )}
        </Presence>
      </div>
    </motion.div>
  )
}
