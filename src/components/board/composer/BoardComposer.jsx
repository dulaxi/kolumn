import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { format, parseISO } from 'date-fns'
import { useDroppable } from '@dnd-kit/core'
import { ArrowElbowDownLeft, At, ClockCounterClockwise, Plus } from '@phosphor-icons/react'
import { COMPOSER_BAR, COMPOSER_DROP, COMPOSER_TEXT } from '../../../constants/composer'
import { parseQuickAdd, splitQuickAdd, guessIntent } from '../../../lib/composerParse'
import { applyEdit } from '../../../lib/composerEntities'
import { buildPrompt, findTools } from '../../../lib/composerTools'
import { runPillLoop } from '../../../lib/pillAgentLoop'
import { useBoardStore } from '../../../store/boardStore'
import { useAuthStore } from '../../../store/authStore'
import { useCardSelection, useSelectedCardIds } from '../../../store/cardSelection'
import { useComposerContext, useDroppedCardIds } from '../../../store/composerContext'
import { useSettingsStore } from '../../../store/settingsStore'
import { selectBoardLabels } from '../../../store/selectors'
import { isMacPlatform, useKeyboardShortcuts } from '../../../hooks/useKeyboardShortcuts'
import { showToast } from '../../../utils/toast'
import { logError } from '../../../utils/logger'
import { cn } from '../../../utils/cn'
import Button from '../../ui/Button'
import Kbd from '../../ui/Kbd'
import Textarea from '../../ui/Textarea'
import Menu from '../../ui/Menu'
import LetterWave from '../../ui/LetterWave'
import ComposerHighlight from './ComposerHighlight'
import ToolsMenu from './ToolsMenu'
import SlashPanel from './SlashPanel'
import MentionPanel from './MentionPanel'
import ComposerChips from './ComposerChips'
import PlusMenu from './PlusMenu'
import CommandForm from './CommandForm'
import CreateToolDialog from './CreateToolDialog'
import useComposerTools from './useComposerTools'
import useMentions from './useMentions'
import useComposerFiles from './useComposerFiles'
import makeComposerKeyHandler from './composerKeys'
import { commandSummary } from './commandLayout'
import { recent, remember, entryText, highlightTokens, mergeTokens } from './composerBar'

// The textarea and its highlight mirror wear exactly these classes, so the
// blue tokens sit under the right glyphs.
const FIELD = cn(COMPOSER_TEXT, 'block max-h-40 overflow-y-auto whitespace-pre-wrap break-words')

const NO_TOKENS = []

const flip = (intent) => (intent === 'ask' ? 'card' : 'ask')

/**
 * The docked board composer: one line at the bottom of a board that adds
 * cards (dates and #labels understood, in blue) or asks Kolumn through the
 * pill's agent loop. Results come back as toasts.
 */
