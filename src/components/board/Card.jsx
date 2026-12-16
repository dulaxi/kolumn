import { memo } from 'react'

import { useBoardStore } from '../../store/boardStore'
import { useAuthStore } from '../../store/authStore'
import { useSettingsStore } from '../../store/settingsStore'
import { selectCardLabels } from '../../store/selectors'
import { usePresenceStore } from '../../store/presenceStore'
import { othersOnCard } from '../../store/presence'
import { useCardSelection, useCardContextMenu } from '../../store/cardSelection'
import { useCardMark } from '../../store/composerMarks'
import { isTouchEvent } from '../../utils/pointerType'
import { useAgentStore } from '../../store/agentStore'
import CardVisual from './CardVisual'

// Thin store-reading wrapper around CardVisual (the pure presentational
// shell). This file is where all the "how does a card get its data" wiring
// lives — Zustand reads, the complete-toggle write, presence lookup. Keep it
// that way: anything that needs a store, Supabase, or the browser belongs
// here, not in CardVisual, which marketing pages also render at prerender
// time in Node.
export default memo(function Card({ card, onClick, onComplete, isSelected, iconOverride, ghost, selectable = false, dragHandle }) {
  const labels = useBoardStore(selectCardLabels(card.id))
  const updateCard = useBoardStore((s) => s.updateCard)
  const profile = useAuthStore((s) => s.profile)
  const font = useSettingsStore((s) => s.font)
  const labelStyle = useSettingsStore((s) => s.labelStyle)
  const toggleLabelStyle = useSettingsStore((s) => s.toggleLabelStyle)
  const iconStyle = useSettingsStore((s) => s.iconStyle)
  const toggleIconStyle = useSettingsStore((s) => s.toggleIconStyle)
  // While ghost mode is armed for this board, the card surfaces swap: default
  // becomes the page colour and hover lifts to the card colour.
  const ghostArmed = useSettingsStore((s) => !!s.ghostBoards?.[card.board_id])

  const presenceByCard = usePresenceStore((s) => s.byCard)
  // Teammates currently on this card (excludes you) — shown as haloed avatars
  // in the card's avatar row, not a whole-card ring.
  const watchers = othersOnCard(presenceByCard, card.id, profile?.id)

  const handleToggleChecklistItem = (updatedChecklist) => {
    updateCard(card.id, { checklist: updatedChecklist })
  }

  // Picking (⌘/Ctrl/Shift-click) and the right-click menu are the board's
  // alone: SortableCard opts in with `selectable`. Elsewhere (chat cards) a
  // modifier-click just opens the card and right-click is the browser's own
  // menu. Ghost cards are never picked.
  const canPick = selectable && !ghost

  // Picked cards look like the open card (mauve-cream); the two never need
  // telling apart.
  const picked = useCardSelection((s) => canPick && s.boardId === card.board_id && s.ids.includes(card.id))

  // The composer's preview / working / answer ring for this card.
  const mark = useCardMark(card.id)

  // An agent session's board: is this card in its `doing` column while the
  // session is still working (the agent is on it)? A done or stopped session's
  // cards stop looking worked on. Booleans, so only a change in those facts
  // re-renders the card.
  const agentSessionId = useBoardStore((s) => s.boards?.[card.board_id]?.agent_session_id ?? null)
  const inDoing = useBoardStore((s) => !!agentSessionId && s.columns?.[card.column_id]?.agent_role === 'doing')
  const sessionWorking = useAgentStore((s) => !!agentSessionId && s.sessions?.[agentSessionId]?.status === 'working')
  const agentDoing = inDoing && sessionWorking
  const dismissNeedsYou = useAgentStore((s) => s.dismissNeedsYou)

  // A modifier-click picks the card instead of opening it. A finger has no
  // modifier keys: once a long press has started a selection, a tap (decided
  // per event, so a mouse on a tablet still opens cards) adds or removes
  // cards until it's empty again.
  const handleClick = (id, e) => {
    if (canPick && ((e && (e.metaKey || e.ctrlKey || e.shiftKey)) || (isTouchEvent(e) && boardHasSelection(card.board_id)))) {
      useCardSelection.getState().toggle(card.board_id, id)
      return
    }
    onClick?.(id)
  }

  const handleContextMenu = (e) => {
    if (useBoardStore.getState()._isDragging) return
    e.preventDefault()
    useCardContextMenu.getState().openAt(card.id, e.clientX, e.clientY)
  }

  return (
    <CardVisual
      card={card}
      onClick={handleClick}
      onContextMenu={canPick ? handleContextMenu : undefined}
      onComplete={onComplete}
      isSelected={isSelected || picked}
      iconOverride={iconOverride}
      ghost={ghost}
      mark={mark}
      agentDoing={agentDoing}
      onDismissNeedsYou={dismissNeedsYou}
      labels={labels}
      profile={profile}
      watchers={watchers}
      font={font}
      labelStyle={labelStyle}
      toggleLabelStyle={toggleLabelStyle}
      iconStyle={iconStyle}
      toggleIconStyle={toggleIconStyle}
      onToggleChecklistItem={handleToggleChecklistItem}
      ghostArmed={ghostArmed}
      dragHandle={dragHandle}
    />
  )
})

// Whether this board has picked cards that still exist (useSelectedCardIds'
// rule, read at tap time so every card doesn't subscribe to the cards map).
function boardHasSelection(boardId) {
  const { boardId: selBoard, ids } = useCardSelection.getState()
  if (selBoard !== boardId) return false
  const cards = useBoardStore.getState().cards
  return ids.some((id) => cards[id])
}
