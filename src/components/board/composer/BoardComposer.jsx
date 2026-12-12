import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { format, parseISO } from 'date-fns'
import { At, ClockCounterClockwise, Microphone } from '@phosphor-icons/react'
import { CMD_TOKEN, COMPOSER_BAR, COMPOSER_TEXT } from '../../../constants/composer'
import { parseQuickAdd, splitQuickAdd, guessIntent } from '../../../lib/composerParse'
import { applyEdit } from '../../../lib/composerEntities'
import { buildPrompt, findTools } from '../../../lib/composerTools'
import { useBoardStore } from '../../../store/boardStore'
import { useComposerContext } from '../../../store/composerContext'
import { useSettingsStore } from '../../../store/settingsStore'
import { useSelectedCardIds } from '../../../store/cardSelection'
import { useKeyboardShortcuts } from '../../../hooks/useKeyboardShortcuts'
import useSpeechRecognition from '../../../hooks/useSpeechRecognition'
import { cn } from '../../../utils/cn'
import Button from '../../ui/Button'
import Textarea from '../../ui/Textarea'
import Menu from '../../ui/Menu'
import LetterWave from '../../ui/LetterWave'
import PixelKlay from '../../klay/PixelKlay'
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
import useContextCards from './useContextCards'
import useAgentRun from './useAgentRun'
import ScopeModePickers from './ScopeModePickers'
import AnswerLine from './AnswerLine'
import BarTrailing from './BarTrailing'
import VoiceInput from './VoiceInput'
import useBoardCards from './useBoardCards'
import useLivePreview from './useLivePreview'
import useQuickAdd from './useQuickAdd'
import makeComposerKeyHandler from './composerKeys'
import { commandSummary } from './commandLayout'
import { recent, remember, entryText, highlightTokens, mergeTokens } from './composerBar'

// The textarea and its highlight mirror wear exactly these classes, so the
// blue tokens sit under the right glyphs.
const FIELD = cn(COMPOSER_TEXT, 'block max-h-40 overflow-y-auto whitespace-pre-wrap break-words')

const NO_TOKENS = []

const flip = (intent) => (intent === 'ask' ? 'card' : 'ask')

// What the bar says while a run works: /sort names its section, another tool
// its catalog label, free text just "Working".
const workingLabel = (tool, values = {}) =>
  !tool ? 'Working' : tool.cmd === '/sort' && values.column ? `Sorting cards in ${values.column}` : tool.label

/**
 * The docked board composer: one line at the bottom of a board that adds
 * cards (dates and #labels understood, in blue) or asks Kolumn through the
 * pill's agent loop (useAgentRun): rings on the cards it changes, the reply
 * as an answer line, Undo as a toast.
 */
