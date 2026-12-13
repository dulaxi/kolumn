# Kolumn functional bug audit (development branch, read-only)

Scope covered: boardStore slices, projectsStore, settingsStore, boardSharingStore, workspacesStore (sentinels), cardSelection/composer stores, useBoardDnd, useAppData, board components, composer non-AI parts, projectSync, contextFiles.
All findings below were confirmed by reading code, none by running it unless stated. Paths are under /Users/dulaxi/Projects/gambit-kanban/src.

## Lead: "/week" blue then plain after a space

Verdict: the colour is intended, but the behaviour behind it is a gap.
- Blue is not a command entity. `BoardComposer.jsx` `tokens` memo: `if (slash.open) return [{start:0,end:text.length,kind:'command'}]`. It means "the slash list is open".
- `useComposerTools.js`: `query = !command && overlay === null && /^\/\S*$/.test(text)`. A space breaks `\S*$`, so `query` becomes null, the list closes and the blue goes. No entity was ever created. An entity only comes from `tools.pick` (Enter, Tab or a click on a list row).
- After the space, `guessIntent('/week ')` is 'card', so `highlightTokens` finds nothing and the text is plain.
- Enter on "/week " then reaches `submit()`, which has no `commandEntity`, so it takes the `addCards` path and creates a card titled "/week".
- `composerTools.buildPrompt` has a branch for "a bare /sort typed without a token is the command itself", but no caller can reach it. That branch suggests typed commands were meant to be recognised.
- Fix options:
  - In `submit`/`onChange`, resolve an exact `^/(\w+)\s*$` to a built-in or user tool and `tools.pick(tool, true)`.
  - Or, on space after an exact command match, auto-pick it, so the blue token survives.
  - Or, at minimum, keep the blue on an exact-match `/word ` prefix.

## Findings (most severe first)

**1. Quick-add "Undo" never deletes the added cards, and the same bug breaks Discard on a draft saved within the insert latency.** severity high — CONFIRMED
- Where: `components/board/composer/useQuickAdd.js:41-47` `deleteCard(id, { silent: true })`, where `id` is what `addCard` returned. `store/boardStore/slices/cardsSlice.js:197` returns `tempId`. `deleteCard` (:412-420) does `prevCard = get().cards[cardId]; if (!prevCard) return`.
- Scenario: type "buy milk tomorrow" and press Enter. The toast says "Added to To Do" with Undo. The insert finishes and the temp card is swapped for the real one. Click Undo a second later: `cards[tempId]` is gone, so `deleteCard` returns early and nothing is deleted.
- If Undo is clicked while the insert is still in flight, `deleteCard` removes the temp card locally and sends `.delete().eq('id','temp-…')`. Postgres rejects the non-uuid, so the rollback re-inserts the temp card and shows "Failed to delete task". Meanwhile the insert lands and the real card appears anyway.
- `InlineCardEditor.discard`/`leaveRef` (:174-186) call `deleteCard(resolvedId)`. If a blank draft is escaped within roughly 300ms, `resolvedId` is still the temp id and the same thing happens.
- Fix: in `deleteCard`, map the id through `get()._tempIdMap[cardId]`. If the card is still `_optimistic` (no mapping yet), await `waitForRealCardId(cardId)` first. In `useQuickAdd`, resolve ids with `waitForRealCardId` before the Undo deletes.

**2. Escape while typing the card description loses the edit.** severity high — CONFIRMED
- Where: `components/board/CardDetailPanel.jsx:200-213` (`handleSave` and `handleSaveAndClose`) and the description `contentEditable` (:~480). The description only reaches state in `onBlur` (`setDescription(innerText)`). `components/ui/Modal.jsx:172-179` handles Escape in a capture listener on `document`.
- Scenario: open a card, click the description, type, press Esc.
  - `Modal.onKeyDown` calls `activeElement.blur()`. React queues `setDescription`, and `scheduleSave` sets dirty.
  - It then immediately calls the stale `handleClose`/`handleSaveAndClose`.
  - That closure holds the old `description`, clears the autosave timer, sets `isDirtyRef=false` and saves the old text.
  - The unmount cleanup sees "not dirty", so the typed description is silently discarded.
