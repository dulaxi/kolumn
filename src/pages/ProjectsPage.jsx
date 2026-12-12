import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Archive, CaretDown, FolderSimple, MagnifyingGlass, Plus } from '@phosphor-icons/react'
import { PageHeader } from '../components/layout/headerSlot'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import Menu from '../components/ui/Menu'
import EmptyState from '../components/ui/EmptyState'
import ProjectCard from '../components/projects/ProjectCard'
import ContextRows from '../components/projects/ContextRows'
import CreateProjectModal from '../components/projects/CreateProjectModal'
import { useProjectsStore } from '../store/projectsStore'
import { useBoardStore } from '../store/boardStore'
import { useBoardSharingStore } from '../store/boardSharingStore'
import { useAuthStore } from '../store/authStore'
import { useSettingsStore } from '../store/settingsStore'
import { filterProjects, projectStats } from '../lib/projectStats'

const VIEWS = [
  { value: 'all', label: 'All projects' },
  { value: 'yours', label: 'Yours' },
  { value: 'shared', label: 'Shared with you' },
]
const VIEW_LABEL = { all: 'All projects', yours: 'Yours', shared: 'Shared with you', archived: 'Archived' }

function SectionTitle({ children }) {
  return (
    <div className="flex items-center h-8 mb-2">
      <h2 className="text-body font-[520] text-[var(--text-primary)]">{children}</h2>
    </div>
  )
}

const byRecent = (a, b) => (b.stats.lastEdited || '').localeCompare(a.stats.lastEdited || '')

