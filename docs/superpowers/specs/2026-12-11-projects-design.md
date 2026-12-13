# Projects — decision record

Status: Built on `feat/projects` (not merged).
Sandbox: `src/pages/sandbox/ProjectsSandbox.jsx` (TEMP, dev-only), at
`/sandbox/projects?v=list&lv=k&rail=q1`. Screenshots: `2026-12-11-projects/`.

## The idea

Two levels, both kept:
- **A board can act as a project:** its own chats and context.
- **A Project** is a new container that holds several boards, plus their
  chats and context. It is **not** a workspace.
- The Builder is how a project gets made ("builder builds project").
- The name is "Projects" for now.

## Locked: the Projects list page (`q1.jpg`, `q1d.jpg`)

- Header: "Projects" title, the "All projects ⌄" view menu (see Settled), a
  search icon and one primary **New project** button.
- Left (about two thirds): project cards in **two columns**, under **Pinned**
  and **Recent**. The cards look like kanban cards: `--surface-page` fill,
  `--color-mist` border, hover to `--surface-card` + `--ink-soft`. Each card
  is a **fixed 150px tall** and shows a folder icon tile, name, the board
  names, a two-line description, `CARD_CHIP`s (done/total, last edited, ▦
  board count) and avatars.
- Right (320px, sticky): only **"Every project uses"**, with the note "Set
  once. A project can add its own." and three claude.ai-style context rows:
  Instructions → Edit, Files → Add, Connectors → Manage.
- No tabs. Making a project lives behind the New project button, not on the page.

### Settled (2026-12-11): no stack, and a view menu (`list-h.jpg`, `shared-a2.jpg`)
- **H, no stack.** Every project card is one flat, fixed-size card. The second
  line names the boards ("Welcome · Content calendar · Bug bash", truncated),
  and a ▦ board-count chip sits with the done/total and last-edited chips.
  F (the plain deck, `stack-f-vs-h.jpg`) was set aside.
- **A2, a view menu.** "All projects ⌄" in the header, left of search, is a
  `Menu` with radio rows: All projects 8 / Yours 6 / Shared with you 2, a
  divider, then Archived 3. The page keeps Pinned and Recent for the chosen
  view; no tabs, no extra sections. A1 (a "Shared with you" section plus an
  Archived row, `shared-a1.jpg`) and A3 (shared mixed into Recent with an
  owner mark, `shared-a3.jpg`) were set aside.

## Explored and set aside
- Rounds 1–2: plain grid, hairline list, tabs + ListRow, progress cards,
  builder on top (`?lv=a`–`e`). Round 1 was "way too haphazard".
- G, the named deck: too tall, and leaves gaps.
- A creation panel on the right: I/J (`lv4-*.jpg`), 10 mixed right-side
  ideas, 16 creation ideas A–P plus Q–X, all lettered (`allp*.jpg`),
  F+P+Q+R combined (`fp*.jpg`), and editable Q2–Q5 (`q-sheet.jpg`).
  The owner chose the simple read-only Q1. The editing styles in Q2–Q5 (drop
  zone, slim strip, whole-card drop target, a single chat-style box) are
  candidates for what Edit/Add open.
- Ideas worth remembering: P (one builder, every source under +), C (template
  tiles), M (projects suggested from connected apps), and S/T/U/V (needs you,
  this week, activity, inbox), which may belong on the Dashboard.

## Locked: the project page (`pv1s1.jpg`, `pv1s1d.jpg`)

Sandbox: `/sandbox/projects?v=page&pv=1&bc=1`.
- Header: breadcrumb "Projects / Q3 Launch", and Share.
- The title with member avatars, then a one-line description.
- **Chat box** "New chat in Q3 Launch" (+ and send), with **no board picker**.
- **Boards**: small cards in two columns (S1), each showing an icon tile and
  name, then done/total + last-edited `CARD_CHIP`s. **No second line, no
  description.** A dashed "New board" card comes last.
