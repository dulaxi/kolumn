# Chat lists audit — 2026-12-13

Owner: "I do not like chat list." Every place the app lists chats, checked
against DESIGN.md, against each other, and against claude.ai as it is today.

**Resolved 2026-12-13.** The owner approved the proposal (sandbox
now | proposed). Every finding is fixed by one row, `ChatRow` / `ChatListItem`,
built to claude.ai's Library and recorded in DESIGN.md (§ List pages, the
Radius table and Font weights). On findings 7 and 16: starred chats sit
first under "Starred", and a project lists its boards' chats.

## Where chats are listed

| # | Where | Built from | Row |
|---|---|---|---|
| 1 | Chats page `/chat` — `src/pages/ChatListPage.jsx` | `ChatRow` | 53px, hairline under each, "2 days ago" right, X delete on hover |
| 2 | Project page › Chats — `src/pages/ProjectPage.jsx:280` | `ChatRow` | the same row, no delete |
| 3 | Board panel › Chats — `src/components/board/BoardPanel.jsx:183` | `ListRow` | 32px, no lines, "Dec 13" right |

Not lists, but they touch them: the board panel's chat peek
(`BoardChatPeek.jsx`, footer "Today · 3 messages") and the route loading
skeleton (`RouteLoadingShell.jsx`, generic rows for `/chat`). The sidebar,
Search (⌘K) and Home do not list chats.

## claude.ai today (measured live 2026-12-13, Your library › Recents)

DESIGN.md's Chats rule was measured on 2026-12-09, and claude.ai has changed
since then:
- Rows are grouped under day headings: Today, Yesterday, then "Friday Dec 11".
  The headings are 13px, weight 435, secondary ink.
- Each row has two lines. The title is 14px primary. Under it, a 13px
  secondary line gives the kind, the time and the place
  ("Code session · 2m ago · kolumn").
- Times are short: "2m ago" or "3h ago" today, and a clock time ("10:48 PM")
  under older day headings.
- Rows are 64px with no lines between them. The hover fill has a 16px
  radius.
- On hover, a 28px "⋯ More options" button sits just after the title.
- The search field is always shown in the header, with ⌘F.

## Findings

**1. Three chat lists, two different rows, three looks.** OWNER-CALL
- Now: lists 1 and 2 use `ChatRow` (53px, hairlines, "x days ago"). List 3
  uses `ListRow` (32px, no lines, "MMM d").
- DESIGN: no rule names one chat row for every place.
- Change: one chat row used everywhere. Which look it takes is finding 2.

**2. Our list copies an older claude.ai.** OWNER-CALL
- Now: one line per chat, date on the right, a hairline under each row.
- claude.ai now: grouped by day, two lines (title plus a grey detail line),
  64px rows, no lines, a ⋯ menu.
- Change, if picked: group by day, and use the detail line for the chat's
  place ("Website relaunch · Welcome board") and its time. This also covers
  findings 6 and 9.

**3. The hairline curves up at both ends and runs past the column.** VISIBLE
- Now: `ChatRow.jsx:11`. The line is an inset shadow on a row with
  `rounded-lg`, so its ends bend. The `-mx-3` bleed carries it 12px past the
  text on each side. It shows on phones and on the project page.
- DESIGN: §4 says lists and dividers sit on the content edge.
- Change: drop the lines (claude.ai today), or draw them as a square border
  on the content edge.

**4. Delete is a bare X that only appears on hover.** VISIBLE
- Now: `ChatListPage.jsx:87`, `opacity-0 group-hover:opacity-100`. There is
  no way to delete a chat on a phone or tablet. The icon is 14px.
- DESIGN: review checklist ("A hover-only control needs a touch path"). §5
  says 20px icons in buttons.
- Change: a ⋯ `Menu` (Rename, Star, Delete), as claude.ai does. It is always
  shown on touch screens.

**5. The rows on the Chats page can't be opened with the keyboard.** INVISIBLE
- Now: `ChatRow.jsx:25`. A row that has actions is a `<div onClick>` with no
  tab stop, so Tab only reaches the X.
- Change: make the title a real link (`<Link to=/chat/id>`). Cmd-click then
  opens a new tab too, and all three lists get this.

**6. Dates are written three ways.** VISIBLE
- Now: "less than a minute ago" (lists 1 and 2), "Dec 13" for today (list 3),
  and "Today" (the peek footer, under the same list).
- Change: one short format, claude.ai's: "2m ago" or "3h ago" today,
  otherwise the day.

**7. Starred chats jump to the top, but nothing shows a star.** OWNER-CALL
- Now: `ChatListPage.jsx:29` sorts `starred` first. No star is drawn, and
  nothing in the list can star a chat.
- Change: show starred chats under a "Starred" heading and add Star to the
  ⋯ menu, or stop sorting by star.

**8. The Chats page shows the empty state while it loads.** VISIBLE
- Now: on a fresh load, "Looking to start a chat?" with Klay shows first,
  then the list replaces it (seen on a reload of `/chat`).
- DESIGN: states. Loading is `Skeleton`.
- Change: show skeleton rows until the chats have loaded.

**9. The Chats page doesn't say where a chat lives.** OWNER-CALL
- Now: board, project and loose chats look the same.
- Change: the detail line from finding 2 ("Welcome board").

**10. The search field is hand-built.** VISIBLE
- Now: `ChatListPage.jsx:64`. It uses a raw `<input>` 36px tall, a 0.5px
  border and a muted icon, and opens under the header.
- DESIGN: Parts → `Input` (filled). §5: never a muted icon.
- Change: use `Input` with `leadingIcon`, or an always-shown header search
  like claude.ai's.

**11. "No conversations matching…" is hand-built muted text.** VISIBLE
- Now: `ChatListPage.jsx:94`.
- Change: match Projects' no-results state.

**12. The page title says "Chat"; the sidebar and the sections say "Chats".** VISIBLE
- Change: use "Chats".

**13. "New chat" is a hand-built button.** INVISIBLE (to confirm)
- Now: `TOOLBAR_BTN` classes. The sibling, Projects' "New project", is
  `Button size="sm"`.
- Change: use `Button size="sm"`, with a + square on phones (the Projects
  rule from 2026-12-13).

**14. Each list hovers in a different colour.** VISIBLE
- Now: `ChatRow` uses `--surface-hover`; `ListRow` uses
  `--fill-ghost-hover`.
- Change: this goes away with finding 1.

**15. An empty Chats section shows on the board panel but hides on the
project page.** VISIBLE
- Now: the board panel shows a "Chats" heading over nothing. The project
  page hides the section.
- Change: pick one way. A line such as "No chats on this board yet" under
  the + is the board-panel way.

**16. A project's Chats list leaves out the chats on its boards.** OWNER-CALL
- Now: `chatsForProject` returns only the chats placed on the project
  itself.
- Change: decide whether a project's list also gathers its boards' chats,
  with the board named in the detail line.
