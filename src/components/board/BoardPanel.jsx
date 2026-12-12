import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { Link, useLocation, useNavigate, useNavigationType, useSearchParams } from 'react-router-dom'
import { format } from 'date-fns'
import { motion } from 'motion/react'
import { ArrowSquareOut, FolderSimple, Plus, X } from '@phosphor-icons/react'
import Button from '../ui/Button'
import Tooltip from '../ui/Tooltip'
import ContextRows from '../projects/ContextRows'
import BoardChatPeek from './BoardChatPeek'
import { useBoardStore } from '../../store/boardStore'
import { useProjectsStore } from '../../store/projectsStore'
import { useChatStore } from '../../store/chatStore'
import { useAuthStore } from '../../store/authStore'
import { chatsForBoard } from '../../store/chatPlace'
import { fetchContextFiles, subscribeContextFiles, contextFilesVersion } from '../../lib/contextFiles'
import useReducedMotion from '../../hooks/useReducedMotion'
import { readReturningFromChat, clearReturningFromChat } from '../../lib/chatPlaceCrumbs'
import { EXPAND_MS, EASE_DECELERATE } from '../../constants/motion'

// Back from the chat page, the panel settles in from a touch larger: the
// page shrinking back into it (the reverse of the chat page's grow).
const SHRINK_FROM_SCALE = 1.04
const SHRINK_IN = {
  initial: { opacity: 0, scale: SHRINK_FROM_SCALE },
  animate: { opacity: 1, scale: 1 },
  transition: { duration: EXPAND_MS / 1000, ease: EASE_DECELERATE },
}

const HAIRLINE = 'shadow-[inset_0_-1px_0_var(--border-default)]'

// Floats over the board's right edge, from the board's top to 6px above the
// docked board composer (composer/BoardComposer, in flow under the board).
// The composer grows with its text, so BoardView publishes its block's live
// height on the board area as --composer-h. Until it lands, the fallbacks
// keep the panel's earlier fixed ends (bottom-26 / lg:bottom-28).
const SHELL =
  'absolute right-4 top-0 bottom-[calc(var(--composer-h,98px)+6px)] lg:bottom-[calc(var(--composer-h,106px)+6px)] ' +
  'z-30 w-[340px] max-w-[calc(100%-2rem)] rounded-2xl ' +
  'bg-[var(--surface-popover)] border border-[var(--border-default)] shadow-[var(--shadow-overlay)]'

function SectionTitle({ children, action }) {
  return (
    <div className="flex items-center justify-between h-8 mb-2">
      <h2 className="text-body font-[520] text-[var(--text-primary)]">{children}</h2>
      {action}
    </div>
  )
}

// "Also uses the project's instructions and 3 files." Empty clauses drop out;
// with neither, there is no sentence.
function projectUsesLine(project, fileCount) {
  const clauses = []
  if (project.instructions?.trim()) clauses.push('instructions')
  if (fileCount > 0) clauses.push(`${fileCount} ${fileCount === 1 ? 'file' : 'files'}`)
  return clauses.length ? `Also uses the project’s ${clauses.join(' and ')}.` : null
}

