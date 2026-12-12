# Board composer — design decisions

Date: 2026-12-11. Status: **First build shipped on `feat/board-composer`** (see "First build" below; the rest stays parked). The owner settled the look and
behaviour over four mockup rounds and asked to save the decisions without
building them. Screenshots of every round are in
[`2026-12-11-board-composer/`](2026-12-11-board-composer/). The live sandbox
is still in the tree: `src/pages/sandbox/DockedBoardComposer.jsx`, opened with
`/boards?docked=<concept>` in dev (temporary switch lines marked
`TEMP sandbox` in `src/components/board/BoardView.jsx`).

## Why

The current `QuickAddBar` pill is hidden (two buttons, one dead), and opening
it dims the board, so you can't see the board while you talk to it. The owner
wants the AI to be a permanent part of every board: always open, with the
board still live above it.

## The shape

- **A permanent composer docked at the bottom of every board.** Cards scroll
  and cut off above it. No dimming, no modal. It replaces `QuickAddBar`.
- **It copies claude.ai's in-chat Reply bar, not the big home composer.** One
  46px line, 8px padding, `COMPOSER_BAR` (14px radius, `--surface-card`,
  `--chat-input-shadow`), `COMPOSER_TEXT`, ↵ on the right. The tools sit
  unboxed in a row *below* the bar (+, Tools, @, mic, …), like claude.ai's
  model/effort row. Max width `max-w-3xl`.
- **Board Builder is a separate sidebar page (`/build`)**, never inside a
  board. It takes context (files, instructions, connectors such as Gmail) and
  produces a curated to-do list or board. Not designed yet.
- **Each board carries context like a claude.ai project** (instructions,
  files). The + menu's "Board instructions" is the entry. The panel itself
  isn't designed yet (claude.ai puts it in a right-hand column).

## Colour grammar (from DESIGN.md)

- **Blue** = something Kolumn understood or will act on: `/commands`, parsed
  dates and labels, preview and working rings.
- **Mauve-cream** = something *you* picked: selected cards, card mentions.

## Kept (sandbox concept name in brackets)

| Idea | What it is |
|---|---|
| Base bar [`base`] | The docked one-line composer above. |
| + menu [`menu`] | Add files or photos · Board instructions · Add from connectors ▸ Gmail / Google Drive / Google Calendar. |
| Tools menu [`tools`] | Grouped list: Organize (`/sort` `/group` `/tidy`), Plan (`/week` `/breakdown` `/triage`), Report (`/standup` `/today`). |
| Your own tools [`mytools`] | User-saved commands (e.g. `/kickoff`, `/client-update`) in the same menu. |
| Slash commands in blue [`slash`] | Typing `/` turns the text blue (mono) and filters the tools. |
| Command with blanks [`cmd`] | `/sort` becomes a blue token with fill-in pickers: "To do ⌄ by Due date ⌄". |
| @ mentions [`mention`] | @ lists cards/people; picks become inline mauve tokens. |
| Selection aware [`selection`] | Selected cards (mauve) become the command's scope. |
| Selection actions as one menu [`selmenu`, F2] | A single "2 cards ⌄" menu in the row. **Chosen over** icon buttons (F1) and small buttons with/without icons (F3/F3b). |
| Right-click a card [`rightclick`] | Context menu: Add to selection (⌘ click), Ask Kolumn about this card, Run a tool ▸, Open card, Rename. |
| Drag a card into the bar [`drag`] | The bar becomes a dashed blue drop target; the card joins the context. |
| Working on the board [`working`] | While it runs: the command token, a LetterWave status and Stop; touched cards get a blue ring. |
| Undo as a toast [`toast`] | Result + Undo via `showToast`, not a line in the composer. |
| Voice [`voice`] | Waveform + live transcript in the bar, X / ✓. |
| Context in the bar [`connectors`] | Attached email/file chips sit in the bar ("Re: Q3 launch plan", "Q3 brief.pdf"). |
| Recent commands on ↑ only [`history`, N] | Nothing shows until ↑ in an empty bar; then a small menu anchored left. Never full width. |
| Smart placeholder + shortcut [`hint`] | The placeholder suggests a relevant command and shows `⌘ J` to focus. |
| Live preview [`preview`, P] | While you type, the cards the request would touch go dashed blue and a "3 cards" badge counts them, before Enter. |
| The board is the answer [`answer`, Q] | Questions answer in one line in the bar; the matching cards are ringed on the board, with one next-step button. No chat panel. |
| Quick add, no AI [`quickadd`, R] | Task-shaped text is parsed locally (dates, `#labels` in blue), the row says "New card in To do · Sat, Dec 12 · urgent", ↵ becomes +, and Enter adds the card instantly without calling the AI. |