- Fix: read the description from `descriptionRef.current?.innerText` inside `handleSave` while editing, or keep description in state on `onInput`, as the title already does.

**3. Enter inside a portalled child (label search, assignee search) bubbles to the inline editor's root `onKeyDown` and saves and closes the editor. Enter on any focused button does the same.** severity medium — CONFIRMED (React synthetic events bubble through portals)
- Where: `components/board/InlineCardEditor.jsx:197-208`. `if (e.key==='Enter' && !e.shiftKey){e.preventDefault(); handleSave()}`. It checks neither `e.defaultPrevented`, `e.target`, nor `isComposing`. `LabelAutocomplete.jsx:167` handles Enter but does not stop propagation.
- Scenario:
  - Click Label, type "bug", press Enter. The label is added and the whole new-task editor also closes.
  - Tab to Discard and press Enter. `preventDefault` kills the click and the card is saved instead of discarded.
  - A CJK IME confirm-Enter in the title saves the card.
- Fix: return early when `e.defaultPrevented`, `e.nativeEvent.isComposing`, or the target is a `button`/is not the title or description field.

**4. Saving a new card with no title drops the description, date, assignees and checklist.** severity medium — CONFIRMED
- Where: `InlineCardEditor.jsx:148-152` `persist(){ if (!trimmedTitle) return … }`. `handleSave` and `leaveRef` call it and then close. `isBlank()` is false, so the discard path is not taken either.
- Scenario: New task, type only a description or pick a deadline, press Save or Esc. The editor closes and the card stays as an empty "Untitled task" with none of the typed data.
- Fix: persist with title `'Untitled task'` (as `CardDetailPanel` does), or refuse to close and focus the title.

**5. After deleting the active board, the fallback board is activated without loading its cards or resubscribing realtime.** severity medium — CONFIRMED
- Where: `store/boardStore/slices/boardsSlice.js:430-440` sets `activeBoardId: remainingIds[0]` directly. `BoardsPage.jsx:54-74` only syncs the URL. The boot path only loads the active board's cards (`fetchBoards` scoped load).
- Scenario: you have boards A (active, cards loaded) and B (never opened). Delete A. B renders with its columns and zero cards. `_loadedBoardCards` lacks B and nothing calls `fetchBoardCards`. Realtime stays filtered to A's deleted id (`board-detail-A`), so B gets no live updates.
- The same missing resubscribe happens in `addBoard` (:347-356). It sets `activeBoardId` without `subscribeToBoards`, so realtime for the new board's cards and columns is not wired until the next `setActiveBoard`.
- Also `setActiveBoard(null)` stores the string `"null"` in localStorage.
- Fix: call `get().setActiveBoard(newId)` (or `fetchBoardCards` plus `subscribeToBoards`) instead of raw `set`. Remove the key when null.

**6. Archived cards loaded on demand corrupt drag indices.** severity medium — CONFIRMED
- Where: `store/boardStore/slices/cardsSlice.js:508-552` `moveCardLocal` filters `c.column_id === columnId` without `!c.archived`. `hooks/useBoardDnd.js:100-105` `getColumnCards` filters `!c.archived`, and the hook passes those indices.
- Scenario: open a board's Archived view (`fetchArchivedCards` puts archived rows into `state.cards`). Archived card X, at position 0, sits in column "To Do". Drag the second visible card down. `fromCards[fromIndex]` picks the wrong card because X occupies index 0. The wrong card moves, and archived cards are re-positioned and persisted.
- Fix: filter `!c.archived` in `moveCardLocal` (both lists), or pass ids rather than indices.

**7. Cancelled drag (Esc) leaves the card in the wrong column locally.** severity medium — CONFIRMED
- Where: `hooks/useBoardDnd.js:161-167` `handleDragCancel`. `handleDragOver` has already called `moveCardLocal` cross-column. Cancel resets the refs but never reverts, persists or refetches.
- Scenario: drag card from To Do over Done, press Esc. It stays in Done in the UI, but the DB still says To Do. After the next refetch or reload it jumps back, and `completed` was already set false locally.
- Fix: on cancel, `moveCardLocal` back to `dragOriginRef` (as the composer-drop branch does), or refetch the board.

