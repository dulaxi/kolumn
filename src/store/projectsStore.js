import { create } from 'zustand'
import * as projectSync from '../lib/projectSync'
import { useAuthStore } from './authStore'
import { useBoardStore } from './boardStore'
import { onStoreEvent, emitStoreEvent } from './storeEvents'
import { showToast } from '../utils/toast'

// Projects group boards and chats. No local persistence: the server is the
// truth, so a signed-out device never holds another user's projects.
// Every mutation is optimistic and rolls back (with a toast) on failure.

// The DB checks char_length(name) between 1 and 120; every name input and
// write uses this one number.
export const PROJECT_NAME_MAX = 120

// Trimmed and capped at PROJECT_NAME_MAX code points (char_length counts code
// points, not UTF-16 units). '' means "no usable name".
export function cleanProjectName(raw) {
  return [...String(raw ?? '').trim()].slice(0, PROJECT_NAME_MAX).join('').trim()
}

export const useProjectsStore = create((set, get) => {
  // Optimistically patch one project, write through, restore on failure.
  async function mutate(id, patch, dbPatch, failMessage) {
    const prev = get().projects[id]
    if (!prev) return false
    set((s) => ({ projects: { ...s.projects, [id]: { ...prev, ...patch } } }))
    const res = await projectSync.updateProject(id, dbPatch)
    if (res.ok) return true
    // Undo only this call's fields, where they still hold its value — a
    // later change that succeeded stays.
    set((s) => {
      const cur = s.projects[id]
      if (!cur) return s
      const restored = { ...cur }
      for (const key in patch) if (cur[key] === patch[key]) restored[key] = prev[key]
      return { projects: { ...s.projects, [id]: restored } }
    })
    showToast.error(failMessage)
    return false
  }

  return {
    projects: {},
    loaded: false,
    // The last hydrate failed. `loaded` is still set, so pages render their
    // error / not-found state instead of waiting forever; a later hydrate
    // retries and clears it.
    loadError: false,

    hydrate: async () => {
      const userId = useAuthStore.getState().user?.id
      if (!userId) return
      const res = await projectSync.fetchProjects()
      // Signed out (or switched account) while the fetch was in flight:
      // the result belongs to the previous user and must not repopulate.
      if (useAuthStore.getState().user?.id !== userId) return
      if (!res.ok) {
        set({ loaded: true, loadError: true })
        return
      }
      const projects = {}
      for (const p of res.data) projects[p.id] = p
      set({ projects, loaded: true, loadError: false })
    },

    // Optimistic: the project is in the store before this returns. Resolves
    // to the id once the insert succeeds, or null after rollback + toast.
    createProject: async ({ name: rawName, goal = '', instructions = '' }) => {
      const ownerId = useAuthStore.getState().user?.id
      const name = cleanProjectName(rawName)
      if (!ownerId || !name) return null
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

    renameProject: async (id, rawName) => {
      const name = cleanProjectName(rawName)
      if (!name) return false
      return mutate(id, { name }, { name }, 'Failed to rename project')
    },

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
  useProjectsStore.setState({ projects: {}, loaded: false, loadError: false })
}

onStoreEvent('session:reset', _resetProjectsState)