- **Chats**: the project's own chats, title + date. **No board tag.**
- Right column: **"This project uses"** ("On top of everything in Every
  project uses"), with the same Instructions / Files / Connectors rows.

Rule this sets: **a chat belongs to exactly one place**, a project or a
board, never a project narrowed to one board. Board chats live on the board.

Set aside: PV2 (Boards/Chats tabs), PV3 (chat-first, boards in the right
column), PV4 (boards first, chat box at the bottom), and board cards
S2 (one-line description) and S3 (one row).

## Locked: the New project dialog (`plus-none.jpg` +2, `plus-files.jpg` +2, `n1b-conn.jpg`)

Sandbox: `/sandbox/projects?v=list&lv=k&rail=q1&new=1b&plus=2` (`&open=files|conn`).
- Same shell as `CreateBoardModal`: `DIALOG_PANEL`, title "Create a project",
  sub "Boards, chats and the context they share.", × close,
  Cancel / **Create project** (`DIALOG_ACTIONS`). Width `max-w-lg`.
- Required: **What are you working on?** (Input large). **What are you
  trying to achieve?** (Textarea filled) is optional since 2026-12-13
  (owner, audit W3; it was required too).
- **Optional**: three hairline rows: Instructions, Files, Connectors. Each
  shows icon, label, a grey hint and a ghost **Add** button (+2). Add opens
  the section in place and the button becomes **Done**. Several can be open at once.
  - Instructions: filled Textarea.
  - Files: file rows (icon, name, size, ×), then the slim dashed "Drop files
    or click to upload" strip, then "PDF, docs, spreadsheets, images · up to 30 MB each".
  - Connectors: one row per app, each with a Switch and a line saying what
    *this project* would read (Gmail → "Label: Launch"), then "Browse all
    connectors →".
- No AI needed. Whatever is filled in here appears in the project page's
  "This project uses" column.
- Rule: **arrow = show or hide what exists; "Add" = create what doesn't.**

Set aside: N2 (builder dialog), N3 (its own page), N4 (two steps), 1a (all
open), 1c (two columns), and the other + styles: +1 (plus icon), +3 (round
plus on the left), +4 (a row of buttons), +5 (arrow), +6 (dashed rows).
The builder (N2/N3, P) comes back when the AI work picks up again.

## Locked: a board acting as a project (`board-b3.jpg`, `board-b3-inproj.jpg`, `board-b3-dark.jpg`)

Sandbox: `/boards?docked=base&ctx=3&order=uses` (`&inproj=1`).
- Every board has its own context and its own chats, whether or not it is
  in a project. They live in a **floating panel** over the right edge of the
  board, opened from a header button (mirrored `SidebarSimple`, left of
  sort/filter). The board keeps its full width, and × closes the panel.
- Panel: 340px, `rounded-2xl`, `--surface-popover`, 1px `--border-default`,
  `--shadow-overlay`, top of the board to just above the composer, and it
  scrolls. **No board name**: the page title already says it.
- Order, top to bottom:
  1. **This board uses**, with × on the same line.
     - If the board is in a project: "Part of Q3 Launch ↗" and "Also uses the
       project’s instructions, 3 files and Gmail." The board's rows below
       add to the project's.
     - Instructions (Edit, 3-line clamp), Files (Add, file lines),
       Connectors (Add): the same rows as the project page.
  2. **Chats**, + New chat, then the board's chats (title + date, the current
     one mauve-cream). One-place rule: these are this board's chats only.
- Open: what happens to the panel when a chat is opened (it becomes the
  chat, or the chat opens in its own view). Decide with chats linking (5).

Set aside: B1 (fixed column, takes about 300px from the board), B2 (column
with tabs), B4 (chats above the composer, context under the header button),
B5 (panel with tabs), B6 (chats first, context in one row), B7 (panel at
the bottom right), B8 (the composer grows upward), and B3 with chats on top
or the board name in the header.

## Locked: the sidebar, S7b (`sidebar-s7.jpg`, `sidebar-s7b-open.jpg`, `sidebar-s7-board.jpg`)

Sandbox: `?proj=pinmix` on `/boards?docked=base&inproj=1` or
`/sandbox/projects?v=page&pv=1&bc=1`.
- **Projects** is a nav row (under Chats) that opens the Projects list. It is
  always there.
