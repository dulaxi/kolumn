import { memo, useState, useEffect } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import Card from './Card'
import AICardSkeleton from './AICardSkeleton'
import { isAIBuilding } from '../../lib/toolExecutor'
import { useGhostHoverStore } from '../../store/ghostHoverStore'
import { useSettingsStore } from '../../store/settingsStore'
import { useBoardStore } from '../../store/boardStore'

export default memo(function SortableCard({ card, onClick, onComplete, isSelected }) {
  const [showSkeleton, setShowSkeleton] = useState(() => isAIBuilding(card.id))

  useEffect(() => {
    if (showSkeleton) {
      const timer = setTimeout(() => setShowSkeleton(false), 1500)
      return () => clearTimeout(timer)
    }
  }, [showSkeleton])

  const setHoverCard = useGhostHoverStore((s) => s.setHoverCard)
  const clearHoverCard = useGhostHoverStore((s) => s.clearHoverCard)

  const onGhostEnter = () => {
    if (!useSettingsStore.getState().isGhostArmed(card.board_id)) return
    if (useBoardStore.getState()._isDragging) return
    setHoverCard(card.id)
  }
  const onGhostLeave = () => clearHoverCard()

  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: card.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  }

  if (showSkeleton) {
    return (
      <div ref={setNodeRef} style={style}>
        <AICardSkeleton />
      </div>
    )
  }

  // The keyboard handle is the card's own open button (audit A2/A3). It is
  // the activator, so Space on it picks the card up while Enter still opens
  // it, and keys on the card's other buttons never start a drag; it carries
  // dnd-kit's instructions (aria-describedby) and pressed-while-dragging.
  // It stays a plain button — no "sortable" role description over "button".
  // The wrapper no longer takes dnd-kit's role / tabIndex, so a card is one
  // tab stop, not an inert outer one plus the button.
  const dragHandle = {
    ref: setActivatorNodeRef,
    'aria-describedby': attributes['aria-describedby'],
    'aria-pressed': attributes['aria-pressed'],
  }

  // One wrapper for every device: the whole card is the drag handle. On
  // touch, useBoardDnd's TouchSensor (200ms delay, 8px tolerance) makes that
  // a long-press, so a quick swipe still scrolls the list. Touch screens
  // (phone or tablet) suppress text selection and the iOS callout so the
  // long-press reads as a pick-up (or, lifted in place, opens the card menu).
  return (
    <div ref={setNodeRef} style={style} {...listeners} className="rounded-2xl pointer-coarse:select-none pointer-coarse:[-webkit-touch-callout:none]" onMouseEnter={onGhostEnter} onMouseLeave={onGhostLeave}>
      <Card card={card} onClick={onClick} onComplete={onComplete} isSelected={isSelected} selectable dragHandle={dragHandle} />
    </div>
  )
})