**8. The 'n' shortcut ignores open modals and card panels.** severity medium — CONFIRMED
- Where: `components/layout/AppLayout.jsx:~126`. `{ key:'n', when: () => onBoardsPage, … }`. `aDialogIsOpen` only covers search, shortcuts, settings and create-board. It does not cover the `CardDetailPanel`, label manager, share modal or confirm modals, and `?` stays live by design.
- Scenario: open a card (focus on the modal body or a button, not a text field) and press n. `BoardsPage.newCard` creates a card and opens the inline editor behind the modal. Also `n` with no columns silently does nothing.
- Fix: add `!document.querySelector('[aria-modal="true"]')` to `when` (as ⌘J already does).

**9. Detail-panel autosave rewrites all fields from a stale form snapshot, clobbering concurrent remote edits.** severity medium — PLAUSIBLE
- Where: `CardDetailPanel.jsx:154-171` and the cleanup at :177-196. They write title, description, assignees, due date, checklist and priority together. The external-resync effect (:137-152) is skipped while `isDirtyRef`.
- Scenario: user A edits the description. Meanwhile user B changes the priority and the realtime echo arrives. A's form is dirty, so it is not re-synced. A's autosave then writes the old priority back.
- Fix: send only changed fields (diff against `card`), or merge remote changes into untouched fields.

**10. Edit made to an optimistic (temp) card before the insert returns is lost for several fields.** severity medium — CONFIRMED
- Where: `cardsSlice.js:149-163` swap merge. It only carries over title, description, assignee_name, assignees, assignee_refs, priority, due_date and checklist. `updateCard` returns early for temp ids (:284) and never persists.
- Scenario: New task, pick an icon, or drag/move the new card to another column, within about 300ms. `icon`, `completed`, `column_id` and `position` are not merged, so they vanish when the real row replaces the temp card.
- Fix: after the swap, send an `updateCard` with the diff between `tempCurrent` and `optimisticCard` (or merge all differing keys).

**11. `addCard` / `addColumn` positions collide after any delete.** severity medium — CONFIRMED
- Where: `cardsSlice.js:44-46` `position = columnCards.length`. `columnsSlice.js:19-21` `position = boardColumns.length`. Neither `deleteCard` nor `deleteColumn` renumbers.
- Scenario: positions are 0,1,2. Delete the first card and add one. The new card gets position 2, the same as the existing third card. Order between them is whatever the sort tie falls to (object insertion order, so it can flip after a reload). Columns can tie the same way.
- Fix: use `max(position)+1`, or renumber on delete.

**12. `removeLabelFromCard` has no rollback.** severity medium — CONFIRMED
- Where: `store/boardStore/slices/labelsSlice.js:65-85`. It updates optimistically, then on error only toasts. The label stays removed in the UI while it is still attached in the DB until a refetch.
- Fix: restore the id in `cardLabels[cardId]` on error. `deleteLabel` (:146-165) has the same gap in spirit: it restores whole snapshots (`set(before)`), which can clobber concurrent changes.

**13. `updateCard` and `completeCard` rollback restore the whole previous card object.** severity medium — PLAUSIBLE
- Where: `cardsSlice.js:275-298` (`prevCard`) and :394-396 (`card`). Also `projectsStore.mutate` :30 and `reorderColumns` :87-105 restore whole snapshots.
- Scenario: edit A (title) is in flight, and edit B (priority) is applied optimistically and succeeds. A fails and restores `prevCard`, so B's priority reverts locally even though it is saved in the DB. They diverge until the next refetch.
- Fix: roll back only the keys that this call changed.

**14. `updateCard` on a card that no longer exists creates a ghost card.** severity medium — PLAUSIBLE
- Where: `cardsSlice.js:276-281` `{ ...state.cards[cardId], ...dbUpdates }`. When the card was just deleted, this inserts a card with no id, board or column. A comment in `CardDetailPanel` (:182) acknowledges the problem, but only that call site guards against it.
- Scenario: realtime DELETE arrives, then a pending autosave, inline editor persist or checklist toggle fires. A ghost card renders and the DB update affects 0 rows.
- Fix: bail out in `updateCard` if `!get().cards[cardId]`.