## Rejected

Suggestion chips, change receipt, plan view, thread peek, the status/Undo
line in the composer row, F1 icon-only selection actions, F3/F3b selection
buttons, hover-to-ask on a card (`hover`), recent commands that take up
space.

## Not decided

- **Klay at work** [`klay`, S] — PixelKlay in the bar while working. No verdict.
- **Scope and mode pickers** [`scope`, `mode`] — This board / Selected cards
  / All boards; Auto / Ask first. Shown in the mock but not ruled on.

## Later / parked

- Board context panel (instructions + files), Builder page design.
- **Board chats:** many chats per board, like chats under a claude.ai
  project, possibly a "project" grouping several boards that isn't a
  workspace. Brainstorm after the composer.
- When this is built, update CLAUDE.md's "AI workflow — paused" note, delete
  the sandbox file and the `TEMP sandbox` lines in `BoardView.jsx`. The AI
  files (`pillAgentLoop`, `toolExecutor`, the chat edge function) are due for
  the rework anyway; the composer is the UI half of it.

## First build (approved 2026-12-11)

The owner chose to build the bar and quick add now and leave the AI-shaped
features for the AI rework. Approaches considered: (1) bar + quick add + the
existing agent loop — chosen, because it ships without touching the parked AI
code; (2) the whole spec including AI tools, preview and answer — rejected for
now, it is the AI rework itself and several times the size.

**Built:**

- **Docked bar** at the bottom of every board, `max-w-3xl`, `COMPOSER_BAR`,
  always open, no dimming; replaces `QuickAddBar`. `⌘J` focuses it. ↑ in an
  empty bar opens recent entries (this session's, newest first) as a small
  menu anchored left.
- **Quick add, no AI.** Dates (today, tomorrow, weekday names, next week,
  "Dec 12") and `#labels` render blue as you type. The row reads
  "New card in <first column> · <date> · <labels>", the ↵ becomes +, and Enter
  adds the card to the first column immediately. Several lines or a comma list
  become several cards (the pill's old splitting rule).
- **Asking Kolumn** *(Claude's call)*: text that reads like a request — starts
  with a command verb (move, sort, delete, …) or ends in "?" — goes to Claude
  through today's `runPillLoop`, unchanged. The row says "Ask Kolumn"; `⌘↵`
  flips the guess. While it runs the bar shows LetterWave; the result comes
  back as a toast. No Undo for AI results yet (needs the rework).
- **Selection.** ⌘-click / Shift-click marks cards mauve. One "N cards ⌄" menu
  in the row: Set due date, Assign, Label, Clear selection. Right-click a
  card: Add to selection, Open card, Rename. *(Claude's call: Merge waits.)*
- **+ menu** *(Claude's call)*: only "Board instructions", which opens the
  existing board panel. Tools, @, mic, files and connectors stay out until
  they work — no dead buttons.
- **Cleanup:** delete the sandbox file, the `TEMP sandbox` lines and
  `QuickAddBar`; update CLAUDE.md.

**Not in this build:** slash tools, @ mentions, live preview, the answer,
working rings, drag-into-bar, Klay, scope/mode pickers, connectors, voice.
