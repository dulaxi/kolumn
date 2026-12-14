import { useState, useRef, useEffect, cloneElement, isValidElement } from 'react'
import { createPortal } from 'react-dom'
import { OVERLAY_EXIT_MS } from '../../constants/motion'

// Gap between trigger and tip (the old mb-2/mt-2 offset).
const GAP = 8

// The tip is portaled to document.body and fixed-positioned from the
// trigger's rect. An in-place absolute tip gets clipped by any overflow
// ancestor — kanban cards inside the column's overflow-y-auto list were
// cutting off assignee names. Same escape hatch as WorkspaceDropdown's
// portaled panel.
const POSITION = {
  top:    (r) => ({ left: r.left + r.width / 2, top: r.top - GAP,          transform: 'translate(-50%, -100%)' }),
  bottom: (r) => ({ left: r.left + r.width / 2, top: r.bottom + GAP,       transform: 'translate(-50%, 0)' }),
  left:   (r) => ({ left: r.left - GAP,         top: r.top + r.height / 2, transform: 'translate(-100%, -50%)' }),
  right:  (r) => ({ left: r.right + GAP,        top: r.top + r.height / 2, transform: 'translate(0, -50%)' }),
}


// claude.ai's tooltip (parity audit, 2026-12-09): 13px regular, a small
// shadow, no arrow, and an optional keyboard shortcut after the label in 12px
// at 57% — e.g. <Tooltip content="Search" shortcut="⌘K">.
export default function Tooltip({
  content,
  shortcut,
  placement = 'top',
  delay = 400,
  disabled = false,
  children,
}) {
  const [open, setOpen] = useState(false)
  const [exiting, setExiting] = useState(false)
  const [pos, setPos] = useState(null)
  const timer = useRef(null)
  const exitTimer = useRef(null)
  const anchorRef = useRef(null)
  // Set by a touch press: the tap's compatibility mouseenter and focus that
  // follow must not raise the tip. A mouse or pen pointer clears it.
  const touched = useRef(false)
  // A popup trigger (aria-haspopup) whose popup is open (aria-expanded)
  // shows no tip: it would cover the menu. Once it collapses the tip waits
  // for the next hover. A plain disclosure (an inline field) keeps its tip.
  const popup = isValidElement(children) ? children.props['aria-haspopup'] : undefined
  const expanded = isValidElement(children) && children.props['aria-expanded'] === true &&
    popup != null && popup !== false && popup !== 'false'

  useEffect(() => {
    if (!expanded) return
    clearTimeout(timer.current)
    clearTimeout(exitTimer.current)
    setOpen(false)
    setExiting(false)
  }, [expanded])

  useEffect(() => () => {
    clearTimeout(timer.current)
    clearTimeout(exitTimer.current)
  }, [])

  // Track the trigger while open so the tip follows scrolls/resizes
  // (capture=true catches nested scroll containers like the column list).
  useEffect(() => {
    if (!open) return
    const update = () => {
      const rect = anchorRef.current?.getBoundingClientRect()
      if (rect) setPos((POSITION[placement] || POSITION.top)(rect))
    }
    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update, true)
      window.removeEventListener('resize', update)
    }
  }, [open, placement])

  if (!content || disabled) return children

  const show = () => {
    if (touched.current || expanded) return
    clearTimeout(timer.current)
    clearTimeout(exitTimer.current)
    setExiting(false)
    timer.current = setTimeout(() => {
      const rect = anchorRef.current?.getBoundingClientRect()
      if (rect) setPos((POSITION[placement] || POSITION.top)(rect))
      setOpen(true)
    }, delay)
  }
  const hide = () => {
    clearTimeout(timer.current)
    clearTimeout(exitTimer.current)
    if (!open) return
    // Deferred unmount so the fade-out can play (mirrors Popover).
    setExiting(true)
    exitTimer.current = setTimeout(() => {
      setOpen(false)
      setExiting(false)
    }, OVERLAY_EXIT_MS)
  }

  const notePointer = (e) => {
    touched.current = e.pointerType === 'touch'
    if (touched.current) hide()
  }

  const triggerProps = {
    onMouseEnter: show,
    onMouseLeave: hide,
    onFocus: show,
    onBlur: hide,
    onPointerEnter: notePointer,
    onPointerDown: notePointer,
  }

  const trigger = isValidElement(children)
    ? cloneElement(children, {
        ...triggerProps,
        onMouseEnter: (e) => { children.props.onMouseEnter?.(e); show() },
        onMouseLeave: (e) => { children.props.onMouseLeave?.(e); hide() },
        onFocus: (e) => { children.props.onFocus?.(e); show() },
        onBlur: (e) => { children.props.onBlur?.(e); hide() },
        onPointerEnter: (e) => { children.props.onPointerEnter?.(e); notePointer(e) },
        onPointerDown: (e) => { children.props.onPointerDown?.(e); notePointer(e) },
      })
    : <span {...triggerProps}>{children}</span>

  return (
    <span ref={anchorRef} className="relative inline-flex">
      {trigger}
      {open && pos && !expanded && createPortal(
        // Outer span owns the fixed positioning transform; the inner span
        // plays animate-tooltip-in. Keeping them separate stops the keyframe's
        // transform from overriding the positioning transform mid-animation.
        <span
          style={{ position: 'fixed', left: pos.left, top: pos.top, transform: pos.transform, zIndex: 90 }} // above nested modals; see Modal.jsx's z ladder
          className="pointer-events-none"
        >
          <span
            role="tooltip"
            className={`relative flex items-center gap-2 px-2 py-[3px] text-footnote font-normal text-[var(--tooltip-fg)] bg-[var(--tooltip-bg)] rounded-md shadow-sm whitespace-nowrap ${exiting ? 'animate-tooltip-out' : 'animate-tooltip-in'}`}
          >
            {content}
            {shortcut && <span className="text-caption opacity-[0.57]">{shortcut}</span>}
          </span>
        </span>,
        document.body,
      )}
    </span>
  )
}
