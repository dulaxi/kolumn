import { forwardRef, useEffect, useId, useRef, useState } from 'react'
import { CaretDown } from '@phosphor-icons/react'
import Menu from './Menu'

function mergeClassNames(...parts) {
  return parts.filter(Boolean).join(' ')
}

// The trigger is Input variant="filled" (claude.ai's settings control):
// 28px, 14px, --fill-field, 8px radius, no border until focus, then the
// 1px --fill-accent border + halo. A 16px caret sits at the right. The list
// is a Menu whose rows tick the chosen option.
const TRIGGER =
  'w-full h-control pl-3 pr-2 flex items-center gap-2 text-left text-body rounded-lg ' +
  'bg-[var(--fill-field)] border cursor-pointer outline-none ' +
  'transition-colors duration-[var(--dur-hover)] ease-hover ' +
  'disabled:opacity-40 disabled:cursor-not-allowed'

// Input's split: the blue focus border joins only a valid trigger; an
// invalid one keeps its danger border while focused (DESIGN.md §6).
const VALID = 'border-transparent focus-visible:border-[var(--fill-accent)] focus-visible:shadow-[var(--focus-halo)]'
const INVALID =
  'border-[var(--text-danger)] hover:border-[var(--text-danger)] focus-visible:border-[var(--text-danger)] focus-visible:shadow-[var(--focus-halo-danger)]'

function setRefs(...refs) {
  return (node) => {
    for (const r of refs) {
      if (typeof r === 'function') r(node)
      else if (r) r.current = node
    }
  }
}

/**
 * Select — a single choice from a short list. Keyboard (WAI-ARIA
 * select-only combobox): focus stays on the trigger; Enter, Space or ↓
 * open it on the current value; ↑ / ↓ / Home / End move; Enter or Space
 * choose; Escape closes without choosing and only closes the list (never
 * the dialog around it).
 */
const Select = forwardRef(function Select(
  {
    value,
    onValueChange,
    options = [],
    placeholder = 'Select…',
    disabled = false,
    // Field passes `error` to its control; it is a look + aria-invalid,
    // never a DOM attribute.
    error = false,
    id,
    className = '',
    panelClassName = '',
    placement = 'bottom-start',
    ...rest
  },
  ref,
) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const triggerRef = useRef(null)
  const listId = useId()
  const optionId = (i) => `${listId}-opt-${i}`

  const selectedIndex = options.findIndex((o) => o.value === value)
  const selected = options[selectedIndex]

  const openList = () => {
    if (disabled) return
    setActive(selectedIndex >= 0 ? selectedIndex : 0)
    setOpen(true)
  }
  const close = () => setOpen(false)
  const choose = (i) => {
    const opt = options[i]
    if (opt) onValueChange?.(opt.value)
    close()
    triggerRef.current?.focus()
  }

  // Escape is caught on window capture — before Modal's document-capture
  // listener — so one Escape closes the innermost layer only, and focus
  // stays on the trigger (Popover's own Escape handler blurs it).
  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      e.preventDefault()
      setOpen(false)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [open])

  const onKeyDown = (e) => {
    if (disabled) return
    const last = options.length - 1
    if (!open) {
      if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
        e.preventDefault()
        openList()
      }
      return
    }
    switch (e.key) {
      case 'ArrowDown': e.preventDefault(); setActive((i) => Math.min(i + 1, last)); break
      case 'ArrowUp': e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); break
      case 'Home': e.preventDefault(); setActive(0); break
      case 'End': e.preventDefault(); setActive(last); break
      case 'Enter':
      case ' ': e.preventDefault(); choose(active); break
      case 'Tab': close(); break
      default:
    }
  }

  const panel = (
    <div role="listbox" id={listId} aria-label={rest['aria-label']}>
      {options.map((opt, i) => (
        <Menu.Item
          key={opt.value}
          id={optionId(i)}
          role="option"
          tabIndex={-1}
          aria-selected={opt.value === value}
          selected={opt.value === value}
          // Keep focus on the trigger while the pointer picks.
          onMouseDown={(e) => e.preventDefault()}
          onMouseEnter={() => setActive(i)}
          onSelect={() => choose(i)}
          className={i === active ? 'bg-[var(--fill-ghost-hover)]' : ''}
        >
          {opt.label}
        </Menu.Item>
      ))}
    </div>
  )

  return (
    <Menu
      open={open}
      onOpenChange={(next) => (next ? openList() : close())}
      closeOnEscape={false}
      placement={placement}
      panel={panel}
      panelClassName={mergeClassNames('max-h-72 overflow-y-auto', panelClassName)}
      className={className}
    >
      <button
        ref={setRefs(triggerRef, ref)}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
        disabled={disabled}
        onClick={() => (open ? close() : openList())}
        onKeyDown={onKeyDown}
        // Space activates a native button on keyup; it is handled on keydown.
        onKeyUp={(e) => { if (e.key === ' ') e.preventDefault() }}
        aria-invalid={error || undefined}
        className={mergeClassNames(TRIGGER, error ? INVALID : VALID)}
        {...rest}
      >
        <span className={mergeClassNames('flex-1 truncate', selected ? 'text-[var(--text-primary)]' : 'text-[var(--text-faint)]')}>
          {selected ? selected.label : placeholder}
        </span>
        <CaretDown size={16} aria-hidden="true" className="shrink-0 text-[var(--text-secondary)]" />
      </button>
    </Menu>
  )
})

export default Select
