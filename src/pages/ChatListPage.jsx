import { Fragment, useState, useMemo, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

import { MagnifyingGlass, Plus } from '@phosphor-icons/react'
import { useChatStore } from '../store/chatStore'
import { useBoardStore } from '../store/boardStore'
import { useProjectsStore } from '../store/projectsStore'
import EmptyState from '../components/ui/EmptyState'
import ChatListItem from '../components/chat/ChatListItem'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import Skeleton from '../components/ui/Skeleton'
import { PageHeader } from '../components/layout/headerSlot'
import Tooltip from '../components/ui/Tooltip'
import { chatTimeUnderDay, chatWhen, groupChatsByDay } from '../lib/chatTime'

// The heading over a group of rows: claude.ai's Library day label, 13px /
// 450 secondary (measured 2026-12-13).
const GROUP_LABEL = 'px-3 pb-1 text-footnote font-[450] text-[var(--text-secondary)]'

// Where a chat lives, for its detail line: "Welcome board" or the project.
function usePlaceName() {
  const boards = useBoardStore((s) => s.boards)
  const projects = useProjectsStore((s) => s.projects)
  return (c) => {
    if (c.boardId && boards[c.boardId]) return `${boards[c.boardId].name} board`
    if (c.projectId && projects[c.projectId]) return projects[c.projectId].name
    return null
  }
}

export default function ChatListPage() {
  const navigate = useNavigate()
  const conversations = useChatStore((s) => s.conversations)
  const threadsLoaded = useChatStore((s) => s.threadsLoaded)
  const placeName = usePlaceName()
  const [search, setSearch] = useState('')
  // Search is an icon in the header (Projects' pattern); the field opens
  // under it on demand and stays while it holds a query.
  const [searchOpen, setSearchOpen] = useState(false)
  const searchRef = useRef(null)
  const showSearch = searchOpen || search.trim() !== ''
  useEffect(() => { if (searchOpen) searchRef.current?.focus() }, [searchOpen])
  const closeSearch = () => { setSearch(''); setSearchOpen(false) }

  // Starred chats first under their own heading, then the rest by day.
  const { starred, days, total } = useMemo(() => {
    const q = search.trim().toLowerCase()
    const all = Object.values(conversations)
      .filter((c) => !q || c.title.toLowerCase().includes(q))
      .sort((a, b) => String(b.updated_at || '').localeCompare(String(a.updated_at || '')))
    return {
      starred: all.filter((c) => c.starred),
      days: groupChatsByDay(all.filter((c) => !c.starred)),
      total: all.length,
    }
  }, [conversations, search])
  const loading = !threadsLoaded && Object.keys(conversations).length === 0

  const detail = (c, underDay) => [placeName(c), underDay ? chatTimeUnderDay(c.updated_at) : chatWhen(c.updated_at)].filter(Boolean).join(' · ')
  const groups = [
    ...(starred.length ? [{ key: 'starred', label: 'Starred', items: starred, underDay: false }] : []),
    ...days.map((g) => ({ ...g, underDay: true })),
  ]

  return (
    <div className="w-full py-6">
      {/* Header — desktop: portaled into the 45px bar; mobile: inline here */}
      <PageHeader align="narrow">
        <h1 className="font-heading font-[425] text-page-title tracking-tight text-[var(--text-primary)]">Threads</h1>
        <div className="flex items-center gap-1 shrink-0">
          <Tooltip content="Search">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Search threads"
              aria-pressed={showSearch}
              onClick={() => (showSearch ? closeSearch() : setSearchOpen(true))}
              className={showSearch ? 'bg-[var(--color-mauve-cream)] hover:bg-[var(--color-mauve-cream)]' : undefined}
            >
              <MagnifyingGlass size={20} />
            </Button>
          </Tooltip>
          {/* Phones: the + alone, a 28px square (Projects' rule, 2026-12-13). */}
          <Button size="sm" className="ml-2 max-sm:aspect-square max-sm:px-0" aria-label="New thread" onClick={() => navigate('/dashboard')}>
            <Plus size={20} />
            <span className="max-sm:hidden">New thread</span>
          </Button>
        </div>
      </PageHeader>

      {showSearch && (
        <div className="mb-4 max-w-sm">
          <Input
            ref={searchRef}
            leadingIcon={<MagnifyingGlass size={16} />}
            placeholder="Search threads"
            aria-label="Search threads field"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Escape') closeSearch() }}
          />
        </div>
      )}

      {loading ? (
        <div data-testid="chat-list-skeleton" className="flex flex-col">
          <Skeleton variant="line" className="w-16 mt-2 mb-3" />
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="h-16 flex flex-col justify-center gap-[var(--gap-xs)]">
              <Skeleton variant="line" className={i % 2 ? 'w-2/5' : 'w-3/5'} />
              <Skeleton variant="line" className="w-24" />
            </div>
          ))}
        </div>
      ) : total > 0 ? (
        // claude.ai's Library: see ChatRow.
        <div className="flex flex-col -mx-3">
          {groups.map((g, i) => (
            <Fragment key={g.key}>
              <h2 className={`${GROUP_LABEL} ${i === 0 ? 'pt-2' : 'pt-6'}`}>{g.label}</h2>
              {g.items.map((c) => (
                <ChatListItem key={c.id} chat={c} detail={detail(c, g.underDay)} to={`/threads/${c.id}`} />
              ))}
            </Fragment>
          ))}
        </div>
      ) : search.trim() ? (
        <EmptyState icon={MagnifyingGlass} title="No matching threads" />
      ) : (
        <EmptyState
          klay="converse"
          klayLabel="Klay having a conversation"
          title="Looking to start a thread?"
          body="Ask questions about your boards, get summaries, or work through your project with Claude."
          action={<Button onClick={() => navigate('/dashboard')}><Plus size={20} />New thread</Button>}
        />
      )}
    </div>
  )
}
