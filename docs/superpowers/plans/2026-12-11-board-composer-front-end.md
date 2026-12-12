# Board Composer — Full Front End Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build every remaining piece of the saved board-composer design on the front end — tools, slash commands with blanks, your own tools, @ mentions, context chips, drag-into-bar, files, connectors, scope/mode, working state with Klay and Stop, rings, the answer line, live preview, Undo, smart placeholder and voice — on top of the first build already on `feat/board-composer`.

**Architecture:** The bar's text stays the single source; *entities* (a command, card/person/section mentions) are ranges over that text kept in sync on every edit and drawn by the existing mirror (`ComposerHighlight`). Pure modules in `src/lib/` hold the logic (tool catalog and prompt building, entity ranges, local preview matcher, board snapshot/diff/undo, placeholder hint) and are unit-tested. A tiny `composerMarks` store tells cards how to look (preview / working / answer); `Card.jsx` reads it and passes a `mark` prop to the store-free `CardVisual`. A `useAgentRun` hook owns one run's lifecycle (prompt, snapshot, rings, Stop, answer, Undo). `BoardComposer.jsx` stays the orchestrator; new UI lives in sibling files under `src/components/board/composer/`.

**Tech Stack:** React 19, Zustand (+ `persist` in settingsStore), date-fns 4, Phosphor icons, `ui/` primitives, Web Speech API, Vitest + RTL.

**Spec:** `docs/superpowers/specs/2026-12-11-board-composer-design.md` — "Full front end (approved 2026-12-11, second build)" is binding; "Kept" table and the mockups in `docs/superpowers/specs/2026-12-11-board-composer/` give the look. The sandbox source the owner approved is at `/private/tmp/claude-501/s/797715112019/scratchpad/ref/DockedBoardComposer.jsx` — copy its class strings and copy text (`CMD_TOKEN`, `CARD_TOKEN`, `PLAIN_TOKEN`, `PANEL`, `MARK_*`, `TOOLS`, `SCOPES`, `MODES`, menu copy) rather than reinventing; never import it.

## Global Constraints

- Colour grammar: **blue** (`--text-accent`, `--label-blue-bg`, `--border-focus`) = Kolumn understood / will act (commands, parsed dates/labels, preview, working and answer rings); **mauve-cream** (`--color-mauve-cream`) = you picked (selected cards, card mentions). Never swap.
- Tokens only (no hex), Phosphor only (20px in buttons/menu rows), `ui/` primitives (`Menu`, `Menu.Sub`, `Popover`, `Button`, `Modal`, `Input`, `Textarea`, `Kbd`, `Badge`, `Avatar`, `Tooltip`), every design guard (`designSystemGuards`, `paletteUsage`, `iconRules`, `cnThemeSync`) passes.
- The mirror and the textarea share exactly the same text metrics. Token "pill" looks in the mirror use `box-shadow` spread + radius + background, **never padding or margin** (they would shift glyphs).
- Do not edit `src/lib/pillAgentLoop.js`, `src/lib/toolExecutor.js` or `supabase/functions/chat/`. Every AI run is `runPillLoop({ text, boardId, boardName, today }, { onProgress })`; everything new reaches the agent as words in `text`.
- `CardVisual.jsx` stays store-free (marketing prerender imports it).
- Toasts only through `src/utils/toast.js`. Undo is a new helper there, `showToast.undoable(message, onUndo)` (neutral card, an "Undo" text button, 6000 ms), not a hand-rolled toast.
- Picking behaviour stays board-only (`selectable`), Escape order stays: an open panel/menu closes first, then the selection.
- New keyframes must join both reduced-motion selector lists in `index.css`; JS animation (waveform, Klay) consults `useReducedMotion()`.
- No dead controls: anything without a backend says so when used (connectors) or is hidden when unsupported (voice without `SpeechRecognition`).

## Review Focus

1. Editing inside or right after a mention (typing, Backspace, paste, select-all + delete) — the entity list never points at the wrong text; Backspace at a token's end deletes the whole token. Tests in Task 1.
2. A slash panel / mention panel / recent menu / pickers open at the same time — only one composer overlay is open; Escape closes it before anything else. Test in Task 5.
3. Stop pressed, then the agent's late reply arrives — ignored: no answer line, no toast; rings clear; Undo still offered for what already changed. Test in Task 6.
4. Undo after the user edited a ringed card by hand — Undo restores only fields that still hold the run's value (never overwrites a later manual edit). Test in Task 2.
5. Live preview on a board of 500 cards — matcher is pure and memoised; marks update without re-rendering every column. Test (timing-free: memo identity) in Task 7.