**15. Dropping the dragged card outside any droppable, or persisting, rewrites `completed` and positions from a possibly stale local snapshot.** severity medium — PLAUSIBLE
- Where: `cardsSlice.js:555-571` writes `completed` and `position` for every affected card. Realtime card echoes are discarded while `_isDragging` (`realtimeSlice.js:116,141`).
- Scenario: during a long drag a collaborator completes card B in the same column. The echo is dropped. On drop, B is persisted with `completed:false`, undoing their change.
- Fix: write only `column_id` and `position` (plus `completed` for the moved card), and refetch after any drag that ended with dropped echoes.

**16. @-mention "People" list is empty unless the Share dialog was opened for that board.** severity medium — CONFIRMED
- Where: `components/board/composer/useMentions.js:30` reads `useBoardSharingStore(s => s.boardMembers[boardId])`. `fetchBoardMembers` is only called from `BoardShareModal.jsx:59`.
- Scenario: open a shared board and type `@`. Cards and sections appear, people never do.
- Fix: call `fetchBoardMembers(boardId)` from `BoardComposer` on mount, or use `useBoardMembers`.

**17. Per-board UI state leaks across boards in `BoardsPage`.** severity low/medium — CONFIRMED
- Where: `pages/BoardsPage.jsx:25-28`. `filters`, `sortBy`, `editingCardId` and `inlineCardId` are never reset when `activeBoardId` changes. `BoardView.jsx:25-27` `isAddingColumn` and `newColumnTitle` are not reset either.
- Scenario: filter board A by label "bug", switch to B. B's columns look empty, because "bug" is not a label there. An open card panel from A stays over B when the board is switched by a path that does not go through the card.
- Fix: key `BoardView`/filters by board id, or reset in an effect on `activeBoardId`.

**18. The overdue/due-today reminder uses the UTC date.** severity low — CONFIRMED
- Where: `hooks/useAppData.js:85` `new Date().toISOString().split('T')[0]`, compared against `card.due_date.split('T')[0]`.
- Scenario: at 9pm in UTC-5 (or 7am in UTC+10), "today" is already the next or previous UTC day. Tasks are reported overdue a day early or late. Elsewhere the app uses local days (`parseDueDate`, `dueDay`).
- Fix: use `format(new Date(),'yyyy-MM-dd')` and compare local days.

**19. Recurring tasks: 'weeks' unit treated as days, UTC parse shifts the date.** severity low — CONFIRMED
- Where: `utils/dateUtils.js:35-38` `addRecurrenceInterval` handles only 'months', else `addDays`, but the schema allows `'weeks'` (`supabase/schema.sql:1105`). `cardsSlice.js:685` `new Date(task.recurrence_next_due)` parses a date-only string as UTC midnight, then `format()` uses local time.
- Scenario: a weekly recurrence spawns after 1/7 of the intended time. In negative-UTC timezones the next date drifts one day earlier every cycle. Also, two tabs both running `spawnRecurringTasks` before the original's recurrence is cleared will spawn duplicates, and the spawned card reuses the original's `position`.
- Fix: add a `weeks` case, use `parseDueDate` for parsing, and clear the recurrence on the original first.

**20. `fetchBoardCards` failure leaves a board looking empty with no message.** severity low — CONFIRMED
- Where: `boardsSlice.js:186-187`. On error it logs and returns. `finally` clears the loading flag but `_loadedBoardCards` is not set and no toast is shown. `ensureAllCardsLoaded` and `fetchArchivedCards` fail silently in the same way.
- Scenario: a flaky network on first visit shows the board's columns with no cards and no error. The next `setActiveBoard` retries, but nothing tells the user.
- Fix: toast on failure and offer a retry.

**21. `addBoard` ignores column-insert errors.** severity low — CONFIRMED
- Where: `boardsSlice.js:334-358`. `colsRes.error` is only logged on the failure path of the board fetch. If the column insert fails but the board loads, the user gets a board with no sections and a success toast. The toast also uses the unsanitised `name`.
- Fix: check `colsRes.error`, and clean up or toast.

