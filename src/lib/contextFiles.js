import { supabase } from './supabase'
import { logError } from '../utils/logger'

// Context files: PDFs, docs, sheets and images a project, a board, or the user
// ("Every project uses") keeps beside its instructions. Bytes live in the
// private `context-files` bucket under <user_id>/<scope>/...; the
// `context_files` row is the index. Every function resolves { ok, ... } and
// never throws into UI paths (the chatSync contract).

const BUCKET = 'context-files'

export const MAX_CONTEXT_FILE_BYTES = 31457280 // 30 MB

const ACCEPTED_MIME = [
  /^application\/pdf$/,
  /^application\/vnd\.openxmlformats-officedocument\./,
  /^application\/msword$/,
  /^application\/vnd\.ms-excel$/,
  /^text\/(csv|plain|markdown)$/,
  /^image\//,
]
// Browsers often report '' (or octet-stream) for .md/.csv; fall back to the extension.
const ACCEPTED_EXT = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.csv', '.txt', '.md', '.markdown']

const extOf = (name = '') => {
  const i = name.lastIndexOf('.')
  return i >= 0 ? name.slice(i).toLowerCase() : ''
}

// null when fine, else 'too-large' | 'type'.
export function validateContextFile(file) {
  if (file.size > MAX_CONTEXT_FILE_BYTES) return 'too-large'
  const mime = file.type || ''
  if (mime && ACCEPTED_MIME.some((re) => re.test(mime))) return null
  if ((!mime || mime === 'application/octet-stream') && ACCEPTED_EXT.includes(extOf(file.name))) return null
  return 'type'
}

const scopeFolder = ({ projectId, boardId } = {}) =>
  projectId ? `project-${projectId}` : boardId ? `board-${boardId}` : 'user'

// Change signal, keyed by scope: a successful upload or delete bumps its
// scope's version, and every reader of that scope (ContextRows, the board
// panel's project file count) refetches. So files the New project dialog
// uploads after navigating still land on the page, and two readers of one
// scope never drift apart.
const scopeKey = ({ projectId, boardId } = {}) => scopeFolder({ projectId, boardId })
const versions = new Map()
const changeListeners = new Set()

export function contextFilesVersion(scope) {
  return versions.get(scopeKey(scope)) || 0
}

export function subscribeContextFiles(listener) {
  changeListeners.add(listener)
  return () => changeListeners.delete(listener)
}

export function bumpContextFiles(scope) {
  const key = scopeKey(scope)
  versions.set(key, (versions.get(key) || 0) + 1)
  changeListeners.forEach((l) => l())
}

export async function fetchContextFiles({ projectId, boardId } = {}) {
  try {
    let query = supabase.from('context_files').select('*').order('created_at', { ascending: true })
    if (projectId) query = query.eq('project_id', projectId)
    else if (boardId) query = query.eq('board_id', boardId)
    else {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return { ok: false, error: new Error('Not signed in') }
      // User level: no project, no board, and only your own (shared reads
      // could otherwise surface someone else's board files here).
      query = query.is('project_id', null).is('board_id', null).eq('user_id', user.id)
    }
    const { data, error } = await query
    if (error) {
      logError('[contextFiles] fetch failed:', error)
      return { ok: false, error }
    }
    return { ok: true, data: data || [] }
  } catch (err) {
    logError('[contextFiles] fetch threw:', err)
    return { ok: false, error: err }
  }
}

export async function uploadContextFile(file, scope = {}) {
  const problem = validateContextFile(file)
  if (problem) return { ok: false, error: problem }
  let storagePath
  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { ok: false, error: new Error('Not signed in') }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 255)
    storagePath = `${user.id}/${scopeFolder(scope)}/${crypto.randomUUID()}_${safeName}`

    const { error: uploadError } = await supabase.storage.from(BUCKET).upload(storagePath, file)
    if (uploadError) {
      logError('[contextFiles] upload failed:', uploadError)
      return { ok: false, error: uploadError }
    }

    const { data, error } = await supabase
      .from('context_files')
      .insert({
        user_id: user.id,
        project_id: scope.projectId || null,
        board_id: scope.boardId || null,
        name: file.name,
        size: file.size,
        mime: file.type || '',
        storage_path: storagePath,
      })
      .select()
      .single()
    if (error) {
      logError('[contextFiles] metadata insert failed:', error)
      // The object is already uploaded; don't orphan it.
      supabase.storage.from(BUCKET).remove([storagePath]).catch(() => {})
      return { ok: false, error }
    }
    bumpContextFiles(scope)
    return { ok: true, file: data }
  } catch (err) {
    logError('[contextFiles] upload threw:', err)
    if (storagePath) supabase.storage.from(BUCKET).remove([storagePath]).catch(() => {})
    return { ok: false, error: err }
  }
}

export async function deleteContextFile(file) {
  try {
    const { error } = await supabase.from('context_files').delete().eq('id', file.id)
    if (error) {
      logError('[contextFiles] delete failed:', error)
      return { ok: false, error }
    }
    supabase.storage.from(BUCKET).remove([file.storage_path]).catch(() => {})
    bumpContextFiles({ projectId: file.project_id, boardId: file.board_id })
    return { ok: true }
  } catch (err) {
    logError('[contextFiles] delete threw:', err)
    return { ok: false, error: err }
  }
}