// The board's own details: what it uses (instructions, files, its project)
// and the chats that live on it. `?chat=<id>` swaps the list for a read-only
// peek of that chat; opening a peek is a history push so Back closes it.
export default function BoardPanel({ boardId, onClose }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const peekId = searchParams.get('chat')

  const board = useBoardStore((s) => s.boards[boardId])
  const setBoardInstructions = useBoardStore((s) => s.setBoardInstructions)
  const project = useProjectsStore((s) => (board?.project_id ? s.projects[board.project_id] : null))
  const conversations = useChatStore((s) => s.conversations)
  const createConversation = useChatStore((s) => s.createConversation)
  const userId = useAuthStore((s) => s.user?.id)
  const chats = useMemo(() => chatsForBoard(conversations, boardId), [conversations, boardId])

  const projectId = project?.id
  // { projectId, count }: a count fetched for another project reads as 0.
  const [projectFileCount, setProjectFileCount] = useState(null)
  const projectFiles = projectId && projectFileCount?.projectId === projectId ? projectFileCount.count : 0
  const projectFilesVersion = useSyncExternalStore(
    subscribeContextFiles,
    () => (projectId ? contextFilesVersion({ projectId }) : 0),
  )
  useEffect(() => {
    if (!projectId) return undefined
    let live = true
    fetchContextFiles({ projectId }).then((res) => {
      if (live) setProjectFileCount({ projectId, count: res?.ok ? res.data.length : 0 })
    })
    return () => { live = false }
  }, [projectId, projectFilesVersion])

  // Back from the chat page: it left a marker naming its thread (see
  // chatPlaceCrumbs.js). Mounting on that thread's peek, play the shrink once
  // if the marker is explicit (Esc, the crumb) or this is a POP (the
  // browser's Back), never under reduced motion. Read in the initializer
  // (pure, so StrictMode's double call agrees); the mount effect always
  // clears it, played or not, so it never replays.
  const reducedMotion = useReducedMotion()
  const navigationType = useNavigationType()
  const [shrinkIn, setShrinkIn] = useState(() => {
    if (reducedMotion || !peekId) return false
    const returning = readReturningFromChat()
    return returning?.threadId === peekId && (!!returning.explicit || navigationType === 'POP')
  })
  useEffect(() => {
    clearReturningFromChat()
  }, [])
  const entry = shrinkIn ? { ...SHRINK_IN, onAnimationComplete: () => setShrinkIn(false) } : {}

  if (!board) return null

  const openPeek = (id) => {
    const next = new URLSearchParams(searchParams)
    next.set('chat', id)
    setSearchParams(next, { state: { peek: true } })
  }
  const closePeek = () => {
    // Came here by the push above: step back so history stays clean.
    if (location.state?.peek) { navigate(-1); return }
    const next = new URLSearchParams(searchParams)
    next.delete('chat')
    setSearchParams(next, { replace: true })
  }
  const openChat = (id, rect) => {
    navigate(`/chat/${id}`, {
      state: rect ? { fromRect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height } } : undefined,
    })
  }
  const newChat = () => {
    const id = createConversation('New chat', { boardId })
    navigate(`/chat/${id}`)
  }

  // Boards UPDATE is owner-only in RLS, so only the owner edits its context.
  const canEdit = !!userId && board.owner_id === userId
  // A ?chat= that isn't one of this board's chats is ignored: show the list.
  const peekable = !!peekId && conversations[peekId]?.boardId === boardId

  if (peekable) {
    return (
      <motion.aside {...entry} aria-label="Board details" className={`${SHELL} flex flex-col overflow-hidden`}>
        <BoardChatPeek
          threadId={peekId}
          onBack={closePeek}
          onOpen={(rect) => openChat(peekId, rect)}
          onClose={onClose}
        />
      </motion.aside>
    )
  }

  const usesLine = project ? projectUsesLine(project, projectFiles) : null

  return (
    <motion.aside {...entry} aria-label="Board details" className={`${SHELL} overflow-y-auto subtle-scrollbar p-4 flex flex-col gap-6`}>
      <section aria-label="This board uses">
        <SectionTitle
          action={
            <Tooltip content="Close">
              <Button variant="ghost" size="icon-sm" aria-label="Close" onClick={onClose}>
                <X size={20} />
              </Button>
            </Tooltip>
          }
        >
          This board uses
        </SectionTitle>
        {project && (
          <div className={`pb-3 mb-1 ${HAIRLINE}`}>
            <Link
              to={`/projects/${project.id}`}
              className="inline-flex items-center gap-2 h-7 text-body text-[var(--text-primary)] hover:underline"
            >
              <FolderSimple size={16} />
              Part of {project.name}
              <ArrowSquareOut size={16} />
            </Link>
            {usesLine && <p className="pl-6 text-caption text-[var(--text-secondary)]">{usesLine}</p>}
          </div>
        )}
        <ContextRows
          scope={{ boardId }}
          instructions={board.instructions || ''}
          onSaveInstructions={(text) => setBoardInstructions(boardId, text)}
          canEdit={canEdit}
        />
      </section>

      <section aria-label="Chats">
        <SectionTitle
          action={
            <Button variant="ghost" size="sm" onClick={newChat}>
              <Plus size={20} />
              New chat
            </Button>
          }
        >
          Chats
        </SectionTitle>
        {chats.length > 0 && (
          <ul className="-mx-2 flex flex-col gap-px">
            {chats.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => openPeek(c.id)}
                  aria-current={peekable && c.id === peekId ? 'true' : undefined}
                  className={`w-full h-9 px-2 flex items-center gap-3 rounded-lg text-left transition-colors ${
                    peekable && c.id === peekId ? 'bg-[var(--color-mauve-cream)]' : 'hover:bg-[var(--fill-ghost-hover)]'
                  }`}
                >
                  <span className="flex-1 min-w-0 truncate text-body text-[var(--text-primary)]">{c.title}</span>
                  <span className="shrink-0 text-caption text-[var(--text-secondary)]">
                    {c.updated_at ? format(new Date(c.updated_at), 'MMM d') : ''}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </motion.aside>
  )
}