**22. `fetchBoards` active-board resolution mishandles the '__all__' sentinel.** severity low — PLAUSIBLE
- Where: `boardsSlice.js:74-76` `current && boardMap[current] ? current : saved && …`. When `current === '__all__'`, `boardMap['__all__']` is undefined, so it falls to the saved value. Only matches if localStorage says '__all__' as well. The later `live` check (:130-133) papers over most of it.
- Fix: treat `'__all__'` as valid in the `current` check.

**23. A realtime echo can resurrect a card or board during the 5s undo window.** severity low — PLAUSIBLE
- Where: `helpers.js:34` `mergeCardEcho` (no existing-card check) and `realtimeSlice.js:52` (boards UPDATE re-inserts).
- Scenario: delete a board or card, and during the 5s "undo?" window an UPDATE for it arrives (for example another user's edit, or `next_task_number` changing). The item reappears, then the delete commits.
- Fix: track "pending delete" ids and ignore echoes for them.

**24. `undoableDelete` ids and toast DOM injection.** severity low — CONFIRMED
- Where: `helpers.js:55-59` `id = String(Date.now())`. Two deletes within the same millisecond share a toast id and an undo event. The undo button is injected by DOM querying `[role="status"]` and matching `textContent.includes(message)`, which is brittle (two "Task deleted — undo?" toasts get one button).
- Fix: use a nanoid and use `showToast.undoable`.

**25. `settingsStore` persists transient UI flags.** severity low — CONFIRMED
- Where: `store/settingsStore.js:157-161` has no `partialize`. `mobileMenuOpen` and `workspaceSidebarOpen` (plus `_sidebarBeforeWorkspace`) are saved.
- Scenario: close the tab with the mobile menu open and it opens again on reload. A persisted `workspaceSidebarOpen: true` plus `sidebarCollapsed: true` also comes back.
- Fix: `partialize` them out.

**26. Column reordering is dead code.** severity low — CONFIRMED
- Where: `Column.jsx:47` takes `dragHandleProps`, but `BoardView.jsx:217-233` never passes it and has no sortable context for columns. `useBoardDnd`'s column branch and `reorderColumns` are unreachable from the UI.
- Fix: wire it up or remove it.

**27. Clearing the title in the detail panel leaves a blank heading that never saves.** severity low — PLAUSIBLE
- Where: `CardDetailPanel.jsx` title `contentEditable` (children are `{card.title}`). Select-all and delete, then blur. `scheduleSave` saves `d.title.trim() || card.title` (the old title), but React sees the same string and does not rewrite the DOM, so the panel shows an empty title until reopened.
- Fix: on blur, reset `textContent` to the saved title when empty.

**28. Sorting a column by anything but "manual" breaks drag reorder.** severity low — PLAUSIBLE
- Where: `Column.jsx:25-45,91-99` renders a sorted view, while `useBoardDnd` and `moveCardLocal` operate on position order (`getColumnCards`).
- Scenario: sort by due date and drag card 3 above card 1. dnd-kit hands over ids by visual position, but indices come from position order, so the persisted order differs from what you dragged.
- Fix: disable dragging within a column while sorted, or drag by id.

**29. Uploaded composer files persist as board context even for a one-off ask.** severity low — CONFIRMED (design gap)
- Where: `useComposerFiles.js:29`. `uploadContextFile(file, {boardId})` writes a `context_files` row and a storage object immediately. `remove(key)` only drops the chip.
- Scenario: attach a file to a one-off question, then remove the chip. The file is still in the board's context list, visible to every board member.
- Fix: delete the row on remove, or upload on send.

**30. Minor.** severity low — CONFIRMED
- `Column.jsx:211` `onClick={handleCreateCard}` passes the click event as the `template` argument (`template ? … : …`). It works only because the event has no `title`/`labels` fields.
- `workspacesStore.deleteWorkspace` removes the workspace from the store but leaves its boards in `boardStore`. If the FK doesn't cascade or null them, they become invisible in the sidebar (personal list requires `!workspace_id`) while still in the store.
- `ColumnTabs` (mobile) in `BoardView.jsx:326-330` counts archived-filtered cards for every board, harmless.