---

### Task 1: Tool catalog, prompt building and entity ranges

**Files:** Create `src/lib/composerTools.js`, `src/lib/composerEntities.js`; Test `src/__tests__/composerTools.test.js`, `src/__tests__/composerEntities.test.js`.

**Interfaces — Produces:**
- `TOOL_GROUPS: Array<{ group: 'Organize'|'Plan'|'Report', items: Tool[] }>`; `Tool = { cmd: '/sort', label, hint, icon: string /* Phosphor component name */, blanks: Blank[], prompt: string }` with the sandbox's labels/hints. Blanks: `/sort` → `[{ key:'column', kind:'column' }, { key:'field', kind:'choice', options:['Due date','Priority','Assignee','Title'], default:'Due date' }]` rendered "To do ⌄ by Due date ⌄"; `/group` → `[{ key:'by', kind:'choice', options:['Label','Assignee','Priority'] }]`; `/breakdown` → `[{ key:'card', kind:'card' }]`; others none. `prompt` is a template with `{column}`, `{field}`, `{by}`, `{card}` placeholders.
- `findTools(query: string, userTools: Tool[]) -> Tool[]` (prefix on cmd, then substring on label; user tools first).
- `buildPrompt({ tool?: Tool, values?: object, text: string, entities: Entity[], scope: 'board'|'selected'|'all', mode: 'auto'|'ask', selectedTitles: string[], files: string[] }) -> string` — tool template filled; mentions rendered as `card "Title"`, `@Name`, `section "Done"`; scope sentence (`Only change the selected cards: "A", "B".` / `You may change cards on any of my boards.`); files sentence (`Attached files: a.pdf, b.png.`). Exact sentences in the tests.
- `Entity = { start, end, kind: 'command'|'card'|'person'|'section', id: string|null, label: string }`.
- `applyEdit(prevText, nextText, entities) -> Entity[]` — diffs by common prefix/suffix; entities entirely before the edit stay, after it shift, overlapping it are dropped.
- `insertEntity(text, entities, at: {start,end}, entity: {kind,id,label}) -> { text, entities, caret }` — replaces the `@query` range with `label + ' '`.
- `deleteBackward(text, entities, caret) -> { text, entities, caret } | null` — when the caret sits at a token's end, removes the whole token; else `null` (let the textarea do it).

- [ ] Step 1: failing tests — `findTools('/so')` → `/sort` first; `buildPrompt` for `/sort` with `{column:'To do', field:'Due date'}` → `'Sort the cards in "To do" by due date, soonest first.'`; with scope `'selected'` and titles → appends `Only change the selected cards: "A", "B".`; mention entity `card "Try labels"` rendered in place; `applyEdit` typing before/inside/after a token; `deleteBackward` at token end removes `Try labels ` and returns caret at its start; paste over a token drops it.
- [ ] Step 2: run → FAIL. Step 3: implement. Step 4: run → PASS. Step 5: commit `feat(board): composer tool catalog and mention ranges`.

### Task 2: Local preview, board snapshot/undo, smart hint

**Files:** Create `src/lib/composerPreview.js`, `src/lib/boardSnapshot.js`, `src/lib/composerHint.js`; Test one file each.

**Interfaces — Produces:**
- `matchPreview(text: string, cards: Card[], ctx: { columns, labelsByCard: Map<id,string[]>, now: Date }) -> string[] /* card ids */` — recognises (case-insensitive, anywhere in text): `due today`, `due tomorrow`, `due this week` (today…Sunday), `overdue`, `tagged <label>` / `#<label>` after a verb, `assigned to <name>` / `for <name>`, `in <column title>`; several phrases AND together; no phrase → `[]`. Only cards of the current board; completed cards excluded unless the column phrase names their column.
- `takeSnapshot(cards: Card[]) -> Snapshot` (deep copy of the editable fields: `title, description, column_id, position, due_date, priority, assignees, assignee_name, completed, labels via labelsByCard`).
- `diffSnapshot(before: Snapshot, afterCards: Card[]) -> { changed: id[], created: id[], deleted: id[] }`.
- `undoPlan(before: Snapshot, run: Snapshot /* state at run end */, now: Card[]) -> Array<{ id, op: 'update', fields } | { id, op: 'delete' }>` — per changed card, restore only fields whose current value still equals the run-end value (Review Focus 4); created cards → delete.
- `smartHint(cards, columns, now) -> { text: string, cmd: string|null }` — `'1 card is overdue'`/`'<n> cards are overdue'` → `/triage`; else `<n> cards due this week` → `/week`; else `null` cmd and text `''`.

