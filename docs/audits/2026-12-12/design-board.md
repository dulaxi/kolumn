# Design audit: board, layout, BoardsPage (read-only, branch development)

Scope: src/components/board/** (incl. composer/), src/components/layout/**, src/pages/BoardsPage.jsx. Klay and AI files skipped. Guards were not re-run; every finding was read in code. Not re-reported: `.subtle-scrollbar` raw rgba, the hint `/week` CMD_TOKEN chip. Checked and dropped: the copper unread dot (DESIGN §2 line ~477 records it as decided).

Cross-cutting note on motion: DESIGN Tokens → Motion says every hover/colour transition uses `--dur-hover`. The guard only covers `ui/` and `buttonStyles.js`, so about 60 bare `transition-colors` / `transition-opacity` / `transition` classes in board/ and layout/ run on Tailwind's 150ms default. See #3.

---

**1. Hover-only destructive/dismiss controls have no touch path (sidebar).** VISIBLE — high
- Where: src/components/layout/SidebarBoardItem.jsx:162 `className={`${SIDEBAR_ICON_BTN} hover:!text-[var(--text-danger)] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity`}`; SidebarChecklist.jsx:37 `opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto` (dismiss X); CardChecklist.jsx:69 `opacity-0 group-hover/check:opacity-100`; BoardShareModal.jsx:282 and :328 `opacity-0 group-hover:opacity-100 focus-visible:opacity-100` (remove member, cancel invite).
- Rule: design-review skill, Judgment pass "Touch and phone: every hover-revealed action reachable by touch". DESIGN §5 icon buttons allows `opacity-0 group-hover:opacity-100` plus `focus-visible:opacity-100`, but gives no touch fallback. ComposerDock.jsx:147 shows the house fix `[@media(pointer:coarse)]:opacity-100`.
- Fix: add `[@media(pointer:coarse)]:opacity-100` (and `pointer-events-auto` on the checklist X) to each of these five. Better: one shared `HOVER_REVEAL` class string in buttonStyles.js.

**2. Hover-only label remove inside chips: unreachable by touch and keyboard.** VISIBLE — high
- Where: CardDetailPanel.jsx:395 `className="-mr-1 w-0 overflow-hidden group-hover/label:w-4 ..."` (the button is 0px wide at rest); InlineCardEditor.jsx:296 `opacity-0 group-hover/label:opacity-100 ...` with no `aria-label`, icon `<X data-icon-exempt="tick" className="w-2.5 h-2.5" />` (10px).
- Rule: skill "touch reachability"; DESIGN §5 Icons (16px minimum in-row, 28px target); a control with no accessible name.
- Fix: card detail: keep the X at `w-4` always on coarse pointers (`[@media(pointer:coarse)]:w-4`) and add `focus-visible:w-4`. Inline editor: add `aria-label={`Remove label ${d.text}`}`, `focus-visible:opacity-100` and a coarse-pointer opacity-100. Replace the 10px icon with `size={16}`.

**3. About 60 hover transitions run on Tailwind's 150ms default instead of `--dur-hover` (60ms).** INVISIBLE (timing only; 90ms faster) — medium
- Where: e.g. SidebarBottom.jsx:25 `transition-colors disabled:opacity-40`; UserMenu.jsx:87; NotificationBell.jsx:19 and :241; Sidebar.jsx:64; Column.jsx:354; BoardView.jsx:386 and :278; BoardSelector.jsx:274; LabelManagerModal.jsx:60/165/201/311/341/384; BoardActivityModal.jsx:158/189/236; IconPicker.jsx:288/308; CardVisual.jsx:197/268/352; InlineCardEditor.jsx:232/276/296/344/359; CreateBoardModal.jsx:50/145; BoardDetailsModal.jsx:93; CardDetailPanel.jsx:534; CardChecklist.jsx:37; AssigneePicker.jsx:222; CardFiles.jsx:45; ArchivedCardsPanel.jsx:44; WorkspaceSidebar.jsx:146; FreePlanPill.jsx:30; BoardsPage.jsx:157. LabelManagerModal.jsx:60 and :165 use bare `transition` (all properties).
- Rule: DESIGN Tokens → Motion "Write them as `duration-[var(--dur-hover)] ease-hover`"; "Only transform and opacity animate (colour on hover)". `transition` (all) breaks the property rule.
- Fix: append `duration-[var(--dur-hover)] ease-hover` to each (a one-line sed). Replace bare `transition` with `transition-colors duration-[var(--dur-hover)] ease-hover`. Opacity reveals use `--dur-overlay-in` (150ms), which matches the current feel, so those stay visually the same.
- Note: the ones that must stay 150ms are `transition-opacity` reveals. Give them `duration-(--dur-overlay-in)` so they are named.

**4. Hand-rolled 28px icon buttons duplicate ICON_BTN, with no shared focus ring.** INVISIBLE — medium
- Where: SidebarBottom.jsx:25 and NotificationBell.jsx:241 (`size-7 rounded-lg text-[var(--text-primary)] hover:bg-[var(--fill-ghost-hover)] transition-colors ... inline-flex items-center justify-center`); BoardSelector.jsx:274 (filter clear X, `size-7 rounded-lg hover:bg-[var(--fill-ghost-hover)]`); LabelManagerModal.jsx:311 (colour trigger); IconPicker.jsx:254 (clear search, `size-6 rounded-md`); Column.jsx:175 (drag handle, bare button, no size).
- Rule: DESIGN §5 "ICON_BTN ... 28px, 8px radius, bare" and "never size an icon button by padding"; CLAUDE.md "reach for primitives before hand-rolling".
- Fix: SidebarBottom collapse toggle, bell trigger and filter-clear become `className={ICON_BTN}` (add `disabled:opacity-40` where needed). IconPicker clear becomes `SIDEBAR_ICON_BTN`. Column drag handle gets `ROW_ICON_BTN` plus `cursor-grab`.

**5. Notification-bell and sidebar-bottom row: three separate focus-ring recipes in the composer.** INVISIBLE — low
- Where: ComposerChips.jsx:19 and :25 `FOCUS_RING`, ComposerDock.jsx:27 `FOCUS = 'focus-visible:outline-1 focus-visible:outline-[var(--fill-accent)]'` (no halo, no `outline` base class), CommandForm.jsx:75 inline copy. buttonStyles.js:62 already has `FOCUS_OUTLINE` (not exported).
- Rule: DESIGN §4 Focus ring "1px `--fill-accent` outline at offset 0 plus `--focus-halo`"; own ring must set outline + shadow.
- Fix: export `FOCUS_OUTLINE` from buttonStyles.js and use it in all three; ComposerDock's `FOCUS` then also gains the halo (VISIBLE by a faint glow).

**6. Menu-tick colour is lime in the workspace dropdown; DESIGN says accent blue.** VISIBLE — medium
- Where: WorkspaceDropdown.jsx:195, :216, :245 `<Check className="w-4 h-4 text-[var(--color-lime-dark)] shrink-0" />`.
- Rule: DESIGN §5 `Menu.Item description` "The chosen tick is accent blue (`--fill-accent`; pick 21: lime means success, and a choice is not one)"; §1 Lime "Success and positive state".
- Fix: swap to `text-[var(--fill-accent)]`, or better rebuild the panel from `Menu` / `Menu.Item selected` (see #8).

**7. Destructive hover text uses a label token, not `--text-danger`.** VISIBLE — medium
- Where: ArchivedCardsPanel.jsx:54, BoardShareModal.jsx:282 and :328, CardChecklist.jsx:69, CardDetailPanel.jsx:395, InlineCardEditor.jsx:296, SidebarBoardItem.jsx:177 (all `hover:text-[var(--label-red-text)]`; Column.jsx:201 uses it for over-WIP). SidebarBoardItem.jsx:162 correctly uses `--text-danger`, so siblings disagree.
- Rule: DESIGN §1 Red "`--text-danger` ... Destructive intent: delete, remove, leave (... hover)"; "`--label-*` remains a label colour only".
- Fix: replace with `hover:text-[var(--text-danger)]`. Over-WIP count (Column.jsx:201) should be honey (`--text-warning`; WIP = limit/time warning) or `Badge`; flag as OWNER-CALL if red was deliberate.

**8. Workspace dropdown re-implements Popover + Menu + Select-row logic.** OWNER-CALL (primitive replacement changes keyboard behaviour and pixels) — medium
- Where: WorkspaceDropdown.jsx:97 own `document.addEventListener('mousedown', ...)`, :320 own `createPortal` + `role="dialog"` + `animate-dropdown` / `animate-dropdown-out`, :166 raw `<input>` search, rows 181-300 are hand-rolled `<button>`s with `ROW_BASE` (h-8, `hover:bg-[var(--surface-raised)]`), wrappers `style={{ width: 20, height: 20 }}` (literal inline size, lines 191/212/241/258/274/296).
- Rule: DESIGN "Building a new feature" step 1 (Floating menu = `Menu`/`Popover`); §4 menu rows 28px, ghost-hover; `aria-haspopup="listbox"` trigger with a `role="dialog"` panel has no arrow-key navigation.
- Fix: rebuild with `Popover` + `Menu.Item selected` rows and a `Menu`-style search row. Keep search; drop the manual click-outside/portal. Replace the inline `{ width: 20, height: 20 }` with `size-5`.

**9. Sidebar rows and several menus hover to `--surface-raised`, not `--fill-ghost-hover`.** OWNER-CALL — medium
- Where: buttonStyles.js:79 `SIDEBAR_ROW_REST ... hover:bg-[var(--surface-raised)] active:bg-[var(--surface-raised)]`; Sidebar.jsx:533; WorkspaceDropdown.jsx:187/208/237/261/277/300; BoardView.jsx:393 (column tabs); SidebarChecklist.jsx:67 `hover:bg-[var(--surface-raised)]/50`; BoardActivityModal.jsx:189 and :236 `hover:bg-[var(--surface-raised)]/50`.
- Rule: DESIGN Tokens → Colour "Hover rule: transparent rests hover to `--fill-ghost-hover`; ... a card or page rest hovers to `--surface-raised`". Sidebar surface is neither. A `/50` alpha on an opaque token breaks "opaque surfaces, translucent fills" (§1).
- Fix: if the sidebar look is deliberate, record it in DESIGN (a "sidebar row hover" row). Otherwise swap all to `--fill-ghost-hover`. At minimum remove the `/50` forms in favour of `--fill-ghost-hover`.

**10. Column tabs (phone) hand-roll the Tabs/pill pattern at 32px.** VISIBLE — medium
- Where: BoardView.jsx:386 `h-8 px-3 shrink-0 rounded-lg text-body font-[450] transition-colors ...`, selected `bg-[var(--color-mauve-cream)]`, rest hover `bg-[var(--surface-raised)]`.
- Rule: DESIGN §4 "The board on phones: column tabs ... pills" and Tokens control heights (28 / 40 only; 32 is the sidebar row). Reference table: sections of a page use `Tabs`; chips are 28px.
- Fix: `h-control` (28px) with `hover:bg-[var(--fill-ghost-hover)]`, or switch to `ListRow`-like pills of 40px for touch (`h-control-lg`) since it is touch-only. Needs an owner pick of 28 vs 40.

**11. Column header: hand-rolled input, count badge and "Show more".** VISIBLE — medium
- Where: Column.jsx:184-190 raw `<input ... px-1.5 py-0.5 rounded-md bg-[var(--surface-card)] border border-[var(--border-default)] focus:outline-none focus:border-[var(--border-focus)]>` (no halo); :199-203 over-WIP pill `px-1.5 py-px rounded-full border ... font-mono text-micro text-[var(--label-red-text)]`; :351-358 "Show N more" `py-1.5 text-caption font-medium ... rounded-lg`. SidebarBoardItem.jsx:98 repeats the raw rename input (`rounded-md`, same recipe).
- Rule: DESIGN Building #1 (`Input` / `Textarea variant="bare"`; Button `sm` ghost for text actions: "Small text actions are `Button size="sm"`", never an 11-12px text link); Radius 8px for inputs; focus = border + `--focus-halo`.
- Fix: rename inputs become `Input variant="filled"` (h-control); over-WIP count becomes `Badge` (neutral) plus `--text-warning` text; "Show more" becomes `<Button variant="ghost" size="sm" className="w-full">`.

**12. "Add section" and the section-name input are hand-rolled and use a free leading.** VISIBLE — low
- Where: BoardView.jsx:275-282 `className="flex items-center gap-2 w-full px-0.5 py-2 text-footnote leading-[inherit] text-[var(--text-muted)] ..."`; :241-250 raw `<input ... focus:outline-none focus:ring-0>`.
- Rule: Building #3 never a free `leading-[…]` (role carries its line height); #1 compose from primitives. The sibling editor (InlineCardEditor.jsx:255) is also a raw input, so they match each other but not `Input`.
- Fix: "Add section" becomes `Button variant="ghost" size="sm"` with a 16px `Plus`. Drop `leading-[inherit]`. Use `Textarea variant="bare"` / `Input` bare styling for both editors.

**13. Dialog titles are hand-rolled, with `leading-6` overriding the heading role.** VISIBLE (line height 24 vs role's 28) — medium
- Where: ArchivedCardsPanel.jsx:20, BoardActivityModal.jsx:135, BoardShareModal.jsx:177, CreateBoardModal.jsx:114 all `text-heading font-semibold ... leading-6`; LabelManagerModal.jsx:265 and BoardDetailsModal.jsx:68 `text-heading font-semibold text-[var(--text-primary)]` (identical to `DIALOG_TITLE`, but not imported). ConnectorDialog, CreateToolDialog, RenameCardDialog, ConfirmModal and Column's WIP dialog do use `DIALOG_TITLE`. These `leading-6` entries are in designSystemAllowList.js:177-180.
- Rule: Reference → Components "Dialog: `Modal` + `DIALOG_PANEL` / `DIALOG_TITLE` / `DIALOG_ACTIONS`"; Type roles "the role carries its line height".
- Fix: use `DIALOG_TITLE` everywhere (+ `truncate min-w-0` where needed), delete the four allow-list entries. Titles gain 4px line height; re-run `npm run visual`.

**14. Field labels in dialogs are raw `<label>`s, not `Field`.** VISIBLE — low
- Where: BoardShareModal.jsx:227 and :308, LabelManagerModal.jsx:282, BoardDetailsModal.jsx:83, CreateBoardModal.jsx:133 and :180 (`text-body font-medium text-[var(--text-secondary)]` 14px; the `Columns` label has no `htmlFor`; the share "Pending invitations" `<label>` labels nothing).
- Rule: DESIGN §5 `Field` "label 13px w500 primary, 6px gap ... wires aria-describedby / aria-invalid".
- Fix: wrap controls in `Field label=… htmlFor=… error=…`. Use a `<p>`/`SectionTitle`-style heading for the pending-invitations list, and `role="group"` + `aria-labelledby` for the Columns inputs.

**15. CreateBoardModal's column inputs are a second `Input` (36px, off the control scale).** VISIBLE — medium
- Where: CreateBoardModal.jsx:29-50 `<input ... className="h-9 px-3 rounded-lg border border-transparent bg-[var(--fill-field)] text-footnote ... focus:border-[var(--fill-accent)] focus:shadow-[var(--focus-halo)]` with `style={{ width: `calc(${len}ch + 1.75rem)` }}`.
- Rule: Tokens control heights 24 / 28 / 40, `Input variant="filled"` 28px; Building #3 no free heights. 36px is on no scale (CLAUDE.md also lists `Input variant="bordered"` as 36px, pre-sign-in only).
- Fix: `Input variant="filled"` (28px) with `style={{ width }}` kept (width is allowed), or `variant="large"` at 40px next to the 40px name field. Owner pick for 28 vs 40.

**16. A 32px FreePlanPill and a 36px header row.** VISIBLE — low
- Where: FreePlanPill.jsx:24 `absolute inset-x-0 top-0 h-12 ...` and :25 `h-8 ... rounded-lg bg-[var(--surface-raised)]`; :26 `w-[3px] h-[3px]` dot (allow-listed at designSystemAllowList.js:153); headerSlot.jsx:44 `h-8`; AppLayout.jsx:194 `h-9 md:h-9` (redundant); WorkspaceDropdown.jsx:164 and NotificationBell.jsx:112 `h-9` header rows.
- Rule: Tokens control heights (24 / 28 / 40 + `h-bar` 45); pills are `rounded-full` (Radius table); `Badge` is the 18px pill.
- Fix: FreePlanPill height `h-control`; centre its parent in `h-bar` (not `h-12`); use `Badge`/dot token for the separator. Header rows `h-control-lg` or `h-bar`; delete the duplicated `md:h-9`.

**17. Filter "clear" icon uses copper (failure colour) as a "live" tint.** VISIBLE — medium
- Where: BoardSelector.jsx:275-278 `activeFilterCount > 0 ? 'text-[var(--color-copper)] hover:text-[var(--color-copper)]'`; also :231 the active-filter dot `bg-[var(--btn-primary-bg)] shadow-[0_0_0_2px_var(--surface-page)]`.
- Rule: DESIGN §1 Copper "Failure: something went wrong"; Ink "affirmative primary buttons ... only"; Red is destructive intent. Clearing filters is neither a failure nor destructive.
- Fix: clear X always `text-[var(--text-secondary)] hover:text-[var(--text-primary)]` (`ICON_BTN`), no copper. Active dot: use `--ink` (opaque shape token, §Colour) and drop the literal `0_0_0_2px` shadow in favour of a `ring-2 ring-[var(--surface-page)]`, which is already used by avatars.

**18. Selected state of the labels colour grid is a 2px ink ring with ring-offset.** OWNER-CALL — low
- Where: LabelManagerModal.jsx:62 `ring-2 ring-[var(--ink)] ring-offset-2 ring-offset-[var(--surface-page)]`; LabelAutocomplete.jsx:243 `ring-1 ring-offset-1 ring-offset-[var(--surface-popover)] ring-[var(--ink)]` — two different "selected swatch" rings, and ring offset colours differ from the dialog surface (`--surface-card`), so a ring gap shows in the wrong colour.
- Rule: DESIGN has no swatch-selection row; §4 focus ring is blue and 1px; selected = mauve-cream.
- Fix: pick one (suggest 2px ring, offset coloured `--surface-popover` to match the Menu panel in both) and add a line to DESIGN §5 form controls.

**19. Archive, Activity and Share lists use hover-only row actions and a raw "Unused"/timestamp in faint text.** VISIBLE — medium
- Where: ArchivedCardsPanel.jsx:44 `opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 max-sm:opacity-100` (touch tablets ≥640px still hidden); LabelManagerModal.jsx:206 and :324/:374, BoardActivityModal.jsx:179 and :223, CardChecklist.jsx:99 (count), CardDetailPanel.jsx:241 all `text-[var(--text-faint)]` for real content.
- Rule: DESIGN Colour "`--text-faint` ... Placeholders and hints only (held to 3:1)". Touch: skill rule.
- Fix: use `--text-secondary` for the "Unused" word, timestamps, counts and breadcrumb slash. Replace `max-sm:opacity-100` with `[@media(pointer:coarse)]:opacity-100`.

**20. ArchivedCardsPanel: permanent delete has no confirmation, and its trash is 16px in a 28px button.** VISIBLE — medium
- Where: ArchivedCardsPanel.jsx:50-57 `onClick={() => onDelete(card.id)}` on `<Trash className="size-4" />` inside `ROW_ICON_BTN`; :31 empty state is a bare `<p ... text-center>No archived tasks.</p>`.
- Rule: DESIGN §5 Icons "20 in buttons" (rows 16); the repo's own delete flows (Column, Sidebar) use `ConfirmModal`; DESIGN §6 / reference Components "Nothing here → `EmptyState`"; `showToast.undoable` is the sanctioned receipt.
- Fix: icon `<Trash />` (20px default); wrap in `ConfirmModal` or switch to `showToast.undoable`; empty state via `EmptyState` (compact) or at least `text-secondary`.

**21. NotificationBell rows are hand-rolled instead of `ListRow` / `Menu.Item`.** OWNER-CALL — low
- Where: NotificationBell.jsx:19-21 `ROW_BASE = 'flex items-start gap-3 w-full px-2.5 py-2 rounded-lg ...'`, rows at :140-190; the header at :112 `h-9 pl-2.5`.
- Rule: Reference → Components "List row → `ListRow`"; multi-line rows are not covered by `ListRow` (32px single line).
- Fix: either extend `ListRow` with a multi-line variant or record this row as the approved exception in DESIGN §5; use `Menu.Label` for the "Invitations" / "Activity" section labels (:30-36).

**22. Card complete circle encodes priority in copper / honey / lime, with a hover that flips hue.** OWNER-CALL — medium
- Where: CardVisual.jsx:197 `completed ? 'text-[var(--color-lime-dark)]' : priority === 'high' ? 'text-[var(--color-copper)] hover:text-[var(--color-lime-dark)]' : priority === 'low' ? '... lime-dark hover:text-[var(--color-logo)]' : '... honey ...'`; same in CardDetailPanel.jsx:215, InlineCardEditor.jsx:135, PriorityMenu.jsx:8-10.
- Rule: DESIGN §1 hue = meaning: Copper = failure, Honey = warning, Lime = success. `PRIORITY_DOT` in `formatting.js` is the named source. Also `w-[18px] h-[18px]` is a free size.
- Fix: use `PRIORITY_DOT` classes or document the priority mapping in §1; use `size-4`/`size-5` for the circle. Decision needed on whether priority may borrow status hues.

**23. Card face: click-only `div`/`span` controls with no keyboard or role.** INVISIBLE (a11y) — medium
- Where: CardVisual.jsx:168-175 and :186 icon tile `onClick={(e) => { e.stopPropagation(); toggleIconStyle() }}` on a `<div>`; label spans :209-229 `onClick={onLabelClick}`; CardDetailPanel.jsx:534 empty description is a `div onClick`; CardChecklist.jsx:56 item text `span onClick={() => setEditing(true)}`; CardDetailPanel.jsx:300 title is a bare `contentEditable` span (no `role="textbox"` / `aria-label`).
- Rule: skill "States: keyboard focus"; DESIGN §4 global focus fallback only covers focusable elements.
- Fix: make each a `<button type="button">` (card face keeps `ABOVE`), give editable spans `role="textbox" aria-label="…" tabIndex={0}`.

**24. Attach-files control is unreachable by keyboard.** INVISIBLE (a11y) — low
- Where: CardDetailPanel.jsx:245-249 `<label className={ICON_BTN} aria-label="Attach files"> ... <input type="file" multiple className="hidden" ...>` (display:none input cannot take focus).
- Rule: skill "keyboard focus".
- Fix: `sr-only` input (not `hidden`) with `focus-within` ring on the label, or a `Button` that calls `inputRef.current.click()` (PlusMenu.jsx:72 already does this correctly).

**25. Section heading rows are `role="button"` divs that contain real buttons.** INVISIBLE (a11y) — low
- Where: Sidebar.jsx:46-60 `<div role="button" tabIndex={0} aria-expanded ...>` wrapping `SECTION_ICON_BTN` buttons (nested interactives) plus a `Hide`/`Show` hint `text-[var(--text-faint)] ... opacity-75` (:64).
- Rule: skill states; hint text `--text-faint` rule (#19).
- Fix: put the toggle on an inner full-width `<button>` and keep the +/menu buttons as siblings; use `--text-secondary` for the Show/Hide hint.

**26. `SignOut` icon used as a button on the shared-board row.** INVISIBLE (a11y) + VISIBLE (touch) — medium
- Where: SidebarBoardItem.jsx:174-180 `<SignOut role="button" aria-label=... className="w-4 h-4 ... opacity-0 group-hover:opacity-100 shrink-0" onClick=...>` — an svg, not focusable, no `focus-visible`, hidden at rest, 16px hit area.
- Rule: DESIGN §5 `SIDEBAR_ICON_BTN` is the row-button box; sibling trash (:159-168) does it properly.
- Fix: `<button type="button" className={`${SIDEBAR_ICON_BTN} hover:!text-[var(--text-danger)] ...reveal (#1)`}><SignOut size={16} /></button>`.

**27. Merge-label dialog has no title element, no close, and a hand-rolled list.** VISIBLE — low
- Where: LabelManagerModal.jsx:352-390 `<div className={`${DIALOG_PANEL} w-full max-w-xs mx-4 p-5`}><p className="text-body ...">Merge … into…</p>` (p-5, no DIALOG_TITLE, no Cancel); rows are raw `<button class="w-full ... px-2 py-2 ... hover:bg-[var(--fill-ghost-hover)]">`.
- Rule: `Modal` + `DIALOG_TITLE` + `DIALOG_ACTIONS` (Cancel before action); `ListRow` for rows; dialogs `p-6`.
- Fix: `<h2 className={DIALOG_TITLE}>`, `ListRow` rows, a Cancel `Button variant="secondary" size="sm"` in `DIALOG_ACTIONS`, `p-6`.

**28. Activity filter chips and Archived toggle are hand-rolled buttons.** VISIBLE — low
- Where: BoardActivityModal.jsx:153-163 `h-7 px-2.5 rounded-lg text-body font-[450] ... active ? mauve-cream : fill-secondary` (`aria-pressed`); LabelManagerModal.jsx:337-345 disclosure button.
- Rule: Reference → Components: pick-one → `SegmentedControl`, filters multi-select → `Badge`/`FilterPill`; disclosure → ghost `Button size="sm"`.
- Fix: replace with `Button variant="secondary" size="sm" aria-pressed` plus a `selected` class pair, or `FilterPill` multi; disclosure → `Button variant="ghost" size="sm"`.

**29. Sidebar "Get started" card takes the dialog shadow and mixed radii.** VISIBLE — low
- Where: SidebarChecklist.jsx:32 `rounded-xl border border-[var(--color-sand)] bg-[var(--surface-card)] shadow-[var(--shadow-raised)] p-3`; row buttons :66 `rounded-md px-1.5 py-1.5`; :44 text `text-[var(--text-muted)]` mono counter.
- Rule: Shadows table: `--shadow-raised` is "raised surfaces (the inline card editor)"; Radius 8px (`rounded-lg`) for rows/buttons, 12 for panels (ok). `--border-default` is the border token; `--color-sand` is its alias.
- Fix: rows `rounded-lg`, `hover:bg-[var(--fill-ghost-hover)]` (no `/50`), card `Card variant="surface"` (no shadow) or keep the shadow if the owner wants lift (OWNER-CALL).

**30. Board toolbar: Share is a hand-rolled button; Filter toggle differs from Board-details toggle.** VISIBLE — low
- Where: BoardSelector.jsx:392-398 `className={`${TOOLBAR_BTN} ${TOOLBAR_BTN_FILL} ml-2 max-sm:ml-1 ...`}`; Filter toggle at :219-232 (`TOOLBAR_ICON_BTN`, mauve-cream + `weight="fill"` glyph when active) vs BoardsPage.jsx:174-182 (`Button variant="ghost" size="icon-sm"` + mauve-cream override, glyph stays regular).
- Rule: Sibling match; DESIGN §4 "toggled icon button = mauve-cream" with the same glyph treatment; Button primitive for actions.
- Fix: Share → `Button variant="secondary" size="sm"`; unify the two toggles (both `Button icon-sm` with the same fill-weight rule).

**31. Inline `style` with literal widths/opacity and a literal `maxWidth`.** INVISIBLE — low
- Where: BoardSelector.jsx:254 `maxWidth: showFilters ? '800px' : 0` and `opacity: showFilters ? 1 : 0`; CardVisual.jsx:166 `style={ghost ? { opacity: 0.5 } : undefined}`; WorkspaceSidebar.jsx:132 `style={{ width: 16, height: 16 }}`.
- Rule: Building #3 (literal values in `style={{…}}`; "hold the line by hand" for non-guarded patterns); §7 Reveal uses `max-width` as the one allowed non-transform animation (owner pick).
- Fix: `size-4` for the glyph box; ghost opacity via `opacity-50` class; keep the `max-width` reveal but move `800px` to a class (`max-w-[800px]` or `max-w-0`).

**32. Workspace sidebar section heading and empty copy differ from the main sidebar's.** VISIBLE — low
- Where: WorkspaceSidebar.jsx:120-122 `text-caption text-[var(--text-faint)]` ("No workspaces yet."), :140-143 `text-caption text-[var(--text-muted)]` heading ("Shared with me", `px-4`, no 28px row, no w520); header :78 `text-reading font-semibold` ("Workspaces") with `py-3 px-4` (not `h-bar`); rows `px-4 py-1.5 gap-3` vs Sidebar's `pl-2 pr-1 gap-2 h-8`.
- Rule: DESIGN §4 App chrome: section headings 12px w520, 28px tall, 10px indent, `--text-section-label`; Sidebar logo/header rows are 45px (`h-bar`); sidebar rows 32px, 8 / 4 padding.
- Fix: reuse `SectionHeader` (export it), `h-bar` header, `SIDEBAR_ROW` for the workspace rows, `--text-secondary` for empty copy. Also the `border-r border-0.5` at :72 is an invalid class: use `border-r`.

**33. `title=`-free but hand-rolled tooltip in IconPicker.** INVISIBLE — low
- Where: IconPicker.jsx:318-326 `<span role="tooltip" className="fixed z-[70] pointer-events-none ... px-2 py-1 text-micro font-medium ... bg-[var(--tooltip-bg)] rounded-md ...">` with a custom hover state.
- Rule: DESIGN §5 Tooltips: `Tooltip` (13px / 400, `px-2 py-[3px]`, 6px, no arrow). This one is 11px / 500, `py-1`.
- Fix: wrap each grid cell in `<Tooltip content={iconLabel(name)} placement="top">` and delete the `hover` state plumbing (the tab row already does this at :282).

**34. Archived "Restore" and trash rows: `h-[65vh]` fixed-height list in Activity modal.** INVISIBLE — low
- Where: BoardActivityModal.jsx:171 `h-[65vh] overflow-y-auto`: the modal is always 65vh tall even for one row (empty state centred in a tall box).
- Rule: DESIGN card-detail "The dialog hugs its content"; viewport heights are legal (guard note), but the sibling dialogs (Archived `max-h-[60vh]`) use a cap.
- Fix: `max-h-[65vh]` (cap, not fixed). Owner call if the fixed size avoids a resize while "Show more" loads.

**35. Sidebar and header inconsistencies in tooltips / pin glyph sizing.** INVISIBLE — low
- Where: SidebarBoardItem.jsx:132-148 pin `PushPin className="w-4 h-4"` in the non-clickable case wrapped in `Tooltip` around an svg (the tooltip child is an svg with no `tabIndex`, so keyboard users never get it); CardChecklist.jsx:66 `-my-1 -mr-1` negative margins on a button; BoardView.jsx and Column.jsx use `mr-2`, `-mx-2.5` scroll overhang.
- Rule: Skill mechanical table "negative margin"; Tooltip needs a focusable child.
- Fix: wrap the static pin in a `span tabIndex={0}` or drop the tooltip (the name already says "Pinned"). Replace negative-margin buttons with layout padding.

**36. Over-wide `rounded-md` row inside a 16px card.** VISIBLE — low
- Where: CardVisual.jsx:343 checklist rows `min-h-7 py-1 px-1.5 rounded-md hover:bg-[var(--fill-ghost-hover)]` (6px) inside the 16px card; CardChecklist.jsx:33 uses `rounded-lg` for the same row type; SidebarChecklist.jsx:66 `rounded-md`.
- Rule: Radius table: 6px = chips/badges; 8px = "inputs, menu items", rows.
- Fix: `rounded-lg` for row hovers.

**37. Board page empty/fallback states are bare text.** VISIBLE — low
- Where: BoardsPage.jsx:206-209 `<div className="flex items-center justify-center h-full text-[var(--text-muted)]">Select a board to get started</div>`; LabelManagerModal.jsx:324/374, BoardActivityModal.jsx:154 (`py-10 text-center`), NotificationBell.jsx:204 ("No notifications yet" `text-body ... text-center`), AssigneePicker/LabelAutocomplete empty rows.
- Rule: Reference → Components "Nothing here / not found → `EmptyState` / `NotFoundState`".
- Fix: use `EmptyState` (the first branch two lines above already does) for the page; compact variant for dialogs/menus.

**38. AICardSkeleton uses `shadow-sm` and a different card face from the card.** VISIBLE — low
- Where: AICardSkeleton.jsx:3 `rounded-2xl border p-4 text-left shadow-sm bg-[var(--surface-card)] border-[var(--color-mist)]` (p-4 vs the card's p-3.5; Tailwind `shadow-sm` is not a token); AICardSkeleton.jsx:6 `w-10 h-10` icon tile vs the card's 36px (`w-9 h-9`).
- Rule: Tokens → Shadows (tokens only; a card at rest has no shadow); sibling match with `CardVisual`.
- Fix: drop `shadow-sm`, `p-3.5`, `size-9`. (File is the AI skeleton; change is visual only; touch only if the owner approves since AI files are parked.)

**39. Composer: `CMD_TOKEN`-adjacent token geometry and FIELD leading use free values.** INVISIBLE — low
- Where: src/constants/composer.js `COMPOSER_TEXT ... leading-[21px] min-h-[1.5rem] max-h-96 pl-1.5 pt-1` and BoardComposer.jsx:50 `py-[3.5px]` (allow-listed, bitmap-checked); ComposerChips.jsx:80 `max-w-[55%] min-h-7`.
- Rule: Building #3 free `leading-[…]`; allow-list needs an owner reason (present for `py-[3.5px]`, `leading-[18px]` in InlineCardEditor.jsx:123; `leading-[21px]` has no entry shown in my read of the allow-list).
- Fix: confirm `COMPOSER_TEXT` is covered by an allow-list entry or add a `text-prose-field` step to DESIGN Tokens (15/21 is claude.ai's measured line).

**40. Page title row mismatch between pages.** OWNER-CALL — low
- Where: BoardsPage.jsx:155 `h1 ... text-page-title` inside the 45px `PageHeader` portal (`items-end`); AppLayout.jsx:194-196 other pages: `header h-9 mb-6` with the same h1 (36px row + 24px margin).
- Rule: DESIGN App chrome "desktop page header 45px `h-bar`".
- Fix: either move all page titles into the header slot, or record why non-board pages keep a separate 36px title row.

---

## Summary
- 40 findings: 14 VISIBLE, 11 INVISIBLE, 8 OWNER-CALL, 7 mixed (a11y or touch fix plus pixel change). Highest risk: hover-only controls with no touch/keyboard path (#1, #2, #19, #26), the ~60 transitions without `--dur-hover` (#3), and the workspace dropdown hand-rolling Popover/Menu with a lime tick (#6, #8).
- Pattern: most drift is "ported before the primitives existed" — raw inputs/labels/buttons (#4, #11, #12, #14, #15, #27, #28), dialog titles with `leading-6` (#13), label-token reds instead of `--text-danger` (#7), and `--text-faint` used for content (#19). A single sweep of #3, #7, #13 and #19 clears about 25 call sites with no layout risk.
- Not verified in a browser (static read only); run `npm run visual` after #13, #16 and #10.
