import { describe, test, expect, vi, beforeEach } from 'vitest'
import { useProjectsStore, PROJECT_NAME_MAX } from '../store/projectsStore'
import { useAuthStore } from '../store/authStore'
import { useBoardStore } from '../store/boardStore'
import { emitStoreEvent } from '../store/storeEvents'
import * as projectSync from '../lib/projectSync'
import { showToast } from '../utils/toast'

vi.mock('../lib/projectSync', () => ({
  fetchProjects: vi.fn(),
  insertProject: vi.fn(),
  updateProject: vi.fn(),
  deleteProject: vi.fn(),
  projectToRow: vi.fn((p) => ({ id: p.id, name: p.name })),
}))
vi.mock('../lib/supabase', () => ({ supabase: { from: vi.fn() } }))
vi.mock('../utils/toast', () => ({
  showToast: { error: vi.fn(), success: vi.fn() },
}))

const seed = {
  id: 'p1', ownerId: 'u1', name: 'Launch', goal: '', instructions: '',
  archivedAt: null, created_at: '1', updated_at: '1',
}

beforeEach(() => {
  vi.clearAllMocks()
  useAuthStore.setState({ user: { id: 'u1' } })
  useProjectsStore.setState({ projects: { p1: seed }, loaded: true })
})

describe('createProject', () => {
  test('puts the project in the store before the insert resolves', () => {
    projectSync.insertProject.mockReturnValue(new Promise(() => {}))
    useProjectsStore.getState().createProject({ name: 'New', goal: 'g' })
    const p = Object.values(useProjectsStore.getState().projects).find((x) => x.name === 'New')
    expect(p).toMatchObject({ name: 'New', goal: 'g', ownerId: 'u1', archivedAt: null })
    expect(projectSync.insertProject).toHaveBeenCalledTimes(1)
  })

  test('resolves to the id once the insert succeeds', async () => {
    projectSync.insertProject.mockResolvedValue({ ok: true })
    const id = await useProjectsStore.getState().createProject({ name: 'New' })
    expect(typeof id).toBe('string')
    expect(useProjectsStore.getState().projects[id]).toBeDefined()
  })

  test('a failed insert removes it again, shows an error toast and resolves null', async () => {
    projectSync.insertProject.mockResolvedValue({ ok: false, error: {} })
    const id = await useProjectsStore.getState().createProject({ name: 'New' })
    expect(id).toBeNull()
    expect(showToast.error).toHaveBeenCalledWith('Failed to create project')
    expect(Object.values(useProjectsStore.getState().projects).find((x) => x.name === 'New')).toBeUndefined()
    expect(useProjectsStore.getState().projects.p1).toBeDefined()
  })
})

describe('mutations', () => {
  test('archiveProject sets archivedAt to an ISO string and writes archived_at', async () => {
    projectSync.updateProject.mockResolvedValue({ ok: true })
    await useProjectsStore.getState().archiveProject('p1')
    const at = useProjectsStore.getState().projects.p1.archivedAt
    expect(new Date(at).toISOString()).toBe(at)
    expect(projectSync.updateProject).toHaveBeenCalledWith('p1', { archived_at: at })
  })

  test('unarchiveProject clears archivedAt', async () => {
    projectSync.updateProject.mockResolvedValue({ ok: true })
    useProjectsStore.setState({ projects: { p1: { ...seed, archivedAt: 'x' } } })
    await useProjectsStore.getState().unarchiveProject('p1')
    expect(useProjectsStore.getState().projects.p1.archivedAt).toBeNull()
  })

  test('a failed rename rolls back and toasts', async () => {
    projectSync.updateProject.mockResolvedValue({ ok: false, error: {} })
    const p = useProjectsStore.getState().renameProject('p1', 'Renamed')
    expect(useProjectsStore.getState().projects.p1.name).toBe('Renamed')
    await p
    expect(useProjectsStore.getState().projects.p1.name).toBe('Launch')
    expect(showToast.error).toHaveBeenCalled()
  })

  // Audit B13: the rollback restores only the failed call's fields.
  test('a failed rename leaves an instructions edit made meanwhile', async () => {
    let fail
    projectSync.updateProject
      .mockImplementationOnce(() => new Promise((r) => { fail = r }))
      .mockResolvedValueOnce({ ok: true })
    const p = useProjectsStore.getState().renameProject('p1', 'Renamed')
    await useProjectsStore.getState().setProjectInstructions('p1', 'Be terse')
    fail({ ok: false, error: {} })
    await p
    expect(useProjectsStore.getState().projects.p1).toMatchObject({ name: 'Launch', instructions: 'Be terse' })
  })

  test('setProjectInstructions updates optimistically', async () => {
    projectSync.updateProject.mockResolvedValue({ ok: true })
    await useProjectsStore.getState().setProjectInstructions('p1', 'Be terse')
    expect(useProjectsStore.getState().projects.p1.instructions).toBe('Be terse')
    expect(projectSync.updateProject).toHaveBeenCalledWith('p1', { instructions: 'Be terse' })
  })

  test('deleteProject removes it, and restores it when the delete fails', async () => {
    projectSync.deleteProject.mockResolvedValue({ ok: false, error: {} })
    const p = useProjectsStore.getState().deleteProject('p1')
    expect(useProjectsStore.getState().projects.p1).toBeUndefined()
    await p
    expect(useProjectsStore.getState().projects.p1).toEqual(seed)
    expect(showToast.error).toHaveBeenCalled()
  })
})