export default function BoardComposer({ boardId, onOpenInstructions, selectionSlot = null }) {
  const [text, setText] = useState('')
  const [entities, setEntities] = useState([])
  const [override, setOverride] = useState(null)
  const [focused, setFocused] = useState(false)
  // The one open composer overlay: 'recent' | 'plus' | 'tools' | 'mention' |
  // 'scope' | 'mode' (the slash list is derived from the text and yields to
  // any of these).
  const [overlay, setOverlay] = useState(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [caret, setCaret] = useState(null)
  const caretRef = useRef(null)
  const inputRef = useRef(null)
  const mirrorRef = useRef(null)
  const recentRef = useRef(null)

  const boardName = useBoardStore((s) => s.boards[boardId]?.name)
  const columns = useBoardStore((s) => s.columns)
  const cards = useBoardStore((s) => s.cards)
  const attached = useComposerFiles(boardId)
  const userTools = useSettingsStore((s) => s.userTools)
  const mode = useSettingsStore((s) => s.composerMode)
  const selectedIds = useSelectedCardIds(boardId)
  // Selected cards with nothing picked means this board.
  const storedScope = useSettingsStore((s) => s.composerScope)
  const scope = storedScope === 'selected' && !selectedIds.length ? 'board' : storedScope
  const board = useBoardCards(boardId)
  // Ask first's Run shows the live preview's cards (filled in below).
  const previewNow = useRef(() => [])
  const agent = useAgentRun(boardId, { scope, previewIds: () => previewNow.current() })
  const running = agent.state === 'running'
  const ctx = useContextCards(boardId, agent.state !== 'idle', board)
  const voice = useSpeechRecognition()

  const quick = useQuickAdd(boardId)
  const { firstColumn, labelText } = quick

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
    agent.disarm()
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
  const hasContext = entities.length > 0 || ctx.dropped > 0 || attached.files.length > 0
  const intent = override ?? (hasContext ? 'ask' : guessIntent(text))

  // Free text that reads as an ask previews the cards it would touch.
  const preview = useLivePreview(boardId, text, intent === 'ask' && !running && !commandEntity && !command, board)
  previewNow.current = preview.current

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
  if (agent.answer && empty) hint = 'Type to ask a follow-up · Esc to clear'
  else if (agent.armed && !running) hint = 'Enter again to run'
  else if (!empty && !running) {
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

  // Parts addCard refused stay in the bar to try again.
  const addCards = async (value) => {
    const failed = await quick.add(value)
    if (!failed) return
    remember(value)
    setBar(failed.join('\n'), [])
  }

  // An ask runs through useAgentRun. Ask first holds it for a second Enter
  // (or Run), with the preview showing what it would touch.
  const ask = async (value, shown, label = 'Working', cmd = null) => {
    if (mode === 'ask' && !agent.armed) return agent.arm()
    remember(shown)
    setBar('', [])
    const { ok, stopped } = await agent.run(value, label, cmd)
    // Stopped (or the board changed): the late reply must not take focus.
    if (stopped) return
    // Context is spent only by a run that worked; a failure keeps it to retry.
    if (ok) {
      useComposerContext.getState().clear()
      attached.reset()
    }
    inputRef.current?.focus()
  }

  // What goes along with an ask: the cards (picked + dropped) and file names.
  const context = {
    contextCards: ctx.titles,
    files: attached.names,
    scope,
    selectedTitles: scope === 'selected' ? selectedIds.map((id) => cards[id]?.title).filter(Boolean) : [],
  }

  const runCommand = () => {
    if (!command || running || attached.uploading) return
    const { tool, values } = command
    if (tool.blanks.some((b) => !values[b.key])) return
    if (mode === 'ask' && !agent.armed) return agent.arm()
    tools.leave()
    ask(buildPrompt({ tool, values, text, entities, ...context }), { shown: commandSummary(tool, values), tool: tool.cmd, values }, workingLabel(tool, values), tool.cmd)
  }

  const submit = (flipped = false) => {
    if (command) return runCommand()
    const value = text.trim()
    if (!value || running || attached.uploading) return
    const tool = commandEntity && findTools('', userTools).find((t) => t.cmd === commandEntity.id)
    if (tool) return ask(buildPrompt({ tool, values: {}, text, entities, ...context }), { shown: value, tool: tool.cmd, values: {} }, workingLabel(tool), tool.cmd)
    const chosen = flipped ? flip(intent) : intent
    if (flipped) setOverride(chosen)
    if (chosen === 'ask') ask(buildPrompt({ text, entities, ...context }), value)
    else addCards(value)
  }

  const barKeys = makeComposerKeyHandler({
    text, entities, running, hasRecent: recent.length > 0, setBar,
    slashKeys: tools.slashKeys, mentionKeys: mention.keys, submit, openRecent: () => setOverlay('recent'),
  })
  // Esc puts an answer (or a held Ask first run) away before anything else.
  const onKeyDown = (e) => {
    if (e.key === 'Escape' && (agent.answer || agent.armed)) {
      e.preventDefault()
      agent.clearAnswer()
      agent.disarm()
      return
    }
    barKeys(e)
  }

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
    if (agent.answer) agent.clearAnswer()
    agent.disarm()
    mention.sync(next, at, nextEntities, true)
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

  const showKeyHint = !text && !focused && !running
  // The smart hint stands in for the placeholder on a quiet, empty bar; its
  // command is a button that puts the command in the bar.
  const hintTool = ctx.hint.cmd && findTools('', userTools).find((t) => t.cmd === ctx.hint.cmd)
  const showHint = Boolean(
    hintTool && !text && !focused && !running && !agent.answer && !command &&
    !ctx.chips.length && !ctx.dropLook && !attached.files.length && !voice.listening,
  )
  // ✓ puts what was heard in the bar (after any text already there).
  const useTranscript = () => {
    const heard = [voice.transcript, voice.interim].map((p) => p.trim()).filter(Boolean).join(' ')
    voice.stop()
    if (heard) {
      const next = text.trim() ? `${text.replace(/\s+$/, '')} ${heard}` : heard
      setBar(next, applyEdit(text, next, entities))
    }
    focusBar()
  }

  return (
    <div className="w-full max-w-3xl mx-auto">
      {/* One 46px line: 8px padding + 1 + the 28px button + 1 + 8. */}
      <div
        ref={ctx.dropRef}
        data-composer-drop={ctx.dropLook || undefined}
        className={cn(
          COMPOSER_BAR, 'relative p-2',
          ctx.dropLook && '!shadow-none outline-dashed outline-[1.5px] outline-[var(--border-mark)] bg-[var(--label-blue-bg)]',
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
            cards={ctx.chips}
            files={attached.files}
            onRemoveCard={ctx.remove}
            onRemoveFile={attached.remove}
          />
          {voice.listening ? (
            <VoiceInput transcript={voice.transcript} interim={voice.interim} onCancel={voice.cancel} onDone={useTranscript} />
          ) : (<>
          <div className="relative flex-1 min-w-0">
            {showHint && (
              <div className={cn(FIELD, 'absolute inset-0 overflow-hidden pointer-events-none truncate text-[var(--text-secondary)]')}>
                Ask Kolumn anything, or try{' '}
                <button
                  type="button"
                  className={cn(CMD_TOKEN, 'pointer-events-auto cursor-pointer')}
                  onClick={() => tools.pick(hintTool, false)}
                >
                  {ctx.hint.cmd}
                </button>
                {' · '}{ctx.hint.text}
              </div>
            )}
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
              <div aria-hidden="true" className={cn(FIELD, 'absolute inset-0 flex items-center gap-2 pt-0 pointer-events-none text-[var(--text-secondary)]')}>
                <PixelKlay animation="tap" px={1} label="Klay working" />
                {agent.cmd && <span className={CMD_TOKEN}>{agent.cmd}</span>}
                <LetterWave text={agent.label} />
              </div>
            )}
            {/* Always mounted: a live region is only announced when its text changes. */}
            <AnswerLine text={!command && !text ? agent.answer : null} className={FIELD} />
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
              placeholder={agent.answer || showHint ? '' : ctx.placeholder}
              onChange={onChange}
              onKeyDown={onKeyDown}
              onScroll={syncScroll}
              onSelect={onSelect}
              onFocus={() => setFocused(true)}
              onBlur={() => { setFocused(false); mention.close() }}
              className={cn(FIELD, 'relative', highlighting && 'text-transparent caret-[var(--text-primary)]')}
            />}
          </div>

          <BarTrailing
            keyHint={showKeyHint && !command}
            previewCount={preview.count}
            armed={agent.armed}
            running={running}
            addCard={!command && !empty && intent === 'card'}
            sendDisabled={command ? command.tool.blanks.some((b) => !command.values[b.key]) : empty || attached.uploading}
            onSubmit={() => submit()}
            onStop={agent.stop}
          />
          </>)}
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
        {voice.supported && (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Voice input"
            disabled={Boolean(command) || running || voice.listening}
            onClick={voice.start}
          >
            <Microphone size={20} />
          </Button>
        )}
        {selectionSlot}
        {hint && (
          <span className="min-w-0 truncate text-body text-[var(--text-secondary)]">{hint}</span>
        )}
        <div className="flex-1" />
        <ScopeModePickers
          boardName={boardName}
          scope={scope}
          mode={mode}
          hasSelection={selectedIds.length > 0}
          onScope={useSettingsStore.getState().setComposerScope}
          onMode={useSettingsStore.getState().setComposerMode}
          open={overlay}
          onOpenChange={openOverlay}
          disabled={running}
        />
      </div>
      <CreateToolDialog open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  )
}
