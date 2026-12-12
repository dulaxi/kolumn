import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { format } from 'date-fns'
import { Archive, DotsThree, PencilSimple, Plus, PushPin, Trash } from '@phosphor-icons/react'
import { PageHeader } from '../components/layout/headerSlot'
import Avatar from '../components/ui/Avatar'
import Breadcrumb from '../components/ui/Breadcrumb'
import Button from '../components/ui/Button'
import Menu from '../components/ui/Menu'
import Textarea from '../components/ui/Textarea'
import NotFoundState from '../components/ui/NotFoundState'
import ChatInput from '../components/chat/ChatInput'
import ConfirmModal from '../components/board/ConfirmModal'
import ContextRows from '../components/projects/ContextRows'
import ProjectBoardCard from '../components/projects/ProjectBoardCard'
import { useProjectsStore, PROJECT_NAME_MAX } from '../store/projectsStore'
import { useBoardStore } from '../store/boardStore'
import { useBoardSharingStore } from '../store/boardSharingStore'
import { useChatStore } from '../store/chatStore'
import { useAuthStore } from '../store/authStore'
import { useSettingsStore } from '../store/settingsStore'
import { projectStats } from '../lib/projectStats'
import { chatsForProject } from '../store/chatPlace'
import { triggerCreateBoard } from '../utils/createBoardEvent'

function SectionTitle({ children }) {
  return (
    <div className="flex items-center h-8 mb-2">
      <h2 className="text-body font-[520] text-[var(--text-primary)]">{children}</h2>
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
  const chats = useMemo(() => chatsForProject(conversations, id), [conversations, id])

  if (!loaded) return null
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
    const convId = createConversation('New chat', { projectId: project.id })
    addMessage(convId, { role: 'user', text })
    navigate(`/chat/${convId}`)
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

  return (
    <div className="w-full py-6">
      <PageHeader>
        <Breadcrumb
          items={[
            { label: 'Projects', href: '/projects', onClick: (e) => { e.preventDefault(); navigate('/projects') } },
            { label: project.name },
          ]}
        />
      </PageHeader>

      <div className="flex flex-col lg:flex-row gap-10">
        <div className="flex-1 min-w-0 flex flex-col gap-8">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              {renaming ? (
                <Textarea
                  variant="bare"
                  autoFocus
                  rows={1}
                  maxLength={PROJECT_NAME_MAX}
                  value={draft}
                  aria-label="Rename project"
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') { e.preventDefault(); commitRename() }
                    if (e.key === 'Escape') setRenaming(false)
                  }}
                  onBlur={commitRename}
                  className="min-w-0 flex-1 font-heading font-[425] text-page-title tracking-tight"
                />
              ) : (
                <h1 className="min-w-0 truncate font-heading font-[425] text-page-title tracking-tight text-[var(--text-primary)]">
                  {project.name}
                </h1>
              )}
              {isOwner && !renaming && (
                <Menu
                  open={menuOpen}
                  onOpenChange={setMenuOpen}
                  placement="bottom-start"
                  panelClassName="w-44"
                  panel={
                    <>
                      <Menu.Item icon={<PencilSimple size={20} />} onSelect={startRename}>Rename</Menu.Item>
                      <Menu.Item
                        icon={<PushPin size={20} weight={pinned ? 'fill' : 'regular'} />}
                        onSelect={() => { setMenuOpen(false); togglePin('project', project.id) }}
                      >
                        {pinned ? 'Unpin' : 'Pin'}
                      </Menu.Item>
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
                  }
                >
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Project actions for ${project.name}`}
                    onClick={() => setMenuOpen((o) => !o)}
                  >
                    <DotsThree size={20} />
                  </Button>
                </Menu>
              )}
            </div>
            {stats.memberNames.length > 0 && (
              <span className="flex -space-x-1.5">
                {stats.memberNames.map((n) => <Avatar key={n} name={n} size="sm" ringed />)}
              </span>
            )}
            {project.goal && <p className="text-body text-[var(--text-secondary)]">{project.goal}</p>}
          </div>

          <ChatInput onSend={handleSubmit} docked={false} placeholder={`New chat in ${project.name}`} />

          <section aria-label="Boards">
            <SectionTitle>Boards</SectionTitle>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {stats.boards.map((b) => (
                <ProjectBoardCard
                  key={b.id}
                  board={b}
                  {...boardNumbers[b.id]}
                  onOpen={() => openBoard(b.id)}
                />
              ))}
              {isOwner && (
                <button
                  type="button"
                  onClick={() => triggerCreateBoard({ projectId: project.id })}
                  className="min-h-25 rounded-2xl border border-dashed border-[var(--border-default)] flex items-center justify-center gap-1.5 text-body text-[var(--text-primary)] hover:bg-[var(--fill-ghost-hover)] transition-colors"
                >
                  <Plus size={16} />New board
                </button>
              )}
            </div>
          </section>

          {chats.length > 0 && (
            <section aria-label="Chats">
              <SectionTitle>Chats</SectionTitle>
              <ul className="-mx-3">
                {chats.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => navigate(`/chat/${c.id}`)}
                      className="w-full h-10 px-3 flex items-center justify-between gap-3 rounded-lg text-left hover:bg-[var(--fill-ghost-hover)] transition-colors"
                    >
                      <span className="min-w-0 truncate text-body text-[var(--text-primary)]">{c.title}</span>
                      <span className="shrink-0 text-caption text-[var(--text-secondary)]">
                        {c.updated_at ? format(new Date(c.updated_at), 'MMM d') : ''}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="flex flex-col gap-8 lg:w-[320px] lg:shrink-0 lg:sticky lg:top-6 lg:self-start">
          <div>
            <SectionTitle>This project uses</SectionTitle>
            <p className="-mt-1.5 mb-2 text-caption text-[var(--text-secondary)]">On top of everything in Every project uses</p>
            <ContextRows
              scope={{ projectId: project.id }}
              instructions={project.instructions}
              onSaveInstructions={(text) => setProjectInstructions(project.id, text)}
              canEdit={isOwner}
            />
          </div>
        </aside>
      </div>

      {confirmDelete && (
        <ConfirmModal
          title={`Delete ${project.name}?`}
          message="Its boards and chats stay; they just leave the project."
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() => { setConfirmDelete(false); deleteProject(project.id); navigate('/projects') }}
        />
      )}
    </div>
  )
}