- **No hierarchy.** Projects do not appear in the sidebar unless pinned.
- **Pinned** is a section above Boards that appears only once something is
  pinned. It holds **projects and boards** as flat rows (folder icon for a
  project, the board's own icon for a board), in the order they were pinned.
  Drag to reorder later. A pinned project is one row: clicking it opens the
  project page, and no boards are listed under it.
- **Boards** stays the full flat list, including boards that are in projects.
  A pinned board shows in both Pinned and Boards.
- Pin and unpin from the ⋯ menu on a project card or board row (and on the
  Pinned row). Pinning here is the same action as the Projects list's Pinned.
- **One selection at a time**, on the most specific row that exists:
  - a pinned project's page → its Pinned row, and "Projects" goes plain
  - an unpinned project's page, or the Projects list → "Projects"
  - a board → that board's row
- Which project a board belongs to shows on the board, not in the sidebar:
  the "Q3 Launch / Welcome" title and the panel's "Part of Q3 Launch ↗".

Set aside (`sidebar-s1-s6.jpg`): S1 (folders that open in place), S2 (a section
per project), S3 (Recents mixing projects and boards), S4 (nav row only, no
pins), S5 (the sidebar switches into the project), S6 (a Projects section of
plain rows), and S7 (pinning projects only).

## Locked: from a board to its chat and back (`chat-flow-t4.jpg`, `chat-peek.jpg`, `chat-back-r4.jpg`, `chat-back-motion.jpg`)

The chat page itself stays as it is (`ChatPage.jsx`). This is only the way in
and the way out.

Sandbox: `/boards?docked=base&inproj=1&proj=pinmix&ctx=3&order=uses&chat=peek3`
(peek), `&chat=expand` (mid-motion); `/sandbox/projects?v=chatpage&r=4&proj=pinmix`
(chat page).
- **Peek (read-only).** Clicking a chat in the board panel turns the panel
  into that chat: a header with ← (back to the panel's list), the title,
  ⤢ (open chat) and ×; the whole conversation, scrollable; a footer with
  "Today · 4 messages" and **Open chat →**. There is no reply box, and the
  board's composer does not change mode: it still starts a new chat. One
  job per place: the panel is for looking, the chat page for talking, the
  composer for new requests to the board.
- **Open chat (or ⤢):** the panel grows over the board (the board fades)
  into the chat page. This is a shared-element motion (`motion` `layoutId`).
  With reduced motion (both triggers) it is a plain page change.
- **The way back:** the breadcrumb **Q3 Launch / ▦ Welcome / chat title** in
  the top bar, with the board's icon in front of the board's crumb, and
  **Esc** goes back to the board, shown as "Esc Back to board" at the right
  of the top bar. Going back plays the motion in reverse and lands on the
  board with the peek still open on that chat. Browser back does the same
  (the board + peek state lives in the URL).

Set aside:
- T1 (straight page change), T2 (grow with no peek), T3 (a peek with only the
  last exchange)
- P1/P2 (replying in the panel, through the board's composer or the panel's
  own box)
- O1–O4 (earlier open-in-place ideas)
- K2/K3 and R1–R3, R5, R6 (Open board button, mini board card, floating pill,
  thin board tab, "Working on" chip)

Data, for the build:
- **Data:** each chat gets one optional `board_id` *or* `project_id`, never
  both. `chat_threads` has neither today.

## Locked: the Chats page stays as it is (`chats-c1-c5.jpg` for what was set aside)

- `ChatListPage.jsx` does not change. Every chat, whatever its place, is
  listed newest first with title and date: it stays the one place to find
  any conversation.
- A chat's place shows once it is open (the breadcrumb Q3 Launch / ▦ Welcome
  / chat, and Esc back to the board). Chats *about* a board or project are
  listed in the board panel and on the project page.
- Set aside: C1 (a place tag on the right), C2 (place as a second line), C3
  (filter tabs), C4 (grouped by place), C5 (only chats with no place). C1 can
  be added later on its own if the place is missed in the list.

## Next pieces
None. Every piece is locked. Next is an implementation plan (data model:
`projects` table, `boards.project_id`, `chat_threads.board_id` / `project_id`,
pins, "Every project uses" context; then the screens in the order above).
When it is built, delete the sandboxes (`ProjectsSandbox.jsx`,
`DockedBoardComposer.jsx`) and every line marked `TEMP sandbox`.

## Known debt
- Storage objects in the `context-files` bucket are not removed when a project, board or account is deleted (only their `context_files` rows cascade); a cleanup of the `<user_id>/project-<id>/`, `board-<id>/` and `<user_id>/` prefixes is owed.
