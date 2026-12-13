import { useState, useEffect, useRef } from 'react'
import { nanoid } from 'nanoid'
import { CheckCircle, Circle, Plus, X } from '@phosphor-icons/react'
import { SIDEBAR_ICON_BTN, TOUCH_SHOW } from '../../../constants/buttonStyles'
import { focusAfterRemove } from '../../../utils/focusAfterRemove'

function ChecklistItem({ item, onToggle, onEdit, onDelete }) {
  const [editing, setEditing] = useState(false)
  const spanRef = useRef(null)

  // Same pattern as the panel's description: contentEditable on the same
  // element, text set via ref (not children) so React can't clobber typing
  // mid-edit. No border, no size change — edit mode looks like view mode
  // with a caret.
  useEffect(() => {
    if (!editing || !spanRef.current) return
    const el = spanRef.current
    el.innerText = item.text
    const range = document.createRange()
    const sel = window.getSelection()
    range.selectNodeContents(el)
    range.collapse(false)
    sel.removeAllRanges()
    sel.addRange(range)
    el.focus()
  }, [editing]) // eslint-disable-line react-hooks/exhaustive-deps

  const textClasses = `text-body cursor-text focus:outline-none break-words min-w-0 flex-1 ${
    item.done ? 'line-through text-[var(--text-secondary)]' : 'text-[var(--text-primary)]'
  }`

  return (
    // 32px list row with a hover fill, like claude.ai's lists. The right
    // padding is 4px so the 24px remove button sits 4px in, with no negative
    // margin (audit DB35).
    <div data-row="" className="flex items-center gap-2 min-h-8 py-1 pl-2 pr-1 rounded-lg hover:bg-[var(--fill-ghost-hover)] group/check">
      <button type="button" onClick={onToggle} aria-label={item.done ? 'Mark not done' : 'Mark done'} className="relative shrink-0 cursor-pointer after:absolute after:-inset-1 after:content-['']">
        {item.done
          ? <CheckCircle weight="fill" className="text-[var(--accent-lime-text)]" />
          : <Circle className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-[var(--dur-hover)] ease-hover" />}
      </button>
      {editing ? (
        <span
          ref={spanRef}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-label="Checklist item"
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() }
            else if (e.key === 'Escape') {
              e.preventDefault()
              e.currentTarget.innerText = item.text
              e.currentTarget.blur()
            }
          }}
          onBlur={(e) => {
            const t = e.currentTarget.innerText.trim()
            setEditing(false)
            if (t && t !== item.text) onEdit(t)
          }}
          className={textClasses}
        />
      ) : (
        // A named textbox and a tab stop: focusing it starts the edit, as a
        // click does (audit A8/A9).
        <span
          role="textbox"
          aria-label="Checklist item"
          tabIndex={0}
          onFocus={() => setEditing(true)}
          className={textClasses}
          onClick={() => setEditing(true)}
        >
          {item.text}
        </span>
      )}
      <button
        type="button"
        data-row-remove=""
        onClick={(e) => {
          // Focus goes to the next item's remove button, not <body> (A22).
          const btn = e.currentTarget
          focusAfterRemove(btn, { fallback: () => btn.closest('[role="dialog"]') })
          onDelete()
        }}
        aria-label="Remove item"
        // claude.ai's row button: a 24px box with a grey hover, not a bare glyph.
        className={`${SIDEBAR_ICON_BTN} opacity-0 group-hover/check:opacity-100 focus-visible:opacity-100 ${TOUCH_SHOW} hover:!text-[var(--text-danger)] transition-[color,background-color,opacity] duration-[var(--dur-hover)] ease-hover`}
      >
        <X size={16} />
      </button>
    </div>
  )
}

export default function CardChecklist({ checklist, setChecklist, scheduleSave }) {
  const [newItem, setNewItem] = useState('')

  const handleAdd = () => {
    const t = newItem.trim()
    if (!t) return
    setChecklist([...checklist, { id: nanoid(), text: t, done: false }])
    setNewItem('')
    scheduleSave()
  }

  // Match the target item by identity (id when present, else object reference)
  // rather than by array index, so a reorder or concurrent edit can't hit the
  // wrong row.
  const isItem = (item) => (c) => (item.id ? c.id === item.id : c === item)

  return (
    <div className="mt-6">
      {/* Section label — 14px secondary, as claude.ai labels its lists. */}
      <div className="flex items-center justify-between h-7 mb-1">
        <span className="text-body text-[var(--text-secondary)]">Checklist</span>
        {checklist.length > 0 && (
          <span className="text-body text-[var(--text-secondary)] tabular-nums">
            {checklist.filter((c) => c.done).length}/{checklist.length}
          </span>
        )}
      </div>
      <div className="-mx-2">
      {checklist.map((item, idx) => (
        <ChecklistItem
          key={item.id || `${item.text}-${idx}`}
          item={item}
          onToggle={() => { setChecklist(checklist.map((c) => isItem(item)(c) ? { ...c, done: !c.done } : c)); scheduleSave() }}
          onEdit={(text) => { setChecklist(checklist.map((c) => isItem(item)(c) ? { ...c, text } : c)); scheduleSave() }}
          onDelete={() => { setChecklist(checklist.filter((c) => !isItem(item)(c))); scheduleSave() }}
        />
      ))}
      <div className="flex items-center gap-2 h-8 px-2 rounded-lg hover:bg-[var(--fill-ghost-hover)]">
        <Plus className="text-[var(--text-secondary)] shrink-0" />
        <input
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleAdd() }}
          // Commit on blur too — clicking outside the input now saves the
          // typed text as a new item, same as pressing Enter. handleAdd
          // is a no-op when the input is empty so it's safe to call.
          onBlur={handleAdd}
          placeholder="Add an item"
          aria-label="New checklist item"
          className="flex-1 min-w-0 text-body text-[var(--text-primary)] bg-transparent focus:outline-none placeholder-[var(--text-faint)]"
        />
      </div>
      </div>
    </div>
  )
}
