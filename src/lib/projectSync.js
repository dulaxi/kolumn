import { supabase } from './supabase'
import { logError } from '../utils/logger'

// Sync layer for projects: owns the snake_case (DB) ↔ store field mapping.
// Server is truth; every function resolves { ok, ... } and never throws into
// UI paths (same contract as chatSync).

export function rowToProject(row) {
  return {
    id: row.id,
    ownerId: row.owner_id,
    name: row.name,
    goal: row.goal || '',
    instructions: row.instructions || '',
    archivedAt: row.archived_at || null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

export function projectToRow(p) {
  return {
    id: p.id,
    owner_id: p.ownerId,
    name: p.name,
    goal: p.goal || '',
    instructions: p.instructions || '',
    archived_at: p.archivedAt || null,
    created_at: p.created_at,
    updated_at: p.updated_at,
  }
}

export async function fetchProjects() {
  try {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .order('updated_at', { ascending: false })
    if (error) {
      logError('[projectSync] fetchProjects failed:', error)
      return { ok: false, error }
    }
    return { ok: true, data: (data || []).map(rowToProject) }
  } catch (err) {
    logError('[projectSync] fetchProjects threw:', err)
    return { ok: false, error: err }
  }
}

export async function insertProject(row) {
  try {
    const { error } = await supabase.from('projects').insert(row)
    if (error) {
      logError('[projectSync] insertProject failed:', error)
      return { ok: false, error }
    }
    return { ok: true }
  } catch (err) {
    logError('[projectSync] insertProject threw:', err)
    return { ok: false, error: err }
  }
}

export async function updateProject(id, patch) {
  try {
    const { error } = await supabase.from('projects').update(patch).eq('id', id)
    if (error) {
      logError('[projectSync] updateProject failed:', error)
      return { ok: false, error }
    }
    return { ok: true }
  } catch (err) {
    logError('[projectSync] updateProject threw:', err)
    return { ok: false, error: err }
  }
}

export async function deleteProject(id) {
  try {
    const { error } = await supabase.from('projects').delete().eq('id', id)
    if (error) {
      logError('[projectSync] deleteProject failed:', error)
      return { ok: false, error }
    }
    return { ok: true }
  } catch (err) {
    logError('[projectSync] deleteProject threw:', err)
    return { ok: false, error: err }
  }
}
