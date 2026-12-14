import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { X, Notepad, Paperclip, UploadSimple } from '@phosphor-icons/react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import Input from '../ui/Input'
import Textarea from '../ui/Textarea'
import Field from '../ui/Field'
import { DIALOG_PANEL, DIALOG_TITLE, DIALOG_ACTIONS } from '../../constants/dialogStyles'
import { ICON_BTN, SIDEBAR_ICON_BTN } from '../../constants/buttonStyles'
import { useProjectsStore, PROJECT_NAME_MAX } from '../../store/projectsStore'
import { uploadContextFile, validateContextFile } from '../../lib/contextFiles'
import { showToast } from '../../utils/toast'
import Tooltip from '../ui/Tooltip'
import {
  CONTEXT_ROW, CONTEXT_ROW_HEAD, FILE_ROW, FILE_REMOVE_REVEAL, MAX_INSTRUCTIONS, CONTEXT_FILE_ACCEPT, fileIcon,
} from './contextStyles'

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

// An optional hairline row: icon, label, grey hint, ghost Add / Done. The
// same row as the page's context rows (contextStyles). The body opens in
// place beneath it.
function Section({ icon: Icon, label, hint, open, onToggle, children }) {
  return (
    <div className={CONTEXT_ROW}>
      <div className={CONTEXT_ROW_HEAD}>
        <Icon size={16} className="shrink-0 text-[var(--text-primary)]" />
        <span className="flex-1 text-body text-[var(--text-primary)]">{label}</span>
        {!open && <span className="mr-1 text-caption text-[var(--text-secondary)]">{hint}</span>}
        <Button variant="ghost" size="sm" onClick={onToggle}>{open ? 'Done' : 'Add'}</Button>
      </div>
      {open && <div className="mt-1">{children}</div>}
    </div>
  )
}

