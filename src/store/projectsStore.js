import { create } from 'zustand'
import * as projectSync from '../lib/projectSync'
import { useAuthStore } from './authStore'
import { useBoardStore } from './boardStore'
import { onStoreEvent, emitStoreEvent } from './storeEvents'
import { showToast } from '../utils/toast'

// Projects group boards and chats. No local persistence: the server is the
// truth, so a signed-out device never holds another user's projects.
// Every mutation is optimistic and rolls back (with a toast) on failure.

export const useProjectsStore = create((set, get) => {
  // Optimistically patch one project, write through, restore on failure.
  async function mutate(id, patch, dbPatch, failMessage) {
    const prev = get().projects[id]
    if (!prev) return false
    set((s) => ({ projects: { ...s.projects, [id]: { ...prev, ...patch } } }))
    const res = await projectSync.updateProject(id, dbPatch)
    if (res.ok) return true
    set((s) => (s.projects[id] ? { projects: { ...s.projects, [id]: prev } } : s))
    showToast.error(failMessage)
    return false
  }

  return {
    projects: {},
    loaded: false,

    hydrate: async () => {
      const userId = useAuthStore.getState().user?.id
      if (!userId) return
      const res = await projectSync.fetchProjects()
      if (!res.ok) return
      // Signed out (or switched account) while the fetch was in flight:
      // the result belongs to the previous user and must not repopulate.
      if (useAuthStore.getState().user?.id !== userId) return
      const projects = {}
      for (const p of res.data) projects[p.id] = p
      set({ projects, loaded: true })
    },

    // Optimistic: the project is in the store before this returns. Resolves
    // to the id once the insert succeeds, or null after rollback + toast.
    createProject: async ({ name, goal = '', instructions = '' }) => {
      const ownerId = useAuthStore.getState().user?.id
      if (!ownerId) return null
      const now = new Date().toISOString()
      const project = {
        id: crypto.randomUUID(),
        ownerId,
        name,
        goal,
        instructions,
        archivedAt: null,
        created_at: now,
        updated_at: now,
      }
      set((s) => ({ projects: { ...s.projects, [project.id]: project } }))
      const res = await projectSync.insertProject(projectSync.projectToRow(project))
      if (res.ok) return project.id
      set((s) => {
        const { [project.id]: _, ...rest } = s.projects
        return { projects: rest }
      })
      showToast.error('Failed to create project')
      return null
    },

    renameProject: (id, name) =>
      mutate(id, { name }, { name }, 'Failed to rename project'),

    setProjectInstructions: (id, text) =>
      mutate(id, { instructions: text }, { instructions: text }, 'Failed to save instructions'),

    archiveProject: (id) => {
      const archivedAt = new Date().toISOString()
      return mutate(id, { archivedAt }, { archived_at: archivedAt }, 'Failed to archive project')
    },

    unarchiveProject: (id) =>
      mutate(id, { archivedAt: null }, { archived_at: null }, 'Failed to restore project'),

    // The DB nulls project_id on the project's boards and chats (they
    // survive); mirror that on local boards and chats now so nothing shows a
    // ghost and no chat save upserts the dead id.
    deleteProject: async (id) => {
      const prev = get().projects[id]
      if (!prev) return false
      set((s) => {
        const { [id]: _, ...rest } = s.projects
        return { projects: rest }
      })
      const res = await projectSync.deleteProject(id)
      if (res.ok) {
        useBoardStore.setState((s) => {
          const boards = { ...s.boards }
          for (const b of Object.values(s.boards)) {
            if (b.project_id === id) boards[b.id] = { ...b, project_id: null }
          }
          return { boards }
        })
        emitStoreEvent('project:deleted', { projectId: id })
        return true
      }
      set((s) => ({ projects: { ...s.projects, [id]: prev } }))
      showToast.error('Failed to delete project')
      return false
    },
  }
})

export function _resetProjectsState() {
  useProjectsStore.setState({ projects: {}, loaded: false })
}

onStoreEvent('session:reset', _resetProjectsState)
