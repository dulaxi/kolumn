import { useEffect, useRef, useState } from 'react'
import { X } from '@phosphor-icons/react'

import { useWorkspacesStore } from '../../store/workspacesStore'
import { WORKSPACE_COLORS } from '../../constants/colors'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import Input from '../ui/Input'
import FieldError from '../ui/FieldError'
import ColorSwatches from '../ui/ColorSwatches'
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
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const COLOR_OPTIONS = WORKSPACE_COLORS.map((c) => ({ value: c.name, color: c.hex, label: cap(c.name), tooltip: cap(c.name) }))

export default function WorkspaceCreateModal({ open, onClose, onCreated }) {
  const createWorkspace = useWorkspacesStore((s) => s.createWorkspace)
  const [name, setName] = useState('')
  const [color, setColor] = useState(WORKSPACE_COLORS[0].name)
  const [submitting, setSubmitting] = useState(false)
  const [nameError, setNameError] = useState('')
  const nameRef = useRef(null)

  useEffect(() => {
    if (open) {
      setName('')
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
            <X />
          </button>
        </div>

        <p className="text-body text-[var(--text-secondary)] mt-1 mb-3">
          Workspaces group boards with team members.
        </p>

        {/* Name */}
        <div className="flex flex-col gap-1 mt-2">
          <label htmlFor="ws-name" className="text-body font-medium text-[var(--text-secondary)]">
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

        {/* No Description field: workspaces have no column for one, and a
            field that saves nothing misleads (audit DS19, owner 2026-12-12). */}

        {/* Colour — the shared swatch look (audit DS18). */}
        <div className="flex flex-col gap-2 mt-4">
          <span className="text-body font-medium text-[var(--text-secondary)]">Color</span>
          <ColorSwatches
            ariaLabel="Workspace color"
            options={COLOR_OPTIONS}
            value={color}
            onChange={setColor}
            className="grid grid-cols-7 gap-2 w-fit"
          />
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