export default function CreateProjectModal({ open, onClose, onCreated }) {
  const navigate = useNavigate()
  const createProject = useProjectsStore((s) => s.createProject)

  const [name, setName] = useState('')
  const [goal, setGoal] = useState('')
  const [instructions, setInstructions] = useState('')
  const [files, setFiles] = useState([])
  const [instrOpen, setInstrOpen] = useState(false)
  const [filesOpen, setFilesOpen] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [creating, setCreating] = useState(false)
  const nameRef = useRef(null)
  const inputRef = useRef(null)

  // The modal stays mounted between uses; start each opening blank.
  useEffect(() => {
    if (!open) return
    setName(''); setGoal(''); setInstructions(''); setFiles([])
    setInstrOpen(false); setFilesOpen(false); setDragging(false)
  }, [open])

  // The goal is optional: a name is enough to create (it can be added later).
  const ready = name.trim() !== ''

  const hold = (picked) => {
    const accepted = []
    for (const file of picked) {
      const problem = validateContextFile(file)
      if (problem) {
        showToast.error(problem === 'too-large' ? 'That file is over 30 MB.' : "That file type isn't supported.")
      } else accepted.push(file)
    }
    if (accepted.length) setFiles((prev) => [...prev, ...accepted])
  }

  const onPick = (e) => {
    const picked = Array.from(e.target.files || [])
    e.target.value = ''
    hold(picked)
  }

  const onDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    hold(Array.from(e.dataTransfer?.files || []))
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!ready || creating) return
    setCreating(true)
    let id = null
    try {
      id = await createProject({ name: name.trim(), goal: goal.trim(), instructions: instructions.trim() })
    } finally {
      setCreating(false)
    }
    // null: the store already rolled back and toasted. Stay open, keep the input.
    if (!id) return
    onCreated?.(id)
    onClose?.()
    navigate(`/projects/${id}`)
    // Uploads wait for the row (the files policy needs it) and never hold up navigation.
    for (const file of files) {
      uploadContextFile(file, { projectId: id }).then((res) => {
        if (!res?.ok) showToast.error('Failed to upload file')
      })
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      contentClassName="grid items-center justify-items-center overflow-y-auto md:p-10 p-4"
      initialFocusRef={nameRef}
    >
      <form
        onSubmit={submit}
        className={`${DIALOG_PANEL} flex flex-col text-left p-6 max-sm:p-5 w-full max-w-lg`}
      >
        <div className="flex items-center gap-4 justify-between">
          <h2 className={DIALOG_TITLE}>Create a project</h2>
          <Tooltip content="Close" placement="bottom">
            <button type="button" onClick={onClose} aria-label="Close" className={`${ICON_BTN} -mr-1`}>
              <X />
            </button>
          </Tooltip>
        </div>
        <p className="text-body text-[var(--text-secondary)] mt-1 mb-3">Boards, threads and the context they share.</p>

        <div className="flex flex-col gap-4 mt-2">
          <Field label="What are you working on?" htmlFor="cp-name">
            <Input
              id="cp-name"
              ref={nameRef}
              variant="large"
              value={name}
              maxLength={PROJECT_NAME_MAX}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <Field label="What are you trying to achieve?" htmlFor="cp-goal">
            <Textarea
              id="cp-goal"
              variant="filled"
              rows={2}
              maxLength={2000}
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
            />
          </Field>
        </div>

        <div className="mt-5 text-caption font-[520] text-[var(--text-secondary)]">Optional</div>
        {/* Its own box, so the last row drops its hairline (last:). */}
        <div>
          <Section
            icon={Notepad}
            label="Instructions"
            hint="How Kolumn should work here"
            open={instrOpen}
            onToggle={() => setInstrOpen((o) => !o)}
          >
            <Textarea
              variant="filled"
              autoGrow
              rows={3}
              maxLength={MAX_INSTRUCTIONS}
              aria-label="Instructions"
              placeholder="How should Kolumn work in this project?"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
            />
          </Section>
          <Section
            icon={Paperclip}
            label="Files"
            hint="Briefs, docs, spreadsheets"
            open={filesOpen}
            onToggle={() => setFilesOpen((o) => !o)}
          >
            {files.length > 0 && (
              <div className="flex flex-col gap-px mb-2">
                {files.map((file, i) => {
                  const Icon = fileIcon(file.type)
                  return (
                    <div key={`${file.name}-${i}`} className={FILE_ROW}>
                      <Icon size={16} className="shrink-0 text-[var(--text-primary)]" />
                      <span className="flex-1 min-w-0 truncate text-body text-[var(--text-primary)]">{file.name}</span>
                      <span className="text-caption text-[var(--text-secondary)]">{formatSize(file.size)}</span>
                      <Tooltip content="Remove">
                        <button
                          type="button"
                          aria-label={`Remove ${file.name}`}
                          className={`${SIDEBAR_ICON_BTN} ${FILE_REMOVE_REVEAL}`}
                          onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                        >
                          <X size={16} />
                        </button>
                      </Tooltip>
                    </div>
                  )
                })}
              </div>
            )}
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              className={`w-full h-control-lg rounded-field flex flex-row items-center justify-center gap-2 transition-colors duration-[var(--dur-hover)] ease-hover ${dragging ? 'bg-[var(--fill-secondary)]' : 'bg-[var(--fill-field)] hover:bg-[var(--fill-secondary)]'}`}
            >
              <UploadSimple size={16} className="text-[var(--text-primary)]" />
              <span className="text-body text-[var(--text-secondary)]">
                {dragging ? 'Drop to add' : 'Drop files or click to upload'}
              </span>
            </button>
            <p className="mt-1.5 text-caption text-[var(--text-secondary)]">PDF, docs, spreadsheets, images · up to 30 MB each</p>
            <input
              ref={inputRef}
              type="file"
              multiple
              hidden
              accept={CONTEXT_FILE_ACCEPT}
              onChange={onPick}
            />
          </Section>
        </div>

        <div className={`mt-6 ${DIALOG_ACTIONS}`}>
          <Button size="sm" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" size="sm" disabled={!ready} loading={creating}>Create project</Button>
        </div>
      </form>
    </Modal>
  )
}