export default function BoardComposer({ boardId, onOpenInstructions, selectionSlot = null }) {
  const [text, setText] = useState('')
  const [entities, setEntities] = useState([])
  const [override, setOverride] = useState(null)
  const [running, setRunning] = useState(false)
  const [focused, setFocused] = useState(false)
  // The one open composer overlay: 'recent' | 'plus' | 'tools' | 'mention' (the slash
  // list is derived from the text and yields to any of these).
  const [overlay, setOverlay] = useState(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [caret, setCaret] = useState(null)
  const caretRef = useRef(null)
  const runningRef = useRef(false)
  const inputRef = useRef(null)
  const mirrorRef = useRef(null)
  const recentRef = useRef(null)

  const boardName = useBoardStore((s) => s.boards[boardId]?.name)
  const columns = useBoardStore((s) => s.columns)
  const cards = useBoardStore((s) => s.cards)
  const boardLabels = useBoardStore(selectBoardLabels(boardId))
  const selectedIds = useSelectedCardIds(boardId)
  const droppedIds = useDroppedCardIds(boardId)
  const attached = useComposerFiles(boardId)
  const { setNodeRef: dropRef, isOver, active: dragged } = useDroppable({ id: COMPOSER_DROP })
  const userTools = useSettingsStore((s) => s.userTools)

  const firstColumn = useMemo(() => {
    let first = null
    for (const id in columns) {
      const c = columns[id]
      if (c.board_id === boardId && (!first || c.position < first.position)) first = c
    }
    return first
  }, [columns, boardId])

  const columnTitles = useMemo(
    () => Object.values(columns).filter((c) => c.board_id === boardId).sort((a, b) => a.position - b.position).map((c) => c.title),
    [columns, boardId],
  )
  const cardTitles = useMemo(
    () => Object.values(cards).filter((c) => c.board_id === boardId).map((c) => c.title).sort((a, b) => a.localeCompare(b)),
    [cards, boardId],
  )

  const focusBar = useCallback(() => inputRef.current?.focus(), [])
  // Writes the bar; `caret` (optional) is where the cursor lands after render.
  const setBar = (nextText, nextEntities, caret) => {
    setText(nextText)
    setEntities(nextEntities)
    setOverride(null)
    tools.edited()
    mention.edited()
    if (caret != null) caretRef.current = caret
    setCaret(caret ?? nextText.length)
  }
  const tools = useComposerTools({
    text, entities, setBar, overlay, userTools, firstTitle: firstColumn?.title, focusBar,
  })
  const mention = useMentions({ boardId, text, entities, caret, overlay, setOverlay, setBar })
  const { command, slash } = tools
  const openOverlay = (name) => (o) => setOverlay((cur) => (o ? name : cur === name ? null : cur))

  const empty = !text.trim()
  const commandEntity = entities.find((e) => e.kind === 'command')
  // Anything the bar is asking *about* (a mention, a dropped card, a file)
  // makes it an ask; a plain line still guesses.
  const hasContext = entities.length > 0 || droppedIds.length > 0 || attached.files.length > 0
  const intent = override ?? (hasContext ? 'ask' : guessIntent(text))

  // Picked cards first, then the ones dropped on the bar; each once.
  const contextIds = useMemo(() => [...selectedIds, ...droppedIds.filter((id) => !selectedIds.includes(id))], [selectedIds, droppedIds])
  const contextCards = contextIds.map((id) => ({ id, title: cards[id]?.title ?? '' }))
  const contextTitles = contextCards.map((c) => c.title)
  const dropLook = isOver && Boolean(dragged && cards[dragged.id])
  const removeCard = (id) => {
    if (selectedIds.includes(id)) useCardSelection.getState().toggle(boardId, id)
    useComposerContext.getState().remove(id)
  }

  const labelText = (label) => boardLabels.find((l) => l.text.toLowerCase() === label)?.text ?? label

  const parts = useMemo(() => (empty ? [] : splitQuickAdd(text)), [text, empty])
  const single = parts.length === 1 ? parseQuickAdd(parts[0], new Date()) : null

  const tokens = useMemo(() => {
    // The /word being typed in the slash list is blue; otherwise dates and
    // labels (card intent) plus any command or mention entities.
    if (slash.open) return [{ start: 0, end: text.length, kind: 'command' }]
    const parsed = !empty && intent === 'card' ? highlightTokens(text) : NO_TOKENS
    return entities.length ? mergeTokens(parsed, entities) : parsed
  }, [text, empty, intent, entities, slash.open])
  const highlighting = tokens.length > 0 && !running

  let hint = null
  if (!empty && !running) {
    if (intent === 'ask') hint = 'Ask Kolumn'
    else if (firstColumn && parts.length > 1) hint = `${parts.length} new cards in ${firstColumn.title}`
    else if (firstColumn && single) {
      hint = `New card in ${firstColumn.title}`
      if (single.dueDate) hint += ` · ${format(parseISO(single.dueDate), 'EEE, MMM d')}`
      for (const l of single.labels) hint += ` · ${labelText(l)}`
    }
  }

  const syncScroll = () => {
    if (mirrorRef.current && inputRef.current) mirrorRef.current.scrollTop = inputRef.current.scrollTop
  }
  // Also after each render: the mirror mounts, and the text grows, mid-scroll.
  // A pending caret (after a token was inserted or removed) lands here too.
  useLayoutEffect(() => {
    if (caretRef.current != null && inputRef.current) {
      inputRef.current.setSelectionRange(caretRef.current, caretRef.current)
      caretRef.current = null
    }
    syncScroll()
  })

  const shortcuts = useMemo(() => [{
    key: 'j',
    mod: true,
    allowInInput: true,
    // An open dialog keeps the keyboard; ⌘J never pulls focus out of it.
    when: () => !document.querySelector('[aria-modal="true"]'),
    handler: (e) => { e.preventDefault(); inputRef.current?.focus() },
  }], [])
  useKeyboardShortcuts(shortcuts)

  // A keyboard-opened recent list starts on its first row.
  useEffect(() => {
    if (overlay === 'recent') recentRef.current?.querySelector('[data-menu-item]')?.focus()
  }, [overlay])

  const addCards = async (value) => {
    if (!firstColumn) {
      showToast.error('Add a section first')
      return
    }
    const list = splitQuickAdd(value)
    const addCard = useBoardStore.getState().addCard
    // addCard returns null without throwing (rate limit, missing board) and
    // says why itself; parts it refused stay in the bar to try again.
    const failed = []
    for (const part of list) {
      const { title, dueDate, labels } = parseQuickAdd(part, new Date())
      const id = await addCard(boardId, firstColumn.id, { title, dueDate, labelSpecs: labels.map(labelText) })
      if (!id) failed.push(part)
    }
    const added = list.length - failed.length
    if (added) {
      showToast.success(added === 1 ? `Added to ${firstColumn.title}` : `Added ${added} cards to ${firstColumn.title}`)
    }
    remember(value)
    setBar(failed.join('\n'), [])
  }

  // The old quick-add pill's call, unchanged; its answer comes back as a
  // toast instead of a notice above the pill.
  const ask = async (value, shown = value) => {
    runningRef.current = true
    setRunning(true)
    remember(shown)
    setBar('', [])
    useComposerContext.getState().clear()
    attached.reset()
    try {
      const today = new Intl.DateTimeFormat('en-CA', {
        year: 'numeric', month: '2-digit', day: '2-digit',
      }).format(new Date())
      useAuthStore.getState().markOnboardingStep('ai')
      const { finalText, rows, error } = await runPillLoop(
        { text: value, boardId, boardName, today },
        { onProgress: () => {} },
      )
      if (error) {
        showToast.error(/daily limit/i.test(error) ? `${error} Upgrade from Settings → Plan.` : error)
      } else if (rows?.some((r) => !r.ok)) {
        // As the pill: a failed step is never silent, even without narration.
        showToast.error(finalText?.trim() || 'Some steps failed')
      } else if (finalText?.trim()) {
        showToast.info(finalText.trim())
      } else {
        showToast.success('Done')
      }
    } catch (err) {
      logError('[BoardComposer]', err)
      showToast.error('Something went wrong')
    }
    runningRef.current = false
    setRunning(false)
    inputRef.current?.focus()
  }

  // What goes along with an ask: the cards (picked + dropped) and file names.
  const context = { contextCards: contextTitles, files: attached.names }

  const runCommand = () => {
    if (!command || runningRef.current || attached.uploading) return
    const { tool, values } = command
    if (tool.blanks.some((b) => !values[b.key])) return
    tools.leave()
    ask(buildPrompt({ tool, values, text, entities, ...context }), { shown: commandSummary(tool, values), tool: tool.cmd, values })
  }

  const submit = (flipped = false) => {
    if (command) return runCommand()
    const value = text.trim()
    if (!value || runningRef.current || attached.uploading) return
    const tool = commandEntity && findTools('', userTools).find((t) => t.cmd === commandEntity.id)
    if (tool) return ask(buildPrompt({ tool, values: {}, text, entities, ...context }), { shown: value, tool: tool.cmd, values: {} })
    const chosen = flipped ? flip(intent) : intent
    if (flipped) setOverride(chosen)
    if (chosen === 'ask') ask(buildPrompt({ text, entities, ...context }), value)
    else addCards(value)
  }

  const onKeyDown = makeComposerKeyHandler({
    text, entities, running, hasRecent: recent.length > 0, setBar,
    slashKeys: tools.slashKeys, mentionKeys: mention.keys, submit, openRecent: () => setOverlay('recent'),
  })

  const onChange = (e) => {
    const next = e.target.value
    const nextEntities = applyEdit(text, next, entities)
    const at = e.target.selectionStart
    setEntities(nextEntities)
    setText(next)
    setCaret(at)
    setOverride(null)
    tools.edited()
    mention.edited()
    mention.sync(next, at, nextEntities)
  }
  const onSelect = (e) => {
    const at = e.target.selectionStart
    setCaret(at)
    mention.sync(text, at, entities)
  }
  // The "@" button: put an @ at the caret and open the list.
  const startMention = () => {
    const next = mention.start(caret ?? text.length)
    setBar(next.text, applyEdit(text, next.text, entities), next.caret)
    setOverlay('mention')
    inputRef.current?.focus()
  }

  // Recalling a command entry puts the command back: its form (with the
  // values it ran with) or its token in the bar; plain entries are text.
  const pick = (entry) => {
    setOverlay(null)
    const tool = typeof entry === 'string' ? null : findTools('', userTools).find((t) => t.cmd === entry.tool)
    if (tool?.blanks.length) {
      setBar('', [])
      tools.pick(tool, true, entry.values)
    } else if (tool && entry.shown.startsWith(tool.cmd)) {
      const end = tool.cmd.length
      const shown = entry.shown === tool.cmd ? `${tool.cmd} ` : entry.shown
      setBar(shown, [{ start: 0, end, kind: 'command', id: tool.cmd, label: tool.cmd }], shown.length)
    } else {
      setBar(entryText(entry), [])
    }
    inputRef.current?.focus()
  }

  const placeholder = running
    ? ''
    : dropLook
      ? 'Drop to ask about this card'
      : contextIds.length === 1
        ? 'Ask about this card'
        : contextIds.length > 1
          ? `Ask about these ${contextIds.length} cards`
          : 'Add a card, or ask Kolumn'
  const showKeyHint = !text && !focused && !running

  return (
    <div className="w-full max-w-3xl mx-auto">
      {/* One 46px line: 8px padding + 1 + the 28px button + 1 + 8. */}
      <div
        ref={dropRef}
        data-composer-drop={dropLook || undefined}
        className={cn(
          COMPOSER_BAR, 'relative p-2',
          dropLook && '!shadow-none outline-dashed outline-[1.5px] outline-[var(--border-mark)] bg-[var(--label-blue-bg)]',
        )}
      >
        {/* The recent list hangs off the bar's top-left corner. */}
        <div ref={recentRef} className="absolute left-0 top-0">
          <Menu
            open={overlay === 'recent'}
            onOpenChange={(o) => { if (!o) { setOverlay(null); inputRef.current?.focus() } }}
            placement="top-start"
            panelClassName="w-[380px]"
            panel={recent.map((r) => (
              <Menu.Item key={entryText(r)} icon={<ClockCounterClockwise />} onSelect={() => pick(r)}>
                {entryText(r)}
              </Menu.Item>
            ))}
          >
            <span className="block w-px h-px" />
          </Menu>
        </div>

        {slash.open && (
          <SlashPanel items={slash.items} active={slash.active} onPick={(t) => tools.pick(t, true)} onHover={slash.setActive} />
        )}

        {mention.open && (
          <MentionPanel groups={mention.groups} active={mention.active} onPick={mention.pick} onHover={mention.setActive} />
        )}

        <div className="flex items-end gap-2 py-px">
          <ComposerChips
            cards={contextCards}
            files={attached.files}
            onRemoveCard={removeCard}
            onRemoveFile={attached.remove}
          />
          <div className="relative flex-1 min-w-0">
            {command && (
              <CommandForm
                key={command.tool.cmd}
                tool={command.tool}
                values={command.values}
                columns={columnTitles}
                cards={cardTitles}
                onChange={tools.setValue}
                onLeave={tools.leave}
                onRun={runCommand}
              />
            )}
            {!command && highlighting && <ComposerHighlight ref={mirrorRef} text={text} tokens={tokens} className={FIELD} />}
            {!command && running && (
              <div aria-hidden="true" className={cn(FIELD, 'absolute inset-0 pointer-events-none text-[var(--text-muted)]')}>
                <LetterWave text="Working" />
              </div>
            )}
            {/* Bare Textarea grows with the text; FIELD caps it at max-h-40. */}
            {!command && <Textarea
              ref={inputRef}
              variant="bare"
              autoGrow
              rows={1}
              value={text}
              readOnly={running}
              aria-busy={running || undefined}
              aria-label="Board composer"
              placeholder={placeholder}
              onChange={onChange}
              onKeyDown={onKeyDown}
              onScroll={syncScroll}
              onSelect={onSelect}
              onFocus={() => setFocused(true)}
              onBlur={() => { setFocused(false); mention.close() }}
              className={cn(FIELD, 'relative', highlighting && 'text-transparent caret-[var(--text-primary)]')}
            />}
          </div>

          {showKeyHint && !command && (
            <span aria-hidden="true" className="flex items-center gap-1 h-control shrink-0">
              <Kbd>{isMacPlatform() ? '⌘' : 'Ctrl'}</Kbd>
              <Kbd>J</Kbd>
            </span>
          )}
          {!command && !empty && intent === 'card' && !running ? (
            <Button size="icon-sm" aria-label="Add card" onClick={() => submit()} className="shrink-0">
              <Plus size={20} />
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Send"
              disabled={command ? command.tool.blanks.some((b) => !command.values[b.key]) : empty || running || attached.uploading}
              onClick={() => submit()}
              className="shrink-0"
            >
              <ArrowElbowDownLeft size={20} />
            </Button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1 mt-1.5 min-w-0">
        <PlusMenu
          open={overlay === 'plus'}
          onOpenChange={openOverlay('plus')}
          onFiles={attached.add}
          onInstructions={onOpenInstructions}
        />
        <ToolsMenu
          open={overlay === 'tools'}
          onOpenChange={openOverlay('tools')}
          userTools={userTools}
          onPick={(t) => { setOverlay(null); tools.pick(t, false) }}
          onCreate={() => { setOverlay(null); setCreateOpen(true) }}
        />
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Mention"
          disabled={Boolean(command) || running}
          onClick={startMention}
        >
          <At size={20} />
        </Button>
        {selectionSlot}
        {hint && (
          <span className="min-w-0 truncate text-body text-[var(--text-secondary)]">{hint}</span>
        )}
      </div>
      <CreateToolDialog open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  )
}
