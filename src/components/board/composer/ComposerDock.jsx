// The board composer's dock, and the way to put it away (owner's pick
// 2026-12-12, "5d" in the composer-hide sandbox; DESIGN.md §6).
//
// A short grab bar above the bar shows while the pointer is over the dock
// (always on touch screens, and whenever it has keyboard focus). Dragging it
// down, or clicking it, slides the composer off the bottom edge; once the
// slide has finished the dock leaves the layout and the board gets the room.
// A small handle at the bottom edge — click, drag up, or ⌘J — brings it back.
// The choice is remembered (settingsStore `composerHidden`).
//
// Motion is transform + opacity only: the height change happens in one step,
// after the slide out and before the slide in, never as an animated height.
import { useEffect, useMemo, useRef, useState } from 'react'
import Tooltip from '../../ui/Tooltip'
import { useSettingsStore } from '../../../store/settingsStore'
import { useKeyboardShortcuts } from '../../../hooks/useKeyboardShortcuts'
import useReducedMotion from '../../../hooks/useReducedMotion'
import { DRAWER_MS } from '../../../constants/motion'
import { cn } from '../../../utils/cn'

// A drag past this many pixels counts; anything shorter is a click.
const DRAG_COMMIT = 40
const DRAG_SLOP = 4

const SLIDE = 'slide-motion transition-[translate,opacity] duration-(--dur-drawer) ease-(--ease-drawer)'
const FADE = 'transition-opacity duration-(--dur-overlay-in) ease-(--ease-enter)'
const FOCUS = 'focus-visible:outline-1 focus-visible:outline-[var(--fill-accent)]'

// Pointer drag along y with a click fallback. `onDrag` gets the live
// offset; `onRelease` the final one. A release that moved is not a click.
function useDrag({ onDrag, onRelease, onClick }) {
  const start = useRef(null)
  const moved = useRef(false)
  const last = useRef(0)
  return {
    onPointerDown: (e) => {
      start.current = e.clientY
      moved.current = false
      last.current = 0
      e.currentTarget.setPointerCapture?.(e.pointerId)
    },
    onPointerMove: (e) => {
      if (start.current == null) return
      last.current = e.clientY - start.current
      if (Math.abs(last.current) > DRAG_SLOP) moved.current = true
      if (moved.current) onDrag(last.current)
    },
    onPointerUp: () => {
      if (start.current == null) return
      start.current = null
      if (moved.current) onRelease(last.current)
    },
    onPointerCancel: () => { start.current = null; if (moved.current) onRelease(0) },
    onClick: () => {
      if (moved.current) { moved.current = false; return }
      onClick()
    },
  }
}

export default function ComposerDock({ dockRef, children }) {
  const hidden = useSettingsStore((s) => s.composerHidden)
  const setHidden = useSettingsStore((s) => s.setComposerHidden)
  const reduced = useReducedMotion()
  // `collapsed` trails `hidden`: true once the dock has left the layout.
  const [collapsed, setCollapsed] = useState(hidden)
  const [drag, setDrag] = useState(0)
  const content = useRef(null)
  const timer = useRef(null)
  const frame = useRef(null)
  useEffect(() => () => { clearTimeout(timer.current); cancelAnimationFrame(frame.current) }, [])

  const hide = () => {
    clearTimeout(timer.current)
    setDrag(0)
    setHidden(true)
    if (reduced) setCollapsed(true)
    else timer.current = setTimeout(() => setCollapsed(true), DRAWER_MS)
  }
  // Back in the layout first, still below the edge; the slide up starts on
  // the next frame so the browser has a starting position to animate from.
  const show = (focus = false) => {
    clearTimeout(timer.current)
    setCollapsed(false)
    const reveal = () => {
      setHidden(false)
      if (focus) timer.current = setTimeout(() => content.current?.querySelector('textarea')?.focus(), reduced ? 0 : DRAWER_MS)
    }
    if (reduced) reveal()
    else frame.current = requestAnimationFrame(() => { frame.current = requestAnimationFrame(reveal) })
  }

  // ⌘J focuses the composer (BoardComposer); while it is away, it comes back first.
  const shortcuts = useMemo(() => [{
    key: 'j',
    mod: true,
    allowInInput: true,
    when: () => hidden && !document.querySelector('[aria-modal="true"]'),
    handler: (e) => { e.preventDefault(); show(true) },
  }], [hidden]) // eslint-disable-line react-hooks/exhaustive-deps -- show reads refs and setters only
  useKeyboardShortcuts(shortcuts)

  const grabDrag = useDrag({
    onDrag: (dy) => setDrag(Math.max(0, dy)),
    onRelease: (dy) => (dy > DRAG_COMMIT ? hide() : setDrag(0)),
    onClick: hide,
  })
  const restoreDrag = useDrag({
    onDrag: () => {},
    onRelease: (dy) => { if (dy < -DRAG_SLOP * 2) show() },
    onClick: () => show(),
  })

  const grabBar = <span className="h-1 w-9 rounded-full bg-[var(--ink-soft)]" />
  const away = hidden || collapsed

  return (
    <div ref={dockRef} className="shrink-0">
      {collapsed ? (
        <div className="flex justify-center pb-[env(safe-area-inset-bottom)]">
          <Tooltip content="Show composer (⌘J)">
            <button
              type="button"
              aria-label="Show composer"
              {...restoreDrag}
              className={cn('h-6 w-20 flex items-center justify-center rounded-t-md touch-none hover:bg-[var(--fill-ghost-hover)] animate-fade-in-overlay', FOCUS)}
            >
              {grabBar}
            </button>
          </Tooltip>
        </div>
      ) : (
        <div
          ref={content}
          className={cn('group px-4 pb-[env(safe-area-inset-bottom)]', !drag && SLIDE, away && 'translate-y-full opacity-0 pointer-events-none')}
          style={drag && !reduced ? { translate: `0 ${drag}px` } : undefined}
          inert={away || undefined}
        >
          <div className="flex justify-center pb-1.5">
            <Tooltip content="Hide composer">
              <button
                type="button"
                aria-label="Hide composer"
                {...grabDrag}
                className={cn(
                  'h-4 w-14 flex items-center justify-center rounded-md cursor-grab active:cursor-grabbing touch-none',
                  'opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(pointer:coarse)]:opacity-100',
                  drag > 0 && 'opacity-100',
                  FADE, FOCUS,
                )}
              >
                {grabBar}
              </button>
            </Tooltip>
          </div>
          {children}
        </div>
      )}
    </div>
  )
}
