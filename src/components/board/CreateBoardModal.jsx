import { useState, useRef, useCallback } from 'react'
import { X } from '@phosphor-icons/react'
import { useBoardStore } from '../../store/boardStore'
import DynamicIcon from './DynamicIcon'
import IconPicker from './IconPicker'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import Input from '../ui/Input'
import Tooltip from '../ui/Tooltip'
import FieldError from '../ui/FieldError'
import { DIALOG_PANEL, DIALOG_ACTIONS } from '../../constants/dialogStyles'
import { ICON_BTN } from '../../constants/buttonStyles'

const DEFAULT_COLUMNS = ['To Do', 'In Progress', 'Review', 'Done']

// Column-name input that empties itself on focus so the user can type a fresh
// name. The previous value lingers as a faded placeholder; if the user blurs
// without typing anything, we restore it.
function ColumnInput({ value, onChange, fallback, ariaLabel }) {
  const [focused, setFocused] = useState(false)
  const [typing, setTyping] = useState(false)
  const originalRef = useRef(value)

  const display = focused && !typing ? '' : value
  const placeholder = focused ? originalRef.current || fallback : fallback
  const len = Math.max((display || placeholder).length, 5)

  return (
    <input
      type="text"
      value={display}
      onChange={(e) => {
        setTyping(true)
        onChange(e.target.value)
      }}
      onFocus={() => {
        originalRef.current = value
        setFocused(true)
        setTyping(false)
      }}
      onBlur={() => {
        if (!value.trim()) onChange(originalRef.current)
        setFocused(false)
        setTyping(false)
      }}
      maxLength={80}
      placeholder={placeholder}
      aria-label={ariaLabel}
      style={{ width: `calc(${len}ch + 1.75rem)` }}
      className="h-9 px-3 rounded-lg border border-transparent bg-[var(--fill-field)] text-footnote text-[var(--text-primary)] placeholder:text-[var(--text-faint)] outline-none transition-colors focus:border-[var(--fill-accent)] focus:shadow-[var(--focus-halo)]"
    />
  )
}

export default function CreateBoardModal({ onClose, onCreated, workspaceId = null, projectId = null }) {
  const addBoard = useBoardStore((s) => s.addBoard)

  const [name, setName] = useState('')
  const [icon, setIcon] = useState(null)
  const iconBtnRef = useRef(null)
  const [columns, setColumns] = useState(DEFAULT_COLUMNS)
  const [creating, setCreating] = useState(false)
  const [showIconPicker, setShowIconPicker] = useState(false)
  const [nameError, setNameError] = useState(false)

  const nameRef = useRef(null)

  const updateColumn = useCallback((idx, value) => {
    setColumns((prev) => prev.map((c, i) => (i === idx ? value : c)))
  }, [])

  const handleCreate = useCallback(async () => {
    if (creating) return
    const trimmedName = name.trim()
    if (!trimmedName) {
      setNameError(true)
      nameRef.current?.focus()
      return
    }
    const trimmedColumns = columns.map(
      (c, i) => c.trim() || DEFAULT_COLUMNS[i] || `Column ${i + 1}`,
    )
    setCreating(true)
    try {
      const id = await addBoard(trimmedName, icon, trimmedColumns, workspaceId, { projectId })
      if (id) {
        onCreated?.(id)
        onClose()
      }
    } finally {
      setCreating(false)
    }
  }, [name, columns, icon, creating, addBoard, onClose, onCreated, workspaceId, projectId])

  const handleSubmit = useCallback((e) => {
    e.preventDefault()
    handleCreate()
  }, [handleCreate])

  return (
    <>
      <Modal
        open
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
            <h2 className="text-heading font-semibold text-[var(--text-primary)] flex w-full min-w-0 items-center leading-6 break-words">
              <span className="[overflow-wrap:anywhere]">Create a new board</span>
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
            Boards organize tasks into columns.
          </p>

          {/* Name */}
          <div className="flex flex-col gap-1 mt-2">
            <label htmlFor="cb-name" className="text-body font-medium text-[var(--text-secondary)]">
              Name
            </label>
            {/* The icon is its own button beside the field — same 40px,
                same fill and radius as the field it sits next to. */}
            <div className="flex items-stretch gap-2">
              <Tooltip content="Choose icon" placement="top">
                <button
                  type="button"
                  ref={iconBtnRef}
                  onClick={() => setShowIconPicker(true)}
                  aria-label="Choose icon"
                  className="size-10 shrink-0 flex items-center justify-center rounded-field bg-[var(--fill-field)] hover:bg-[var(--fill-secondary-hover)] transition-colors text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <DynamicIcon
                    name={icon || 'cards-three'}
                    className={`w-4 h-4 ${icon ? '' : 'text-[var(--text-secondary)]'}`}
                  />
                </button>
              </Tooltip>
              <Input
                id="cb-name"
                ref={nameRef}
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  if (nameError) setNameError(false)
                }}
                maxLength={200}
                placeholder="Untitled"
                variant="large"
                error={nameError}
                aria-invalid={nameError || undefined}
                aria-describedby={nameError ? 'cb-name-error' : undefined}
              />
            </div>
            {nameError && (
              // ml-12 = the 40px icon button + 8px gap, so the error sits
              // under the name field, not the icon.
              <FieldError id="cb-name-error" className="ml-12">
                Board name is required.
              </FieldError>
            )}
          </div>

          {/* Columns */}
          <div className="flex flex-col gap-1 mt-3">
            <label className="text-body font-medium text-[var(--text-secondary)]">
              Columns
            </label>
            <div className="flex flex-wrap gap-2">
              {columns.map((col, i) => (
                <ColumnInput
                  key={i}
                  value={col}
                  onChange={(v) => updateColumn(i, v)}
                  fallback={DEFAULT_COLUMNS[i] || `Column ${i + 1}`}
                  ariaLabel={`Column ${i + 1} name`}
                />
              ))}
            </div>
          </div>

          {/* Footer */}
          <div className={`mt-6 ${DIALOG_ACTIONS}`}>
            <Button size="sm" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={creating}>
              {creating ? 'Creating…' : 'Create board'}
            </Button>
          </div>
        </form>
      </Modal>

      {showIconPicker && (
        <IconPicker
          anchorRef={iconBtnRef}
          value={icon}
          onChange={(newIcon) => setIcon(newIcon)}
          onClose={() => setShowIconPicker(false)}
        />
      )}
    </>
  )
}
