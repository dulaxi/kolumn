import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Archive, DotsThree, PencilSimple, Plus, PushPin, Trash } from '@phosphor-icons/react'
import { PageHeader } from '../components/layout/headerSlot'
import Breadcrumb from '../components/ui/Breadcrumb'
import Menu from '../components/ui/Menu'
import Skeleton from '../components/ui/Skeleton'
import { Stack } from '../components/ui/Stack'
import NotFoundState from '../components/ui/NotFoundState'
import ChatInput from '../components/chat/ChatInput'
import ChatListItem from '../components/chat/ChatListItem'
import ConfirmModal from '../components/board/ConfirmModal'
import ContextRows from '../components/projects/ContextRows'
import MemberAvatars from '../components/projects/MemberAvatars'
import ProjectBoardCard from '../components/projects/ProjectBoardCard'
import SectionTitle from '../components/projects/SectionTitle'
import { useProjectsStore, PROJECT_NAME_MAX } from '../store/projectsStore'
import { useBoardStore } from '../store/boardStore'
import { useBoardSharingStore } from '../store/boardSharingStore'
import { useChatStore } from '../store/chatStore'
import { useAuthStore } from '../store/authStore'
import { useSettingsStore } from '../store/settingsStore'
import { projectStats } from '../lib/projectStats'
import { chatsInProject } from '../store/chatPlace'
import { chatWhen } from '../lib/chatTime'
import { triggerCreateBoard } from '../utils/createBoardEvent'
import { ROW_ICON_BTN } from '../constants/buttonStyles'
import { PROJECT_TILE } from '../components/projects/projectTileStyles'
import { cn } from '../utils/cn'
import Presence from '../components/ui/presence'

// Main column + rail, shared by the page and its loading skeleton.
const COLUMNS = 'flex flex-col lg:flex-row gap-[var(--gap-xl)]'
const RAIL = 'lg:w-[320px] lg:shrink-0 lg:sticky lg:top-6 lg:self-start'
const BOARD_GRID = 'grid grid-cols-1 sm:grid-cols-2 gap-[var(--gap-sm)]'

// While projects load: the title, the chat box and two board tiles, in
// place (Skeleton waits 500ms, so a fast load shows nothing).
function ProjectPageSkeleton() {
  return (
    <div className="w-full py-6" data-testid="project-skeleton" aria-busy="true">
      <div className={COLUMNS}>
        <Stack gap="lg" className="flex-1 min-w-0">
          <Stack gap="sm">
            <Skeleton variant="line" className="h-6 w-48" />
            <Skeleton variant="line" className="w-72" />
          </Stack>
          <Skeleton className="h-24 rounded-menu" />
          <div className={BOARD_GRID}>
            <Skeleton className="h-25 rounded-2xl" />
            <Skeleton className="h-25 rounded-2xl" />
          </div>
        </Stack>
        <div className={RAIL}>
          <Skeleton variant="line" className="w-36" />
        </div>
      </div>
    </div>
  )
}

