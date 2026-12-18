import { memo } from 'react'

import { useBoardStore } from '../../store/boardStore'
import { useAuthStore } from '../../store/authStore'
import { useProfilePictureStore } from '../../store/profilePictureStore'
import { useSettingsStore } from '../../store/settingsStore'
import { selectCardLabels } from '../../store/selectors'
import { usePresenceStore } from '../../store/presenceStore'
import { othersOnCard } from '../../store/presence'
import { useCardSelection, useCardContextMenu } from '../../store/cardSelection'
import { useCardMark } from '../../store/composerMarks'
import { isTouchEvent } from '../../utils/pointerType'
import { useShallow } from 'zustand/react/shallow'
import { useAgentStore } from '../../store/agentStore'
import { activityState } from '../../store/agentSessions'
import { useNow } from '../../hooks/useNow'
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
  // Your own picture, drawn only on your circles (CardVisual takes it as a
  // prop: it is prerendered on marketing pages and can't read a store).
  const picture = useProfilePictureStore((s) => s.picture)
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

  // An agent session's board: the card wears the agent face (`agent`), read
  // by its column's role. `agentLive`: the session is on this very card and
  // its derived state (activityState) is working — a done, stopped, paused,
  // errored, quiet or waiting session's cards stop looking worked on. The
  // session is read only while it is on this card, as a shallow set of
  // scalars, so other sessions' writes never re-render the card.
  const agentSessionId = useBoardStore((s) => s.boards?.[card.board_id]?.agent_session_id ?? null)
  const agent = !!agentSessionId
  const agentRole = useBoardStore((s) => (agent ? s.columns?.[card.column_id]?.agent_role ?? null : null))
  const onCard = useAgentStore(useShallow((s) => {
    if (agentRole !== 'doing') return null
    const session = s.sessions?.[agentSessionId]
    if (!session || session.current_card_id !== card.id) return null
    const { status, updated_at, resumes_at, waiting_for, needs_you_count } = session
    return { status, updated_at, resumes_at, waiting_for, needs_you_count }
  }))
  // The clock's tick: once a second on the session's current card; every 30 s
  // on another doing card, so its minutes so far keep counting; none elsewhere.
  const now = useNow(onCard ? 1000 : agentRole === 'doing' ? 30000 : null)
  const agentLive = !!onCard && activityState(onCard, now) === 'working'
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
      agent={agent}
      agentRole={agentRole}
      agentLive={agentLive}
      now={now}
      onDismissNeedsYou={dismissNeedsYou}
      labels={labels}
      profile={profile}
      picture={picture}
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