export default function ProjectsPage() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const requested = params.get('view')
  const view = VIEW_LABEL[requested] ? requested : 'all'

  const projectsMap = useProjectsStore((s) => s.projects)
  const archiveProject = useProjectsStore((s) => s.archiveProject)
  const unarchiveProject = useProjectsStore((s) => s.unarchiveProject)
  const deleteProject = useProjectsStore((s) => s.deleteProject)
  const boards = useBoardStore((s) => s.boards)
  const cards = useBoardStore((s) => s.cards)
  const boardMembers = useBoardSharingStore((s) => s.boardMembers)
  const userId = useAuthStore((s) => s.user?.id)
  const profile = useAuthStore((s) => s.profile)
  const setProjectInstructions = useAuthStore((s) => s.setProjectInstructions)
  const pins = useSettingsStore((s) => s.pins)
  const togglePin = useSettingsStore((s) => s.togglePin)

  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [createOpen, setCreateOpen] = useState(false)

  // Card stats need every board's cards, not just the active board's.
  useEffect(() => {
    useBoardStore.getState().ensureAllCardsLoaded()
  }, [])

  const all = useMemo(() => Object.values(projectsMap), [projectsMap])
  const counts = useMemo(() => ({
    all: filterProjects(all, 'all', userId).length,
    yours: filterProjects(all, 'yours', userId).length,
    shared: filterProjects(all, 'shared', userId).length,
    archived: filterProjects(all, 'archived', userId).length,
  }), [all, userId])

  const needle = query.trim().toLowerCase()
  const withStats = useMemo(
    () => filterProjects(all, view, userId)
      .filter((p) => !needle || p.name.toLowerCase().includes(needle))
      .map((p) => ({ project: p, stats: projectStats(p, boards, cards, boardMembers) })),
    [all, view, userId, needle, boards, cards, boardMembers],
  )

  const { pinned, recent } = useMemo(() => {
    const byId = new Map(withStats.map((x) => [x.project.id, x]))
    const pinnedItems = (pins || [])
      .filter((p) => p.kind === 'project' && byId.has(p.id))
      .map((p) => byId.get(p.id))
    const pinnedIds = new Set(pinnedItems.map((x) => x.project.id))
    return {
      pinned: pinnedItems,
      recent: withStats.filter((x) => !pinnedIds.has(x.project.id)).sort(byRecent),
    }
  }, [withStats, pins])

  const setView = (v) => {
    setMenuOpen(false)
    const next = new URLSearchParams(params)
    if (v === 'all') next.delete('view')
    else next.set('view', v)
    setParams(next)
  }

  const pinnedIds = new Set((pins || []).filter((p) => p.kind === 'project').map((p) => p.id))
  const card = ({ project, stats }) => (
    <ProjectCard
      key={project.id}
      project={project}
      stats={stats}
      pinned={pinnedIds.has(project.id)}
      canEdit={project.ownerId === userId}
      onOpen={() => navigate(`/projects/${project.id}`)}
      onTogglePin={() => togglePin('project', project.id)}
      onArchive={() => archiveProject(project.id)}
      onUnarchive={() => unarchiveProject(project.id)}
      onDelete={() => deleteProject(project.id)}
    />
  )
  const grid = (items) => <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{items.map(card)}</div>

  const openCreate = () => setCreateOpen(true)
  const empty = withStats.length === 0

  return (
    <div className="w-full py-6">
      <PageHeader>
        <h1 className="font-heading font-[425] text-page-title tracking-tight text-[var(--text-primary)]">Projects</h1>
        <div className="flex items-center gap-1">
          <Menu
            open={menuOpen}
            onOpenChange={setMenuOpen}
            placement="bottom-end"
            panelClassName="w-52"
            panel={
              <>
                {VIEWS.map((v) => (
                  <Menu.Item key={v.value} selected={view === v.value} onSelect={() => setView(v.value)} shortcut={String(counts[v.value])}>
                    {v.label}
                  </Menu.Item>
                ))}
                <Menu.Divider />
                <Menu.Item icon={<Archive size={20} />} selected={view === 'archived'} onSelect={() => setView('archived')} shortcut={String(counts.archived)}>
                  Archived
                </Menu.Item>
              </>
            }
          >
            <Button variant="ghost" size="sm" onClick={() => setMenuOpen((o) => !o)}>
              {VIEW_LABEL[view]}<CaretDown size={16} />
            </Button>
          </Menu>
          <Button variant="ghost" size="icon-sm" aria-label="Search projects" onClick={() => setSearchOpen((o) => !o)}>
            <MagnifyingGlass size={20} />
          </Button>
          <Button size="sm" onClick={openCreate}><Plus size={16} />New project</Button>
        </div>
      </PageHeader>

      {searchOpen && (
        <div className="mb-4 max-w-sm">
          <Input
            autoFocus
            leadingIcon={<MagnifyingGlass size={16} />}
            placeholder="Search projects"
            aria-label="Search projects field"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-10">
        <div className="flex-1 min-w-0">
          {empty ? (
            needle ? (
              <EmptyState icon={MagnifyingGlass} title="No matching projects" />
            ) : view === 'shared' ? (
              <EmptyState icon={FolderSimple} title="Nothing shared with you yet" />
            ) : view === 'archived' ? (
              <EmptyState icon={Archive} title="No archived projects" />
            ) : (
              <EmptyState
                klay="folder"
                klayLabel="Klay filling a project folder"
                title="No projects yet"
                body="Boards, chats and the context they share."
                action={<Button onClick={openCreate}><Plus size={16} />New project</Button>}
              />
            )
          ) : view === 'archived' ? (
            grid([...withStats].sort(byRecent))
          ) : (
            <>
              {pinned.length > 0 && (
                <section aria-label="Pinned" className="mb-8">
                  <SectionTitle>Pinned</SectionTitle>
                  {grid(pinned)}
                </section>
              )}
              {recent.length > 0 && (
                <section aria-label="Recent">
                  <SectionTitle>Recent</SectionTitle>
                  {grid(recent)}
                </section>
              )}
            </>
          )}
        </div>
        <aside className="flex flex-col gap-8 lg:w-[320px] lg:shrink-0 lg:sticky lg:top-6 lg:self-start">
          <div>
            <SectionTitle>Every project uses</SectionTitle>
            <p className="-mt-1.5 mb-2 text-caption text-[var(--text-secondary)]">Set once. A project can add its own.</p>
            <ContextRows
              scope={{}}
              instructions={profile?.project_instructions}
              onSaveInstructions={setProjectInstructions}
              canEdit
            />
          </div>
        </aside>
      </div>
      <CreateProjectModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={() => setCreateOpen(false)}
      />
    </div>
  )
}