export default function ProjectPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const loaded = useProjectsStore((s) => s.loaded)
  const loadError = useProjectsStore((s) => s.loadError)
  const project = useProjectsStore((s) => s.projects[id])
  const renameProject = useProjectsStore((s) => s.renameProject)
  const setProjectInstructions = useProjectsStore((s) => s.setProjectInstructions)
  const archiveProject = useProjectsStore((s) => s.archiveProject)
  const deleteProject = useProjectsStore((s) => s.deleteProject)
  const boards = useBoardStore((s) => s.boards)
  const cards = useBoardStore((s) => s.cards)
  const setActiveBoard = useBoardStore((s) => s.setActiveBoard)
  const boardMembers = useBoardSharingStore((s) => s.boardMembers)
  const conversations = useChatStore((s) => s.conversations)
  const createConversation = useChatStore((s) => s.createConversation)
  const addMessage = useChatStore((s) => s.addMessage)
  const sendMessage = useChatStore((s) => s.sendMessage)
  const userId = useAuthStore((s) => s.user?.id)
  const pins = useSettingsStore((s) => s.pins)
  const togglePin = useSettingsStore((s) => s.togglePin)

  const [menuOpen, setMenuOpen] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const [draft, setDraft] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  // The boot fetch failed: try again on arriving here.
  useEffect(() => {
    if (loadError) useProjectsStore.getState().hydrate()
  }, [loadError])

  // Board numbers need every board's cards, not just the active board's.
  useEffect(() => {
    useBoardStore.getState().ensureAllCardsLoaded()
  }, [])

  const stats = useMemo(
    () => (project ? projectStats(project, boards, cards, boardMembers) : null),
    [project, boards, cards, boardMembers],
  )
  const boardNumbers = useMemo(() => {
    const out = {}
    for (const b of stats?.boards || []) out[b.id] = { done: 0, total: 0, lastEdited: b.updated_at || b.created_at || null }
    for (const c of Object.values(cards)) {
      const n = out[c.board_id]
      if (!n) continue
      n.total += 1
      if (c.completed) n.done += 1
      if (c.updated_at && (!n.lastEdited || c.updated_at > n.lastEdited)) n.lastEdited = c.updated_at
    }
    return out
  }, [stats, cards])
  const chats = useMemo(
    () => chatsInProject(conversations, id, (stats?.boards || []).map((b) => b.id)),
    [conversations, id, stats],
  )

  if (!loaded) return <ProjectPageSkeleton />
  if (!project && loadError) {
    return (
      <NotFoundState
        title="Couldn't load this project"
        body="Check your connection and try again."
        actions={[{ label: 'Back to Projects', to: '/projects' }]}
      />
    )
  }
  if (!project) {
    return (
      <NotFoundState
        title="Project not found"
        body="It may have been deleted, or it isn't shared with you."
        actions={[{ label: 'Back to Projects', to: '/projects' }]}
      />
    )
  }

  const isOwner = project.ownerId === userId
  const pinned = (pins || []).some((p) => p.kind === 'project' && p.id === project.id)

  const handleSubmit = (text) => {
    if (!text) return
    const convId = createConversation('New thread', { projectId: project.id })
    addMessage(convId, { role: 'user', text })
    navigate(`/threads/${convId}`)
    sendMessage(convId, text)
  }

  const startRename = () => {
    setMenuOpen(false)
    setDraft(project.name)
    setRenaming(true)
  }
  const commitRename = () => {
    const next = draft.trim()
    setRenaming(false)
    if (next && next !== project.name) renameProject(project.id, next)
  }

  const openBoard = (boardId) => {
    setActiveBoard(boardId)
    navigate(`/boards?board=${boardId}`)
  }

  // Any viewer can pin (as on ProjectCard); rename, archive and delete stay
  // owner-only (audit DS21).
  const actions = (
    <Menu
      open={menuOpen}
      onOpenChange={setMenuOpen}
      placement="bottom-start"
      portal
      panelClassName="w-44"
      panel={
        <>
          {isOwner && <Menu.Item icon={<PencilSimple size={20} />} onSelect={startRename}>Rename</Menu.Item>}
          <Menu.Item
            icon={<PushPin size={20} weight={pinned ? 'fill' : 'regular'} />}
            onSelect={() => { setMenuOpen(false); togglePin('project', project.id) }}
          >
            {pinned ? 'Unpin' : 'Pin'}
          </Menu.Item>
          {isOwner && (
            <>
              <Menu.Item
                icon={<Archive size={20} />}
                onSelect={() => { setMenuOpen(false); archiveProject(project.id); navigate('/projects') }}
              >
                Archive
              </Menu.Item>
              <Menu.Divider />
              <Menu.Item destructive icon={<Trash size={20} />} onSelect={() => { setMenuOpen(false); setConfirmDelete(true) }}>
                Delete
              </Menu.Item>
            </>
          )}
        </>
      }
    >
      <button
        type="button"
        className={ROW_ICON_BTN}
        aria-label={`Project actions for ${project.name}`}
        onClick={() => setMenuOpen((o) => !o)}
      >
        <DotsThree size={20} />
      </button>
    </Menu>
  )

  return (
    <div className="w-full py-6">
      <PageHeader>
        {/* claude.ai's "Projects / Klay FM ⋯": the ⋯ sits at the crumb. */}
        <Breadcrumb
          items={[
            { label: 'Projects', href: '/projects', onClick: (e) => { e.preventDefault(); navigate('/projects') } },
            { label: project.name },
          ]}
          trailing={actions || undefined}
        />
      </PageHeader>

      <div className={COLUMNS}>
        <Stack gap="lg" className="flex-1 min-w-0">
          <Stack gap="sm">
            {renaming ? (
              // Enter commits and the name never wraps: a one-line field,
              // underlined in focus blue so it reads as editable (ChatPage's
              // rename cue). It only lives while focused: blur commits.
              <input
                autoFocus
                maxLength={PROJECT_NAME_MAX}
                value={draft}
                aria-label="Rename project"
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') { e.preventDefault(); commitRename() }
                  if (e.key === 'Escape') setRenaming(false)
                }}
                onBlur={commitRename}
                className="min-w-0 w-full border-b border-transparent focus:border-[var(--border-focus)] bg-transparent font-heading font-[425] text-page-title tracking-tight text-[var(--text-primary)] focus:outline-none"
              />
            ) : (
              <h1 className="min-w-0 truncate font-heading font-[425] text-page-title tracking-tight text-[var(--text-primary)]">
                {project.name}
              </h1>
            )}
            {stats.memberNames.length > 0 && (
              <div><MemberAvatars names={stats.memberNames} /></div>
            )}
            {project.goal && <p className="text-body text-[var(--text-secondary)]">{project.goal}</p>}
          </Stack>

          <ChatInput onSend={handleSubmit} docked={false} placeholder={`New thread in ${project.name}`} />

          <section aria-label="Boards">
            <SectionTitle>Boards</SectionTitle>
            <div className={BOARD_GRID}>
              {stats.boards.map((b) => (
                <ProjectBoardCard
                  key={b.id}
                  board={b}
                  {...boardNumbers[b.id]}
                  onOpen={() => openBoard(b.id)}
                />
              ))}
              {isOwner && (
                // The board card's tile (PROJECT_TILE), centred. One action,
                // so the button is the tile and draws its own inset ring.
                <button
                  type="button"
                  onClick={() => triggerCreateBoard({ projectId: project.id })}
                  className={cn(PROJECT_TILE, 'min-h-25 flex-row items-center justify-center gap-2 text-body text-[var(--text-primary)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--border-focus)]')}
                >
                  <Plus size={20} />New board
                </button>
              )}
            </div>
          </section>

          {chats.length > 0 && (
            <section aria-label="Threads">
              <SectionTitle>Threads</SectionTitle>
              <ul className="-mx-3">
                {chats.map((c) => (
                  <li key={c.id}>
                    <ChatListItem
                      chat={c}
                      detail={[c.boardId && boards[c.boardId] ? `${boards[c.boardId].name} board` : null, chatWhen(c.updated_at)].filter(Boolean).join(' · ')}
                      to={`/threads/${c.id}`}
                    />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </Stack>

        <Stack as="aside" gap="lg" className={RAIL}>
          <div>
            <SectionTitle description="On top of everything in Every project uses">This project uses</SectionTitle>
            <ContextRows
              scope={{ projectId: project.id }}
              instructions={project.instructions}
              onSaveInstructions={(text) => setProjectInstructions(project.id, text)}
              canEdit={isOwner}
            />
          </div>
        </Stack>
      </div>

      <Presence value={confirmDelete}>
        {(_, shown) => (
          <ConfirmModal
            open={shown}
            title={`Delete ${project.name}?`}
            message="Its boards and threads stay; they just leave the project."
            onCancel={() => setConfirmDelete(false)}
            onConfirm={() => { setConfirmDelete(false); deleteProject(project.id); navigate('/projects') }}
          />
        )}
      </Presence>
    </div>
  )
}