describe('deleteProject and local boards', () => {
  test('a successful delete clears project_id on that project\'s boards only', async () => {
    useBoardStore.setState({
      boards: {
        b1: { id: 'b1', project_id: 'p1' },
        b2: { id: 'b2', project_id: 'p2' },
        b3: { id: 'b3', project_id: null },
      },
    })
    projectSync.deleteProject.mockResolvedValue({ ok: true })
    await useProjectsStore.getState().deleteProject('p1')
    const boards = useBoardStore.getState().boards
    expect(boards.b1.project_id).toBeNull()
    expect(boards.b2.project_id).toBe('p2')
    expect(boards.b3.project_id).toBeNull()
  })

  test('a failed delete leaves boards in their project', async () => {
    useBoardStore.setState({ boards: { b1: { id: 'b1', project_id: 'p1' } } })
    projectSync.deleteProject.mockResolvedValue({ ok: false, error: {} })
    await useProjectsStore.getState().deleteProject('p1')
    expect(useBoardStore.getState().boards.b1.project_id).toBe('p1')
  })
})

describe('hydrate', () => {
  test('drops the result when the user changed while the fetch was in flight', async () => {
    useProjectsStore.setState({ projects: {}, loaded: false })
    let resolveFetch
    projectSync.fetchProjects.mockReturnValue(new Promise((r) => { resolveFetch = r }))
    const p = useProjectsStore.getState().hydrate()
    useAuthStore.setState({ user: null })
    resolveFetch({ ok: true, data: [seed] })
    await p
    expect(useProjectsStore.getState().projects).toEqual({})
    expect(useProjectsStore.getState().loaded).toBe(false)
  })

  test('replaces the map with the server rows and marks loaded', async () => {
    useProjectsStore.setState({ projects: {}, loaded: false })
    projectSync.fetchProjects.mockResolvedValue({ ok: true, data: [seed] })
    await useProjectsStore.getState().hydrate()
    expect(useProjectsStore.getState().projects).toEqual({ p1: seed })
    expect(useProjectsStore.getState().loaded).toBe(true)
  })

  test('a failed fetch leaves the store untouched', async () => {
    projectSync.fetchProjects.mockResolvedValue({ ok: false })
    await useProjectsStore.getState().hydrate()
    expect(useProjectsStore.getState().projects.p1).toBeDefined()
  })
})

describe('session:reset', () => {
  test('sign-out empties projects', () => {
    emitStoreEvent('session:reset')
    expect(useProjectsStore.getState().projects).toEqual({})
    expect(useProjectsStore.getState().loaded).toBe(false)
  })
})

describe('name limit', () => {
  test('PROJECT_NAME_MAX matches the DB check (1..120)', () => {
    expect(PROJECT_NAME_MAX).toBe(120)
  })

  test('createProject trims and caps the name at 120 characters', async () => {
    projectSync.insertProject.mockResolvedValue({ ok: true })
    const id = await useProjectsStore.getState().createProject({ name: `  ${'a'.repeat(150)}  ` })
    expect(useProjectsStore.getState().projects[id].name).toBe('a'.repeat(120))
  })

  test('createProject refuses a blank name without inserting', async () => {
    const id = await useProjectsStore.getState().createProject({ name: '   ' })
    expect(id).toBeNull()
    expect(projectSync.insertProject).not.toHaveBeenCalled()
  })

  test('renameProject trims and caps the name, in the store and the write', async () => {
    projectSync.updateProject.mockResolvedValue({ ok: true })
    await useProjectsStore.getState().renameProject('p1', ` ${'b'.repeat(130)} `)
    expect(useProjectsStore.getState().projects.p1.name).toBe('b'.repeat(120))
    expect(projectSync.updateProject).toHaveBeenCalledWith('p1', { name: 'b'.repeat(120) })
  })

  test('renameProject to a blank name is a no-op', async () => {
    const ok = await useProjectsStore.getState().renameProject('p1', '  ')
    expect(ok).toBe(false)
    expect(projectSync.updateProject).not.toHaveBeenCalled()
    expect(useProjectsStore.getState().projects.p1.name).toBe('Launch')
  })
})

describe('failed hydrate', () => {
  test('marks the store loaded with loadError, so pages stop waiting', async () => {
    useProjectsStore.setState({ projects: {}, loaded: false, loadError: false })
    projectSync.fetchProjects.mockResolvedValue({ ok: false })
    await useProjectsStore.getState().hydrate()
    expect(useProjectsStore.getState().loaded).toBe(true)
    expect(useProjectsStore.getState().loadError).toBe(true)
  })

  test('a later hydrate retries and clears loadError', async () => {
    useProjectsStore.setState({ projects: {}, loaded: true, loadError: true })
    projectSync.fetchProjects.mockResolvedValue({ ok: true, data: [seed] })
    await useProjectsStore.getState().hydrate()
    expect(useProjectsStore.getState().projects).toEqual({ p1: seed })
    expect(useProjectsStore.getState().loadError).toBe(false)
  })

  test('session:reset clears loadError', () => {
    useProjectsStore.setState({ loadError: true })
    emitStoreEvent('session:reset')
    expect(useProjectsStore.getState().loadError).toBe(false)
  })
})
