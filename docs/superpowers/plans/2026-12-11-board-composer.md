# Board Composer (first build) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the QuickAddBar pill with a permanent docked composer on every board: local quick add (dates, #labels), multi-select with bulk actions, a card right-click menu, and today's agent loop for requests.

**Architecture:** A pure parser (`lib/composerParse.js`) turns bar text into cards-to-create or an "ask" intent. A tiny Zustand store (`store/cardSelection.js`) holds the multi-selection; cards read it for their mauve state and write it on ⌘/Shift-click. `components/board/composer/` holds the bar (`BoardComposer.jsx`), the "N cards ⌄" menu (`SelectionMenu.jsx`) and the right-click menu (`CardContextMenu.jsx`). `BoardView` renders the bar below its scroll area, in flow (not fixed).

**Tech Stack:** React 19, Zustand, date-fns 4, Phosphor icons, `ui/` primitives (Menu, Button, Kbd, Modal, Input), Vitest + RTL.

**Spec:** `docs/superpowers/specs/2026-12-11-board-composer-design.md` — the "First build (approved 2026-12-11)" section is binding; the earlier sections give the look.

## Global Constraints

- Bar: `max-w-3xl`, `COMPOSER_BAR` + `COMPOSER_TEXT` from `src/constants/composer.js`, one line (8px padding, ~46px), ↵ (`ArrowElbowDownLeft`, ghost `icon-sm`) on the right; tools row *below* the bar, unboxed. Always open, no scrim, no Modal.
- Colour grammar: **blue** (`--text-accent`) = parsed dates, `#labels`, anything Kolumn understood; **mauve-cream** (`--color-mauve-cream`, existing `isSelected` look) = cards you picked. Never swap them.
- Row copy, exact: quick add → `New card in <first column title>` then ` · <date as "EEE, MMM d">` and ` · <label>` per label; ask → `Ask Kolumn`; several cards → `<n> new cards in <first column title>`.
- The submit button is ↵ for ask, `Plus` (primary `icon-sm`) for quick add, `aria-label` "Add card" / "Send".
- `⌘J` (Ctrl+J off-Mac) focuses the bar from anywhere on the board page, including from inputs.
- AI path: `runPillLoop` and `toolExecutor` are called exactly as `QuickAddBar` calls them today; do not edit `src/lib/pillAgentLoop.js`, `src/lib/toolExecutor.js` or `supabase/functions/chat/`. Results and errors surface via `showToast` (`src/utils/toast.js`), never a hand-rolled toast or an InlineNotice in the bar.
- No dead controls: the row holds only `+` (menu with one item, "Board instructions"), the selection menu when ≥1 card is selected, and the hint text. No Tools, @, mic, files, connectors, scope or mode.
- Phosphor icons only; 20px in buttons/menu items (DESIGN.md §5); tokens only, no hex; every `className` through `cn` only where a primitive already does.
- New keyframes/animations: none needed; if one is added it must join both reduced-motion selector lists in `index.css`.

## Review Focus

1. Text with a date word that isn't a date ("Review Monday.com pricing", "Fix the may release") — must stay in the title; only whole-word matches at a word boundary parse, and "may" (lower-case month) does not. Tests in Task 1.
2. `#` alone or `#` mid-word (`C#`, `issue#4`) — not a label. Test in Task 1.
3. A label typed in another case than the board's (`#Urgent` vs existing `urgent`) — reuses it, no duplicate. The parser lower-cases label text (Task 1 test `'#Urgent thing #urgent'`); if the board's label is not lower-case, Task 3 maps the typed text to the board label's own text case-insensitively before `addCard` (Task 3 test: board label `Urgent`, typed `#urgent` → `labelSpecs: ['Urgent']`).
4. Submit while the agent is still running, or Enter on an empty/whitespace bar — no second call, no empty card. Tests in Task 3.
5. Selection that outlives its cards (a selected card deleted or the board switched) — the menu count drops / clears; selection is per board. Tests in Task 2.

---