- [ ] Step 1: failing tests with `now = new Date(2026, 11, 11)` (Fri): preview `move everything due this week to In progress` returns the 3 seeded ids due Dec 11–13 and not Dec 14; `tagged urgent assigned to Sam` ANDs; `hello` → `[]`; diff detects changed/created/deleted; undoPlan skips a field the user changed after the run; smartHint wording singular/plural.
- [ ] Steps 2–4 as usual. Step 5: commit `feat(board): composer preview matcher, run snapshot and hint`.

### Task 3: Card marks and token looks

**Files:** Create `src/store/composerMarks.js`; Modify `src/components/board/Card.jsx`, `src/components/board/CardVisual.jsx`, `src/components/board/composer/ComposerHighlight.jsx`; Test `src/__tests__/composerMarks.test.jsx`.

**Interfaces — Produces:**
- `useComposerMarks` (Zustand, not persisted): `{ marks: { [cardId]: 'preview'|'working'|'answer' } }`, `setMarks(ids: string[], mark)`, `clearMarks(mark?)`; selector `useCardMark(cardId)` (per-card, stable).
- `CardVisual` prop `mark?: 'preview'|'working'|'answer'` → the sandbox's `MARK_PREVIEW` (1.5px dashed `--border-focus` border), `MARK_WORKING` (2px `--border-focus` ring + 0.75 opacity), `MARK_ANSWER` (2px ring), as classes; a mark never hides the mauve selected look (both can show: mauve fill + blue ring).
- `ComposerHighlight` takes `tokens: Array<{start,end,kind}>` with kinds `date|label` (blue text, as now), `command` (blue text, mono only if the whole bar is a command — keep metrics identical: if mono can't share metrics, keep sans and use blue + `--label-blue-bg` background), `card` (mauve background), `person|section` (`--fill-secondary` background); backgrounds via `box-shadow: 0 0 0 2px <bg>` + `rounded-md`.

- [ ] Tests: setMarks/clearMarks; a Card with a mark renders the dashed class; mark + selected shows both; mirror renders a `card` token with the mauve background class and identical text. Commit `feat(board): card marks and composer token looks`.

### Task 4: Tools menu, slash commands, blanks, your own tools

**Files:** Create `src/components/board/composer/ToolsMenu.jsx`, `SlashPanel.jsx`, `CommandForm.jsx`, `CreateToolDialog.jsx`; Modify `BoardComposer.jsx`, `src/store/settingsStore.js` (add `userTools: Tool[]`, `addUserTool(tool)`, `removeUserTool(cmd)`, bump persist version with a migration that defaults `userTools: []`); Test `src/__tests__/ComposerTools.test.jsx`.

Behaviour (copy, icons and layout from the sandbox's `tools`, `mytools`, `slash`, `cmd` concepts):
- Row: `Tools` ghost button (`SlidersHorizontal` + "Tools") after `+`; menu `top-start`, `w-[380px] max-h-[70vh]`; "Your tools" group first when any, then "Create a tool" (`Plus`, description "Save a prompt you run often as a /command"), divider, catalog groups. Each row: icon, label, hint as `description`, blue mono `cmd` as `shortcut`.
- Picking a tool (menu or slash) with blanks → **command mode**: the textarea is replaced by `CommandForm`: blue `CMD_TOKEN`, then for each blank a `PLAIN_TOKEN` button opening a `Menu` (column → board columns; choice → options; card → board cards), connecting words from the template ("by"). Backspace on the form with no blank open, or Escape, leaves command mode. Enter runs. Tools without blanks put `cmd + ' '` in the bar as a `command` entity and focus it.
- Typing `/` at the start of an empty bar → `SlashPanel` above the bar (`PANEL` look) filtered by `findTools`, first row active, ↑↓ move, Tab/Enter pick, footer "↑↓ to choose · Tab to fill in · Enter to run"; the `/word` renders blue (a `command` token in the mirror).
- `CreateToolDialog`: `Modal`, fields Name (`Input` large), Command (`Input`, auto `/` prefix, lowercase, `[a-z0-9-]`, unique vs catalog and user tools — `FieldError` otherwise), Prompt (`Textarea` filled, required). Save → `addUserTool({ cmd, label: name, hint: first 60 chars of prompt, icon: 'ChatCircleText', blanks: [], prompt })`.
- `BoardComposer` stays ≤ ~300 lines: move the bar's keyboard handling into a `useComposerKeys` hook file if needed.

- [ ] Tests: Tools menu lists Organize/Plan/Report with `/sort`; picking `/sort` shows the form with "To do" and "Due date", changing the field to Priority then Enter calls `runPillLoop` with `text` containing `by priority`; typing `/tr` shows Triage first and Enter puts `/triage` in command state; Create a tool saves to settingsStore and appears under "Your tools"; duplicate `/sort` shows the field error. Commit `feat(board): composer tools, slash commands and your own tools`.

### Task 5: Mentions, context chips, drag into the bar, the full + menu

**Files:** Create `MentionPanel.jsx`, `ComposerChips.jsx`, `PlusMenu.jsx`, `ConnectorDialog.jsx` under `src/components/board/composer/`; Modify `BoardComposer.jsx`, `src/components/board/BoardView.jsx` (drag end over the bar), `src/hooks/useBoardDnd.js` if the drop target needs registering; Test `src/__tests__/ComposerContext.test.jsx`.

Behaviour (sandbox `mention`, `selection`, `drag`, `connectors`, `menu`):
- `@` (start or after whitespace) opens `MentionPanel` above the bar, `w-[320px]`: `Menu.Label` Cards (board cards, description `<column> · <due>`), People (board members, `Avatar xs`), Sections (columns, `Hash`); filtered by the text after `@`; ↑↓ Enter/Tab pick → `insertEntity`. The `@` row button (`At`) in the row inserts `@` and opens it.
- Chips at the start of the bar (`ComposerChips`): selected cards (mauve `CARD_TOKEN` with X that deselects), cards dropped on the bar (same look, X removes), attached files (`PLAIN_TOKEN` with `FilePdf`/`FileImage`/`File` and X). Placeholder with chips: `Ask about these <n> cards`.
- Drag a card over the bar: bar gets the sandbox `drag` look (dashed blue outline, `--label-blue-bg`, no shadow), placeholder `Drop to ask about this card`; drop adds it to the bar's context cards — the card does not move. Use a dnd-kit droppable with id `composer-drop`; dropping there never calls the move handlers.
- `PlusMenu` (replaces the one-item menu): `Add files or photos` (`Paperclip`) → hidden file input, `validateContextFile` + `uploadContextFile(file, { boardId })`, chip shows while uploading (Spinner) then the name; errors via `showToast.error`. `Board instructions` (as now). Divider. `Menu.Sub` `Add from connectors` (`Plug`) → `Gmail` (`EnvelopeSimple`), `Google Drive` (`GoogleDriveLogo`), `Google Calendar` (`CalendarBlank`), each with description "Not connected yet" → opens `ConnectorDialog` (`Modal`: heading "<Name> isn’t connected yet", body "Connectors are coming. When they land, you’ll pick emails, files or events here and they’ll join this request.", one "Got it" button).
- Only one composer overlay (slash, mention, recent, tools, plus, pickers) open at once; Escape closes it first (Review Focus 2).

- [ ] Tests: `@se` lists "Set a due date"; Enter inserts a mauve token and `buildPrompt` output includes `card "Set a due date"`; selected-card chip X deselects; drop handler with `over.id === 'composer-drop'` adds the card to context and does not call moveCard; file upload chip; connector item opens the dialog; opening the mention panel closes an open Tools menu. Commit `feat(board): mentions, context chips, drop to ask and the + menu`.

### Task 6: Runs — scope, mode, working, Stop, rings, answer, Undo, Klay

**Files:** Create `src/components/board/composer/useAgentRun.js`, `ScopeModePickers.jsx`, `AnswerLine.jsx`; Modify `BoardComposer.jsx`, `src/utils/toast.js` (add `undoable`), `SelectionMenu.jsx` and the quick-add path (Undo toasts); Test `src/__tests__/useAgentRun.test.jsx`, `src/__tests__/toastUndoable.test.jsx`.

**Interfaces — Produces:** `useAgentRun(boardId) -> { state: 'idle'|'running'|'answered', label: string, answer: string|null, run(promptText, displayLabel), stop(), clearAnswer() }`.

Behaviour (sandbox `working`, `klay`, `answer`, `toast`, `scope`, `mode`):
- Pickers at the row's right end, as the sandbox `Picker`s: scope `This board` / `Selected cards` (disabled with no selection) / `All boards` (`Menu.Label` "Kolumn can change", descriptions from the sandbox `SCOPES`); mode `Auto` / `Ask first` (sandbox `MODES`). Persist both in settingsStore (`composerScope`, `composerMode`); scope falls back to This board when Selected cards has nothing selected.
- `run`: snapshot the board (`takeSnapshot`), subscribe to the board store; every change → `diffSnapshot` → `setMarks(changed ∪ created, 'working')`. Bar shows `PixelKlay animation="tap" px={1}` (static frame under reduced motion) + `CMD_TOKEN` (when a command) + `LetterWave` of `displayLabel` (`Sorting cards in To do` for `/sort`, else `Working`); the submit button becomes `Stop` (primary icon-sm, `Stop` fill).
- Reply: error → `showToast.error` as today; failed rows → error as today; otherwise `finalText` → **answer line** in the bar (one line, truncate, `text-prose`; cards whose titles appear in it get `'answer'` marks; row hint "Type to ask a follow-up · Esc to clear"); typing or Esc clears the answer and its marks. When cards changed, `showToast.undoable('<Changed n cards>', undo)` where undo applies `undoPlan` via `updateCard` / `deleteCard({ silent: true })`. Working marks clear at the end.
- `stop()`: marks clear, bar returns to idle, the late reply is ignored (Review Focus 3); if anything changed already, the Undo toast still shows.
- Mode Ask first: Enter shows the live preview (Task 7) and a `Run` secondary button in the bar; Enter again or Run sends.
- Quick add Undo: the success toast becomes `undoable('Added to To do', () => deleteCard(id, { silent: true }) for each)`. Selection menu: `undoable('Updated n cards', restore previous fields)`.
- `undoable` toast: neutral icon `arrow-counter-clockwise`, message + an inline "Undo" text button (`--text-primary`, underline on hover) that runs `onUndo` once and dismisses.

- [ ] Tests: run marks changed cards 'working' and clears them; Stop then late resolve → no answer, no toast; answer line shows finalText and marks named cards; Undo restores due_date and deletes a created card; Ask first needs two Enters; scope 'selected' adds the selected titles sentence to `text`. Commit `feat(board): composer runs with Stop, rings, answer and Undo`.

### Task 7: Live preview, smart placeholder, voice

**Files:** Create `src/components/board/composer/VoiceInput.jsx`, `src/hooks/useSpeechRecognition.js`; Modify `BoardComposer.jsx`; Test `src/__tests__/ComposerPreviewVoice.test.jsx`.

- Live preview: while the intent is `'ask'` and text is non-empty (debounced 150 ms), `matchPreview` → `setMarks(ids,'preview')` + `Badge tone="accent"` "<n> card(s)" at the bar's right before the submit; clears on empty, on run start, on unmount.
- Smart placeholder: when the bar is empty, unfocused and no selection: `Ask Kolumn anything, or try /triage · 1 card is overdue` from `smartHint` (command part blue); clicking the hint's command puts it in the bar. Falls back to `Add a card, or ask Kolumn`.
- Voice: `Microphone` ghost icon in the row only when `window.SpeechRecognition || window.webkitSpeechRecognition` exists. Listening: the bar shows the sandbox `voice` look (12-bar waveform, animated with a new keyframe added to both reduced-motion lists; static under reduced motion), live transcript (final text primary, interim secondary), `X` cancels, `Check` puts the transcript in the bar. `useSpeechRecognition()` → `{ supported, listening, transcript, interim, start, stop, cancel }`; errors (`not-allowed`) → `showToast.error('Microphone access was blocked')`.
- ⌘J chips hide on touch devices (`@media (pointer: coarse)` / `matchMedia('(pointer: coarse)')`) — parked from the first build.

- [ ] Tests: typing `move everything due this week` marks the 3 seeded cards 'preview' and shows "3 cards"; clearing removes marks; matchPreview memo returns the same array for the same input (Review Focus 5); hint text with 1 overdue card; voice button hidden without the API; with a mocked recognition, ✓ puts the transcript in the bar. Commit `feat(board): composer live preview, smart hint and voice`.

### Task 8: Docs, cleanup, full checks

**Files:** `CLAUDE.md` (composer files in the architecture tree: tools/mentions/runs; settingsStore now also holds `userTools`, `composerScope`, `composerMode`), `DESIGN.md` (the composer's token looks and card marks, one short subsection under the existing composer/feedback section), spec status line "Full front end shipped on `feat/board-composer`", `src/content/tutorials.js` composer tutorial body gains one line about `/` tools and `@`.

- [ ] `npx vitest run`, `npm run lint`, `npm run build` pass. Commit `docs(board): the full board composer`.
