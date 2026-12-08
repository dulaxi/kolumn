import { useEffect, useRef, useState } from 'react'
import { X } from '@phosphor-icons/react'

import { useWorkspacesStore } from '../../store/workspacesStore'
import { WORKSPACE_COLORS } from '../../constants/colors'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import Input from '../ui/Input'
import FieldError from '../ui/FieldError'
import { DIALOG_PANEL, DIALOG_TITLE, DIALOG_ACTIONS } from '../../constants/dialogStyles'
import { ICON_BTN } from '../../constants/buttonStyles'

/**
 * WorkspaceCreateModal — name + color picker.
 *
 * Schema note: the chosen color name (e.g. "lavender") is stored in the
 * existing `workspaces.icon` column to avoid a DB migration. The cube
 * glyph is rendered everywhere a workspace icon would appear, colored
 * via resolveWorkspaceColor(workspace).
 */
export default function WorkspaceCreateModal({ open, onClose, onCreated }) {
  const createWorkspace = useWorkspacesStore((s) => s.createWorkspace)
  const [name, setName] = useState('')
  // NOTE: description is captured but not persisted yet — createWorkspace's
  // signature is (name, icon). To actually save it, add a `description`
  // column to the workspaces table and thread it through the store action.
  const [description, setDescription] = useState('')
  const [color, setColor] = useState(WORKSPACE_COLORS[0].name)
  const [submitting, setSubmitting] = useState(false)
  const [nameError, setNameError] = useState('')
  const nameRef = useRef(null)

  useEffect(() => {
    if (open) {
      setName('')
      setDescription('')
      setColor(WORKSPACE_COLORS[0].name)
      setNameError('')
      setSubmitting(false)
    }
  }, [open])

  const canSubmit = name.trim().length > 0 && !submitting

  // Two failure modes lived here before, both from the missing try/catch.
  // A throw skipped setSubmitting(false) entirely, so the button kept its
  // spinner and the modal sat open with no message and no way to retry. And a
  // falsy id — a save that failed quietly — skipped onCreated but still ran
  // onClose(), closing the modal as though a workspace had been created, so
  // you went looking for one that was never made. finally covers the first;
  // treating a missing id as a failure covers the second.
  const handleSubmit = async (e) => {
    e?.preventDefault?.()
    if (!canSubmit) return
    setNameError('')
    setSubmitting(true)
    try {
      // Store color name in the `icon` field (overloaded — see colors.js).
      const id = await createWorkspace(name.trim(), color)
      if (!id) throw new Error('createWorkspace returned no id')
      onCreated?.(id)
      onClose()
    } catch {
      setNameError("Couldn't create that workspace. Try again.")
    } finally {
      setSubmitting(false)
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
        onSubmit={handleSubmit}
        className={`${DIALOG_PANEL} flex flex-col text-left p-6 max-sm:p-5 w-full max-w-md`}
      >
        {/* Header */}
        <div className="flex items-center gap-4 justify-between">
          <h2 className={`${DIALOG_TITLE} flex w-full min-w-0 items-center break-words`}>
            <span className="[overflow-wrap:anywhere]">Create workspace</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className={`${ICON_BTN} -mr-1`}
          >
            <X size={20} />
          </button>
        </div>

        <p className="text-sm text-[var(--text-secondary)] mt-1 mb-3">
          Workspaces group boards with team members.
        </p>

        {/* Name */}
        <div className="flex flex-col gap-1 mt-2">
          <label htmlFor="ws-name" className="text-sm font-medium text-[var(--text-secondary)]">
            Name
          </label>
          <Input
            id="ws-name"
            variant="filled"
            ref={nameRef}
            value={name}
            onChange={(e) => { setName(e.target.value); if (nameError) setNameError('') }}
            placeholder="Enter a name for your workspace"
            maxLength={64}
            error={!!nameError}
            aria-invalid={!!nameError}
          />
          <FieldError>{nameError}</FieldError>
        </div>

        {/* Description — auto-growing textarea via grid trick.
            UI-only for now; not persisted (createWorkspace doesn't take it).
            Styled as the filled field: raised fill, 8px, border on focus. */}
        <div className="flex flex-col gap-1 mt-3">
          <label htmlFor="ws-desc" className="text-sm font-medium text-[var(--text-secondary)]">
            Description <span className="text-[var(--text-faint)] font-normal">(optional)</span>
          </label>
          <div className="grid">
            <div
              aria-hidden="true"
              className="border border-transparent px-3 py-1.5 leading-5 rounded-lg whitespace-pre-wrap resize-none row-start-1 row-end-2 col-start-1 col-end-2 min-w-0 break-words text-sm max-h-[124px] overflow-y-auto pointer-events-none invisible"
            >{description || ' '}</div>
            <textarea
              id="ws-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              maxLength={500}
              placeholder="What this workspace is for. Who's in it. What gets worked on here."
              className="bg-[var(--surface-raised)] text-[var(--text-primary)] border border-transparent focus:border-[var(--border-focus)] transition-colors placeholder:text-[var(--text-faint)] px-3 py-1.5 leading-5 rounded-lg whitespace-pre-wrap resize-none row-start-1 row-end-2 col-start-1 col-end-2 min-w-0 break-words text-sm max-h-[124px] overflow-y-auto focus:outline-none"
            />
          </div>
        </div>

        {/* Color picker — 2 rows × 5 cols, exact Anthropic palette */}
        <div className="flex flex-col gap-2 mt-4">
          <label className="text-sm font-medium text-[var(--text-secondary)]">Color</label>
          <div
            role="radiogroup"
            aria-label="Workspace color"
            className="grid grid-cols-7 grid-rows-2 gap-2 w-fit"
          >
            {WORKSPACE_COLORS.map((c) => {
              const selected = c.name === color
              return (
                <button
                  key={c.name}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={c.name.charAt(0).toUpperCase() + c.name.slice(1)}
                  onClick={() => setColor(c.name)}
                  style={{ background: c.hex }}
                  // Same round swatch as the header's colour picker; the ring
                  // offsets against the dialog's own card surface.
                  className={`w-8 h-8 rounded-full cursor-pointer transition ${
                    selected
                      ? 'ring-2 ring-[var(--text-primary)] ring-offset-2 ring-offset-[var(--surface-card)]'
                      : 'hover:opacity-75'
                  }`}
                />
              )
            })}
          </div>
        </div>

        {/* Footer */}
        <div className={`mt-6 ${DIALOG_ACTIONS}`}>
          <Button size="sm" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={!canSubmit}>
            Create
          </Button>
        </div>
      </form>
    </Modal>
  )
}