### Task 1: Quick-add parser and intent guess

**Files:**
- Create: `src/lib/composerParse.js`
- Test: `src/__tests__/composerParse.test.js`

**Interfaces:**
- Produces:
  - `parseQuickAdd(text: string, now: Date) -> { title: string, dueDate: string|null /* 'yyyy-MM-dd' */, labels: string[] /* lower-case, no '#', de-duped */, tokens: Array<{ start: number, end: number, kind: 'date'|'label' }> }` — tokens index into the *original* text (for blue highlighting); title is the text with date and label tokens removed and whitespace collapsed.
  - `splitQuickAdd(text: string) -> string[]` — the pill's rule, moved verbatim from `QuickAddBar.handleSubmit`: newlines split; else commas split unless any part starts with `/^(add|create|make|new\s|i\s+(?:need|want|would|'d))\b/i`; returns `[text.trim()]` when no split applies; drops empty parts.
  - `guessIntent(text: string) -> 'card' | 'ask'` — `'ask'` when trimmed text ends in `?` or its first word (lower-cased) is in `ASK_VERBS`; otherwise `'card'`.
  - `export const ASK_VERBS = ['move','sort','delete','remove','archive','rename','assign','reorder','group','tidy','clean','summarize','summarise','plan','find','show','list','what','which','who','when','how','why','can','could','should']`

Date words (case-insensitive, whole word): `today`, `tomorrow`, `tonight` (= today), weekday names and 3-letter forms (`mon`…`sun`, next occurrence strictly after today), `next week` (next Monday), `<Month> <d>` / `<Mon> <d>` (any case, except that the month May needs a capital `May`; rolls to next year if already past). Numeric dates like `12/12` are not parsed (ambiguous). At most one date: the first match wins, later date words stay in the title. Labels: `#` at start or after whitespace, then `[\p{L}\p{N}_-]+`.

- [ ] **Step 1: Write the failing tests** — `describe('parseQuickAdd')` with `now = new Date(2026, 11, 11)` (Fri Dec 11 2026):
  - `'Call Sam about the venue tomorrow #urgent'` → `{ title: 'Call Sam about the venue', dueDate: '2026-12-12', labels: ['urgent'] }`, tokens kinds `['date','label']` at the right offsets (`text.slice(start,end)` equals `'tomorrow'` and `'#urgent'`).
  - `'Ship it fri'` → dueDate `'2026-12-18'` (strictly after today).
  - `'Plan offsite next week'` → `'2026-12-14'`.
  - `'Pay rent Jan 3'` → `'2027-01-03'`; `'Party Dec 24'` → `'2026-12-24'`.
  - `'Review Monday.com pricing'` → dueDate `null`, title unchanged.
  - `'Fix the may release'` → dueDate `null`.
  - `'Learn C# and issue#4 #'` → labels `[]`, title unchanged.
  - `'#Urgent thing #urgent'` → labels `['urgent']`.
  - `'today and tomorrow'` → dueDate today (`'2026-12-11'`), title `'and tomorrow'`.
  - `describe('splitQuickAdd')`: `'a\nb\n\n c'` → `['a','b','c']`; `'milk, eggs, bread'` → 3; `'Add milk, eggs'` → 1; `'one'` → `['one']`.
  - `describe('guessIntent')`: `'Move done cards to archive'` → `'ask'`; `'what is overdue?'` → `'ask'`; `'Buy milk'` → `'card'`; `'Plan offsite next week'` → `'ask'` (plan is a verb — documents the known trade-off; ⌘↵ flips it).
- [ ] **Step 2:** `npx vitest run src/__tests__/composerParse.test.js` → FAIL (module missing).
- [ ] **Step 3:** Implement with `date-fns` (`addDays`, `nextMonday`, `format`, `isBefore`, `startOfDay`).
- [ ] **Step 4:** Re-run → PASS.
- [ ] **Step 5:** Commit `feat(board): quick-add parser for the board composer`.

### Task 2: Card multi-selection and the right-click menu

