import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Notepad, Paperclip, X } from '@phosphor-icons/react'
import Button from '../ui/Button'
import Textarea from '../ui/Textarea'
import Tooltip from '../ui/Tooltip'
import { showToast } from '../../utils/toast'
import { SIDEBAR_ICON_BTN } from '../../constants/buttonStyles'
import {
  CONTEXT_ROW, CONTEXT_ROW_HEAD, FILE_ROW, FILE_REMOVE_REVEAL, MAX_INSTRUCTIONS, CONTEXT_FILE_ACCEPT, fileIcon,
} from './contextStyles'
import {
  fetchContextFiles, uploadContextFile, deleteContextFile, validateContextFile,
  subscribeContextFiles, contextFilesVersion,
} from '../../lib/contextFiles'

function Row({ icon: Icon, label, count, action, children }) {
  return (
    <div className={CONTEXT_ROW}>
      <div className={CONTEXT_ROW_HEAD}>
        <Icon size={16} className="shrink-0 text-[var(--text-primary)]" />
        <span className="text-body text-[var(--text-primary)]">{label}</span>
        {count && <span className="text-caption text-[var(--text-secondary)]">{count}</span>}
        <span className="flex-1" />
        {action}
      </div>
      {children && <div className="mt-1.5 pl-6">{children}</div>}
    </div>
  )
}

// The two context rows (Instructions, Files) shared by the Projects list rail,
// the project page and the board panel. Instructions are presentational: the
// caller owns where they live. Files talk to lib/contextFiles, keyed by scope
// ({ projectId } | { boardId } | {} for the user's "Every project uses"), and
// refetch on that scope's change signal.
export default function ContextRows({ scope = {}, instructions = '', onSaveInstructions, canEdit = false }) {
  const { projectId, boardId } = scope
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [saving, setSaving] = useState(false)
  const [files, setFiles] = useState([])
  const inputRef = useRef(null)

  // Bumped by any upload or delete in this scope, wherever it happened (the
  // New project dialog uploads after navigating here), so the list refetches.
  const version = useSyncExternalStore(
    subscribeContextFiles,
    () => contextFilesVersion({ projectId, boardId }),
  )

  // A new scope starts empty; a refetch within one scope keeps the list.
  const [shownScope, setShownScope] = useState(`${projectId}|${boardId}`)
  if (shownScope !== `${projectId}|${boardId}`) {
    setShownScope(`${projectId}|${boardId}`)
    setFiles([])
  }

  useEffect(() => {
    let live = true
    fetchContextFiles({ projectId, boardId }).then((res) => {
      if (live && res.ok) setFiles(res.data)
    })
    return () => { live = false }
  }, [projectId, boardId, version])

  const startEdit = () => { setDraft(instructions); setEditing(true) }
  const save = async () => {
    setSaving(true)
    try {
      // Savers report failure as `false`, `{ ok: false }` or a throw; keep the
      // editor (and the draft) open for all three.
      const res = await onSaveInstructions?.(draft)
      if (res !== false && res?.ok !== false) setEditing(false)
    } catch {
      // stay open; the saver has already surfaced its own error
    } finally {
      setSaving(false)
    }
  }

  const onPick = async (e) => {
    const picked = Array.from(e.target.files || [])
    e.target.value = ''
    for (const file of picked) {
      const problem = validateContextFile(file)
      if (problem) {
        showToast.error(problem === 'too-large' ? 'That file is over 30 MB.' : "That file type isn't supported.")
        continue
      }
      const res = await uploadContextFile(file, { projectId, boardId })
      if (res.ok) setFiles((prev) => [...prev, res.file])
      else showToast.error('Failed to upload file')
    }
  }

  const remove = async (file) => {
    const res = await deleteContextFile(file)
    if (res.ok) setFiles((prev) => prev.filter((f) => f.id !== file.id))
    else showToast.error('Failed to remove file')
  }

  return (
    <div>
      {/* Its own box, so the last row drops its hairline (last:). */}
      <div>
        <Row
          icon={Notepad}
          label="Instructions"
          action={canEdit && !editing && <Button variant="ghost" size="sm" onClick={startEdit}>Edit</Button>}
        >
          {editing ? (
            <div>
              <Textarea
                variant="filled"
                autoGrow
                rows={4}
                maxLength={MAX_INSTRUCTIONS}
                aria-label="Instructions"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
              />
              <div className="mt-2 flex justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>Cancel</Button>
                <Button variant="primary" size="sm" loading={saving} onClick={save}>Save</Button>
              </div>
            </div>
          ) : instructions ? (
            <p className="text-body text-[var(--text-secondary)] line-clamp-3 whitespace-pre-wrap">{instructions}</p>
          ) : null}
        </Row>

        <Row
          icon={Paperclip}
          label="Files"
          count={files.length ? `${files.length} ${files.length === 1 ? 'file' : 'files'}` : undefined}
          action={canEdit && <Button variant="ghost" size="sm" onClick={() => inputRef.current?.click()}>Add</Button>}
        >
          {files.map((file) => {
            const Icon = fileIcon(file.mime)
            return (
              <div key={file.id} className={`${FILE_ROW} text-body text-[var(--text-secondary)]`}>
                <Icon size={16} className="shrink-0 text-[var(--text-primary)]" />
                <span className="truncate flex-1 text-[var(--text-primary)]">{file.name}</span>
                {canEdit && (
                  <Tooltip content="Remove">
                    <button
                      type="button"
                      aria-label={`Remove ${file.name}`}
                      className={`${SIDEBAR_ICON_BTN} ${FILE_REMOVE_REVEAL}`}
                      onClick={() => remove(file)}
                    >
                      <X size={16} />
                    </button>
                  </Tooltip>
                )}
              </div>
            )
          })}
        </Row>
      </div>

      {canEdit && (
        <input
          ref={inputRef}
          type="file"
          multiple
          hidden
          accept={CONTEXT_FILE_ACCEPT}
          onChange={onPick}
        />
      )}
    </div>
  )
}
