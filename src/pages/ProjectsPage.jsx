import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Archive, CaretDown, FolderSimple, MagnifyingGlass, Plus } from '@phosphor-icons/react'
import { PageHeader } from '../components/layout/headerSlot'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import Menu from '../components/ui/Menu'
import Tooltip from '../components/ui/Tooltip'
import EmptyState from '../components/ui/EmptyState'
import Skeleton from '../components/ui/Skeleton'
import { Stack } from '../components/ui/Stack'
import SectionTitle from '../components/projects/SectionTitle'
import ProjectCard from '../components/projects/ProjectCard'
import ContextRows from '../components/projects/ContextRows'
import CreateProjectModal from '../components/projects/CreateProjectModal'
import { useProjectsStore } from '../store/projectsStore'
import { useBoardStore } from '../store/boardStore'
import { useBoardSharingStore } from '../store/boardSharingStore'
import { useAuthStore } from '../store/authStore'
import { useSettingsStore } from '../store/settingsStore'
import { filterProjects, projectStats } from '../lib/projectStats'
import { TOOLBAR_BTN, TOOLBAR_BTN_FILL } from '../constants/buttonStyles'

const VIEWS = [
  { value: 'all', label: 'All projects' },
  { value: 'yours', label: 'Yours' },
  { value: 'shared', label: 'Shared with you' },
]
const VIEW_LABEL = { all: 'All projects', yours: 'Yours', shared: 'Shared with you', archived: 'Archived' }

// Two tiles in ProjectCard's shape (150px, 16px corners) while the projects
// load, so the page never flashes "No projects yet" (audit DS2). Skeleton
// waits 500ms, so a fast load shows nothing. Outside Archived the loaded page
// opens with a SectionTitle ("Recent"), so the skeleton holds its 28px row
// and mb-2 too: the tiles don't jump when the real ones arrive.
function ProjectsGridSkeleton({ heading = true }) {
  return (
    <div data-testid="projects-skeleton" aria-busy="true">
      {heading && (
        <div className="mb-2 h-control flex items-center">
          <Skeleton variant="line" width={64} />
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-[var(--gap-sm)]">
        <Skeleton className="h-37.5 rounded-2xl" />
        <Skeleton className="h-37.5 rounded-2xl" />
      </div>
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
  const loaded = useProjectsStore((s) => s.loaded)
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
  // Search is an icon in the header; the field opens under it and stays open
  // while it holds a query (DESIGN.md §4 Page headers, as on Chats), so a
  // filter is never applied out of sight.
  const searchRef = useRef(null)
  const showSearch = searchOpen || query.trim() !== ''
  useEffect(() => { if (searchOpen) searchRef.current?.focus() }, [searchOpen])
  const closeSearch = () => { setQuery(''); setSearchOpen(false) }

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
  const grid = (items) => <div className="grid grid-cols-1 sm:grid-cols-2 gap-[var(--gap-sm)]">{items.map(card)}</div>

  const openCreate = () => setCreateOpen(true)
  const empty = withStats.length === 0

  return (
    <div className="w-full py-6">
      <PageHeader>
        <h1 className="font-heading font-[425] text-page-title tracking-tight text-[var(--text-primary)]">Projects</h1>
        <div className="flex items-center gap-1">
          {/* FilterPill's trigger (the soft-filled dropdown pill, caret turning
              on --dur-toggle) on a Menu, so picking a view closes it. */}
          <Menu
            open={menuOpen}
            onOpenChange={setMenuOpen}
            placement="bottom-end"
            panelClassName="w-52"
            panel={
              <>
                {VIEWS.map((v) => (
                  <Menu.Item key={v.value} selected={view === v.value} onSelect={() => setView(v.value)} value={String(counts[v.value])}>
                    {v.label}
                  </Menu.Item>
                ))}
                <Menu.Divider />
                <Menu.Item icon={<Archive size={20} />} selected={view === 'archived'} onSelect={() => setView('archived')} value={String(counts.archived)}>
                  Archived
                </Menu.Item>
              </>
            }
          >
            <button type="button" onClick={() => setMenuOpen((o) => !o)} className={`${TOOLBAR_BTN} ${TOOLBAR_BTN_FILL} whitespace-nowrap`}>
              {VIEW_LABEL[view]}
              <CaretDown size={16} className={`opacity-60 transition-transform duration-[var(--dur-toggle)] ${menuOpen ? 'rotate-180' : ''}`} />
            </button>
          </Menu>
          <Tooltip content="Search">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Search projects"
              aria-pressed={showSearch}
              onClick={() => (showSearch ? closeSearch() : setSearchOpen(true))}
              className={showSearch ? 'bg-[var(--color-mauve-cream)] hover:bg-[var(--color-mauve-cream)]' : undefined}
            >
              <MagnifyingGlass size={20} />
            </Button>
          </Tooltip>
          {/* Phones: the row is one line (owner pick A, 2026-12-13). "New
              project" would wrap inside its button below 640px, so there it
              is the + alone, a 28px square, named for screen readers. */}
          <Button size="sm" className="ml-2 max-sm:aspect-square max-sm:px-0" aria-label="New project" onClick={openCreate}>
            <Plus size={20} />
            <span className="max-sm:hidden">New project</span>
          </Button>
        </div>
      </PageHeader>

      {showSearch && (
        <div className="mb-4 max-w-sm">
          <Input
            ref={searchRef}
            leadingIcon={<MagnifyingGlass size={16} />}
            placeholder="Search projects"
            aria-label="Search projects field"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Escape') closeSearch() }}
          />
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-[var(--gap-xl)]">
        <div className="flex-1 min-w-0">
          {!loaded ? (
            <ProjectsGridSkeleton heading={view !== 'archived'} />
          ) : empty ? (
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
                body="Boards, threads and the context they share."
                action={<Button onClick={openCreate}><Plus size={20} />New project</Button>}
              />
            )
          ) : view === 'archived' ? (
            grid([...withStats].sort(byRecent))
          ) : (
            <Stack gap="lg">
              {pinned.length > 0 && (
                <section aria-label="Pinned">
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
            </Stack>
          )}
        </div>
        <Stack as="aside" gap="lg" className="lg:w-[320px] lg:shrink-0 lg:sticky lg:top-6 lg:self-start">
          <div>
            <SectionTitle description="Set once. A project can add its own.">Every project uses</SectionTitle>
            <ContextRows
              scope={{}}
              instructions={profile?.project_instructions}
              onSaveInstructions={setProjectInstructions}
              canEdit
            />
          </div>
        </Stack>
      </div>
      <CreateProjectModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={() => setCreateOpen(false)}
      />
    </div>
  )
}