**Files:**
- Create: `src/store/cardSelection.js`, `src/components/board/composer/CardContextMenu.jsx`, `src/components/board/composer/RenameCardDialog.jsx`
- Modify: `src/components/board/CardVisual.jsx` (open button click + `onContextMenu` on the root), `src/components/board/Column.jsx:346` (`isSelected`), `src/components/board/BoardView.jsx` (render one `CardContextMenu`; clear selection when `boardId` changes; Escape clears selection when no overlay is open)
- Test: `src/__tests__/cardSelection.test.jsx`

**Interfaces:**
- Produces:
  - `useCardSelection` (Zustand): state `{ boardId: string|null, ids: string[] }`; actions `toggle(boardId, cardId)`, `add(boardId, cardId)`, `clear()`, `prune(existingIds: Set<string>)`. Toggling on a different `boardId` first resets `ids`.
  - `useSelectedCardIds(boardId) -> string[]` — ids for this board that still exist in `useBoardStore.cards` (selector, stable reference when unchanged).
  - `useCardContextMenu` (same file): `{ menu: { cardId, x, y } | null, openAt(cardId, x, y), close() }`.
  - `<CardContextMenu boardId onOpenCard={(cardId) => void} />` — anchored at `menu.x/y` (fixed 1px anchor + `Menu`, as the sandbox's `rightclick` concept does). Items, exact copy/icons: `Add to selection` (`SelectionPlus`, shortcut `⌘ click`; reads "Remove from selection" when already selected), divider, `Open card` (`ArrowSquareOut`), `Rename` (`PencilSimple`) → opens `RenameCardDialog`.
  - `<RenameCardDialog cardId open onClose />` — `Modal` with a `large` `Input` prefilled with the title, Enter/“Save” calls `useBoardStore.getState().updateCard(cardId, { title })`; empty title disables Save.
- Card behaviour: ⌘-click, Ctrl-click or Shift-click on a card's open button calls `toggle` and does **not** open the card. A card renders `isSelected` when it is the open card *or* in the selection.

- [ ] **Step 1: Failing tests** in `cardSelection.test.jsx`:
  - store: `toggle('b1','c1'); toggle('b1','c2'); toggle('b1','c1')` → ids `['c2']`; `toggle('b2','c9')` → `{ boardId: 'b2', ids: ['c9'] }`.
  - `useSelectedCardIds` drops ids whose cards are gone from `useBoardStore` (seed two cards, select both, delete one from the store state → hook returns one id).
  - render a `Card` (seeded store) and fire `click(openButton, { metaKey: true })` → `onClick` not called, id selected, card root has the mauve class; plain click → `onClick` called.
  - `fireEvent.contextMenu(cardRoot)` then `CardContextMenu` shows `Add to selection`, `Open card`, `Rename`; choosing Rename + typing + Enter calls `updateCard` with the new title (mock `updateCard`).
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement. Right-click calls `e.preventDefault()` and `openAt(card.id, e.clientX, e.clientY)`; it does not fire during a drag.
- [ ] **Step 4:** Run the new test plus `npx vitest run src/__tests__/Card` → PASS.
- [ ] **Step 5:** Commit `feat(board): select several cards and right-click a card`.

### Task 3: The docked composer

**Files:**
- Create: `src/components/board/composer/BoardComposer.jsx`, `src/components/board/composer/ComposerHighlight.jsx`
- Test: `src/__tests__/BoardComposer.test.jsx`

**Interfaces:**
- Consumes: Task 1 (`parseQuickAdd`, `splitQuickAdd`, `guessIntent`), Task 2 (`useSelectedCardIds`), `useBoardStore` (`boards`, `columns`, `addCard(boardId, columnId, { title, dueDate, labelSpecs })`), `runPillLoop`, `executeTool`, `useAuthStore.getState().markOnboardingStep('ai')` — the same calls `QuickAddBar` makes.
- Produces: `<BoardComposer boardId onOpenInstructions={() => void} selectionSlot={ReactNode} />` — `selectionSlot` is where Task 4's menu renders, between `+` and the hint.

Behaviour:
- Textarea (`rows=1`, auto-grows to `max-h-40`) over `ComposerHighlight`: a `pre-wrap` mirror div with identical `COMPOSER_TEXT` metrics rendering the text with date/label token spans in `--text-accent`; the textarea's text is transparent with `caret-color: var(--text-primary)` — only while the intent is `'card'` and tokens exist; otherwise the textarea renders normally.
- Placeholder: `Add a card, or ask Kolumn` plus a trailing `<Kbd>⌘</Kbd><Kbd>J</Kbd>` shown only when empty and unfocused. With a selection: `Ask about these <n> cards`.
- Intent = `override ?? guessIntent(text)`; `⌘↵` / Ctrl+↵ flips the override for this text and submits; editing the text resets the override.
- Enter (no Shift): empty/whitespace → nothing. `'card'` → for each part of `splitQuickAdd`, `parseQuickAdd(part, new Date())` and `addCard(boardId, firstColumnId, { title, dueDate, labelSpecs: labels })` (first column = lowest `position` of this board); then `showToast.success('Added to <col>')` for one card / `'Added <n> cards to <col>'`; clear text. No columns → `showToast.error('Add a section first')`.
- `'ask'` → exactly the pill's `runPillLoop({ text, boardId, boardName, today }, { onProgress })` call; while running the textarea is read-only and shows `<LetterWave text="Working" />`, a second Enter is ignored; `error` → `showToast.error` (daily-limit text gets ` Upgrade from Settings → Plan.` as today); `finalText` → `showToast.info(finalText)`; neither → `showToast.success('Done')`. When cards are selected, prefix the text sent with `About these cards: "<title1>", "<title2>". ` (titles from the store).
- `↑` in an empty bar opens a `Menu` (`placement="top-start"`, panel `w-[380px]`, `ClockCounterClockwise` icons) of this session's last 10 submitted texts, newest first; choosing one fills the bar. Kept in a module-level array, not persisted.
- `⌘J` via `useKeyboardShortcuts([{ key: 'j', mod: true, allowInInput: true, handler }])`.
- Row under the bar: `+` (ghost `icon-sm`, `Plus`) → `Menu` with one item `Board instructions` (`NotePencil`, description `How Kolumn should work on this board`) → `onOpenInstructions`; then `selectionSlot`; then the hint (13px `text-body` secondary, truncate): the row copy from Global Constraints, or nothing when the bar is empty.

- [ ] **Step 1: Failing tests** (mock `runPillLoop`, `showToast`, `addCard`; seed a board with columns `To do`(0) and `Done`(1)):
  - typing `Call Sam tomorrow #urgent` shows `New card in To do · Sat, Dec 12 · urgent` (fake timers at 2026-12-11) and a button named `Add card`; Enter calls `addCard('b1', <todoId>, { title: 'Call Sam', dueDate: '2026-12-12', labelSpecs: ['urgent'] })` and clears the bar.
  - `milk, eggs` + Enter → two `addCard` calls; hint read `2 new cards in To do` before Enter.
  - `what is overdue?` shows `Ask Kolumn`; Enter calls `runPillLoop` once with `text: 'what is overdue?'`; a second Enter while the promise is pending does not call it again; resolved `{ finalText: '2 cards', rows: [] }` → `showToast.info('2 cards')`.
  - `Buy milk` + ⌘Enter → `runPillLoop` called, `addCard` not.
  - Enter on `'   '` → no calls.
  - after submitting `Buy milk`, clearing, pressing ArrowUp in the empty bar shows a menu item `Buy milk`.
  - board label `Urgent` exists, typing `Fix it #urgent` + Enter → `labelSpecs: ['Urgent']`.
  - `+` → `Board instructions` calls `onOpenInstructions`.
  - ⌘J from `document.body` focuses the textarea.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(board): the docked board composer`.

### Task 4: "N cards ⌄" selection menu

**Files:**
- Create: `src/components/board/composer/SelectionMenu.jsx`
- Test: `src/__tests__/SelectionMenu.test.jsx`

**Interfaces:**
- Consumes: `useSelectedCardIds`, `useCardSelection.clear`, `useBoardStore.updateCard`, `addLabelToCard(cardId, text, color)`, `selectBoardLabels(boardId)`, `useBoardSharingStore` `boardMembers[boardId]` (`profiles.display_name`).
- Produces: `<SelectionMenu boardId />` — renders nothing with 0 selected; otherwise a ghost `sm` button `"<n> card"|"<n> cards"` + `CaretDown` (12px, secondary) opening a `Menu` (`placement="top-start"`, panel `w-[240px]`): `Menu.Label` `"<n> cards"`; `Menu.Sub` `Set due date` (`CalendarBlank`) → `Today`, `Tomorrow`, `Next week`, `No date`; `Menu.Sub` `Assign` (`UserPlus`) → each member's display name, then `Unassign`; `Menu.Sub` `Label` (`Tag`) → each board label's text; divider; `Clear selection` (`X`).
- Effects: due date → `updateCard(id, { due_date })` for each selected id (`yyyy-MM-dd`, `null` for No date); assign → `updateCard(id, { assignees: [name], assignee_name: name })` (Unassign → `[]`, `''`) — the DB trigger derives `assignee_refs`; label → `addLabelToCard(id, label.text, label.color)` for each card that lacks it. After any action: `showToast.success('Updated <n> cards')`; selection stays.

- [ ] **Step 1: Failing tests:** 0 selected renders nothing; 2 selected shows `2 cards`; `Set due date ▸ Tomorrow` calls `updateCard` twice with `{ due_date: '2026-12-12' }` (fake timers); `Assign ▸ Sam Ortega` passes `{ assignees: ['Sam Ortega'], assignee_name: 'Sam Ortega' }`; `Label ▸ urgent` skips a card that already has it; `Clear selection` empties the store.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(board): bulk actions for selected cards`.

### Task 5: Dock it on the board, retire the pill

**Files:**
- Modify: `src/components/board/BoardView.jsx` (drop `QuickAddBar`; render `<BoardComposer boardId onOpenInstructions selectionSlot={<SelectionMenu boardId />} />` as the last child of the board's column-flex wrapper so cards scroll above it; it stays visible while the inline card editor is open), `src/pages/BoardsPage.jsx` (pass `onOpenInstructions={() => setPanelOpen(true)}` through `BoardView`), `src/components/board/BoardPanel.jsx:32` comment, `src/components/ui/Modal.jsx` z-index ledger comment, `src/index.css:727` comment, `src/content/tutorials.js` (the pill tutorial body → describe the composer: always at the bottom, type a task with a date or #label and Enter, ask with a question, ⌘J), `src/components/landing/HeroAnimation.jsx` comments only (the landing animation stays as is), tests that name QuickAddBar (`composerStyle`, `debtPicks`, `designSystemGuards`, `designSystemAllowList`, `ContentPages`) — point them at `composer/BoardComposer.jsx` or drop the QuickAddBar-only rows; `CLAUDE.md` (AI-workflow "Don't touch … QuickAddBar.jsx" → `composer/BoardComposer.jsx`; add the composer to the architecture tree); spec status line → "First build shipped on `feat/board-composer`".
- Delete: `src/components/board/QuickAddBar.jsx`, the `pill-bounce-in/out` keyframes in `index.css` if nothing else uses them (grep first; remove from both reduced-motion lists too).
- Phone: the bar sits above the mobile bottom nav (check `AppLayout`'s bottom padding on `< lg`) and its row wraps rather than overflowing at 375px.

- [ ] **Step 1:** Make the changes.
- [ ] **Step 2:** `npm run test` → all pass; `npm run lint` → 0 errors; `npm run build` → succeeds.
- [ ] **Step 3:** Commit `feat(board): the composer replaces the quick-add pill`.
