# Design audit: settings, projects, workspace, search, auth/onboarding/plan pages

Read-only audit, branch `development`. Method: DESIGN.md (checklist, Tokens, §4/§5/§6) + design-review SKILL (grep + judgment). Every entry was checked in the code. Note: `src/components/ActionCard.jsx` does not exist (nothing to audit). Chat UI findings are marked low.

---

**1. Hover-only controls have no touch path (the only coarse-pointer rule in index.css is the phone `.touch-row`/`.touch-search`; nothing reveals these).** VISIBLE (touch only) — severity high
- Where:
  - `src/components/projects/ProjectCard.jsx:72` `className={\`${ROW_ICON_BTN} ${menuOpen ? '' : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100'}\`}` — the only way to Archive/Delete/Pin a project from the list.
  - `src/components/settings/SessionsList.jsx:133` `'opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100'` — the only way to revoke a session.
  - `src/components/projects/contextStyles.js:18` `FILE_REMOVE_REVEAL = 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100'` — file remove in `ContextRows.jsx:149` and `CreateProjectModal.jsx:193`.
  - `src/pages/ChatListPage.jsx:96` (chat, low) delete X, same pattern.
- Rule: SKILL part 3 "every hover-revealed action reachable by touch"; §5 ROW_ICON_BTN "hover-revealed ones keep opacity-0 group-hover:opacity-100 plus focus-visible".
- Fix: add one shared reveal class (e.g. `HOVER_REVEAL = 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100'`) in `buttonStyles.js`, and use it in the four places (ProjectCard, SessionsList, FILE_REMOVE_REVEAL, ChatListPage).

**2. ProjectsPage has no loading or load-error state, so it flashes "No projects yet" while loading and after a failed load.** VISIBLE — severity high
- Where: `src/pages/ProjectsPage.jsx:187` `{empty ? ( needle ? … : (<EmptyState klay="folder" … title="No projects yet" …` — `loaded` / `loadError` from `useProjectsStore` are never read (ProjectsPage.jsx:38-49). The sibling `ProjectPage.jsx:114` does `if (!loaded) return <ProjectPageSkeleton />` and `:115` handles `loadError`.
- Rule: SKILL part 3 States: loading (`Skeleton`), empty, error (§6); sibling match with ProjectPage.
- Fix: read `loaded`/`loadError`; while `!loaded` render a `Skeleton` tile grid (two `rounded-2xl` tiles like `ProjectPageSkeleton`); when `loadError && empty` render `InlineNotice variant="error"` with a Retry (`hydrate()`); show the "No projects yet" `EmptyState` only when `loaded && !loadError`.

**3. Onboarding form-level errors are shown in the wrong feedback tier (banner `InlineNotice` for field validation).** VISIBLE — severity medium
- Where:
  - `OnboardingPage.jsx:131-133` `setError('Enter your email to continue')`, `'Password must be at least 6 characters'`, `'Passwords do not match'`, rendered at `:497` `<InlineNotice variant=…>{error}</InlineNotice>`.
  - `:110` `setTermsError('Please accept the terms to continue')`, rendered at `:397` as `InlineNotice` above the card; `Checkbox` has an `error` prop (red box edge) that isn't used.
  - `:219`/`:700` `setNameError('Please enter a name')` as `InlineNotice` (the button is already `disabled` when empty, so this is unreachable).
- Rule: §6 Field tier "`FieldError` + `Input error`… one input's validation"; Persistent tier is for failures that stay. Sibling `UpdatePasswordPage.jsx:37-44` does exactly this correctly (`passwordError` / `confirmError` under the field).
- Fix: keep `InlineNotice` only for API failures (`signUp` rejection, `confirm_email`). Put the three details-step messages under their own `Input` with `error` + `FieldError`; terms → `<Checkbox error={!!error} …>` + `<FieldError>`; name → `FieldError` under the field. Also replace the hard-coded 6 (`:132`, placeholder "At least 6 characters" at ~`:520`) with `PASSWORD_MIN_LENGTH` / `PASSWORD_TOO_SHORT_MESSAGE` from `utils/validation.js` (UpdatePasswordPage already does).

**4. Confirm-password field is "invalid" with no red field.** VISIBLE — severity low
- Where: `OnboardingPage.jsx:535` `aria-invalid={confirmPassword.length > 0 && confirmPassword !== password}` — `error` prop not passed, so no red border or shake, only the `FieldError` line below.
- Rule: §5 Field: "every ui control takes `error` as a look + `aria-invalid`"; §6 Field tier.
- Fix: pass `error={mismatch}` (with `aria-invalid` derived by Input).

**5. Hand-rolled `<label>` (no `htmlFor`) instead of `Field`, on every auth form.** INVISIBLE (a11y/behavior) — severity medium
- Where: `ForgotPasswordPage.jsx:82`, `UpdatePasswordPage.jsx:72,87`, `OnboardingPage.jsx:502,515,528` `<label className="text-caption font-medium text-[var(--text-secondary)] mb-1 block">Email</label>`; `UpgradeProPage.jsx:108` uses htmlFor correctly but still hand-rolled; `WorkspaceCreateModal.jsx:103,124,142` and `DeleteAccountModal.jsx:77` likewise (the "Color" label at `:142` is a `<label>` with no control).
- Rule: Building checklist 1 + Reference "Field: label, help, error". `Field` wires `aria-describedby`/`aria-invalid` and `htmlFor`.
- Fix: wrap each control in `<Field label=… htmlFor=…>` (as `CreateProjectModal.jsx:131` does). Clicking the label then focuses the input; screen readers announce it. (Keep 13px w500 label size from Field; pixels change slightly from 12px/14px hand labels, so VISIBLE by a hair — show the owner once.)

**6. Role picker in onboarding is a hand-rolled dropdown trigger where `Select` exists.** VISIBLE — severity medium
- Where: `OnboardingPage.jsx:~621-640` raw `<button data-testid="role-selector-dropdown" … className="h-10 w-full … border … rounded-lg … text-reading …">` + `<CaretDown size={16} …>` inside a `Menu` with `Menu.Item selected` rows.
- Rule: SKILL part 2 "`CaretDown` in a Button → dropdown trigger is `FilterPill`"; Reference: "a choice → `Select`". `Select` = filled Input trigger + Menu + select-only combobox keyboard.
- Fix: replace with `<Select value={role} onValueChange={onPick} options={ROLES.map(r=>({value:r.id,label:r.label}))} placeholder="Select your role">`. Keep `data-testid` on it (tests). If the 40px bordered look is deliberate for this pre-app page, record it in DESIGN.md (OWNER-CALL).

**7. The "Pro monthly/yearly" tiles are hand-rolled radio cards, with a hand-rolled radio circle and a hand-rolled badge.** VISIBLE — severity medium
- Where: `UpgradeProPage.jsx:209-246` `<button aria-pressed …>` with `'w-[18px] h-[18px] rounded-full border-[1.5px]'` radio, `outline-offset-4` focus, and `:238` `<span className="px-1.5 py-0.5 font-mono text-caption rounded-md bg-[var(--label-blue-bg)] text-[var(--text-accent)]">`. `PlanCard.jsx:82` and `SessionsList.jsx:96` repeat the hand-rolled badge/chip.
- Rule: Reference: `Badge` (accent tone is exactly `--label-blue-bg`/`--text-accent`, 18px pill, sans 11px w500 — §5 Badge forbids the mono face here: "sentence case in the body face"); a pick-one-of-few is `SegmentedControl`/radiogroup, not `aria-pressed` buttons (no arrow-key nav, no group label).
- Fix: use `<Badge tone="accent">Save 17%</Badge>` (and in `PlanCard.jsx:82` for the picker accent). Wrap the two tiles in `role="radiogroup"` with `role="radio" aria-checked` + roving arrow keys; drop the custom 18px/1.5px circle for a standard one or record it in DESIGN.md. Raw `w-[18px]`/`border-[1.5px]` are also off the token scales.

**8. UpgradePro's info/payment boxes are hand-rolled copies of `InlineNotice`.** VISIBLE — severity low
- Where: `UpgradeProPage.jsx:117` `<div className="flex items-start gap-3 p-4 bg-[var(--surface-raised)] rounded-xl border border-[var(--border-default)]">` (CreditCard + "Early access…") and `:163` (Info + renewal copy; also has `leading-relaxed` beside text role).
- Rule: §6 Persistent tier: `InlineNotice` (no fill, 1px border, 12px radius, 16px icon).
- Fix: `<InlineNotice variant="info" icon={<CreditCard/>}>…</InlineNotice>` for both. Also `font-[550] leading-[inherit]` headings at `:107,:116` → use `SettingsSection`-style heading or add a Tokens row (see #12).

**9. Selected/current states use three different "selected" fills.** VISIBLE — severity medium (partly OWNER-CALL)
- Where:
  - Settings nav active: `SettingsModal.jsx:139` `'bg-[var(--surface-hover)] text-[var(--text-primary)]'` (legacy opaque hover; mauve-cream is the selected token).
  - Search selected row: `SearchDialog.jsx:252` `bg-[var(--color-mauve-wash)]` while its scope tabs `:181` use `mauve-cream`; §1 says mauve-wash is only for "current value inside a dense grid (icon picker)".
  - Search row hover `hover:bg-[var(--surface-raised)]` (`:253`) and tab hover `:182` — ghost hover is `--fill-ghost-hover` (Tokens hover rule: transparent rests hover to ghost fill).
- Rule: Tokens → Colour: "Selected is never a hover colour… mauve-cream = selected/current"; `ListRow` `selected` = mauve-cream.
- Fix: nav active → `bg-[var(--color-mauve-cream)]` (what `SIDEBAR_ROW_ACTIVE` already is); search selected row → mauve-cream; hover → `--fill-ghost-hover`. Because DESIGN.md §4 describes these two surfaces as measured from claude.ai, show before/after (owner call if the claude.ai measurement is intentional).

**10. Search dialog list is not keyboard-accessible to assistive tech and can't scroll the selected row into view.** INVISIBLE — severity medium
- Where: `SearchDialog.jsx:190-218` results list `max-h min(440px,50vh)` + arrow-key `selectedIdx` (`:126-131`) with no `scrollIntoView`; rows are plain `<button>`s with no `role="listbox"/"option"`/`aria-activedescendant`; scope tabs (`:171-188`) are `role="tab"` without roving tabindex or tabpanel; mouse hover doesn't update `selectedIdx`, so a hovered row and the selected row both show highlights.
- Rule: SKILL part 3 States/keyboard; §5 Menu keyboard pattern ("↑↓ move… focus").
- Fix: `listbox`/`option` roles + `aria-activedescendant` on the input; `ref.scrollIntoView({block:'nearest'})` in an effect on `selectedIdx`; `onMouseMove={() => setSelectedIdx(i)}` on rows. Use `Tabs`/segmented semantics or drop `role="tab"`.

**11. Search "no results" and the dialog's hand-rolled rows/tabs/empty state duplicate primitives.** OWNER-CALL — severity low
- Where: `SearchDialog.jsx:215` `<div className="text-center py-8 text-body text-[var(--text-muted)]">No results found</div>`; `ResultRow` (`:245`) 36px hand-rolled row vs `ListRow` 32px; scope tabs vs `Tabs`/`SegmentedControl`; `:164` raw `<input>` (bare field).
- Rule: Reference table: `ListRow`, `Tabs`, `EmptyState`.
- Fix: DESIGN.md §4 records the 36px rows and mauve scope pills as claude.ai-measured, so this is an owner call: either add "search row" and "scope pill" entries to Reference → Components, or fold into `ListRow`/`Tabs` variants. Do not change pixels without owner pick.

**12. Three different section-heading styles for the same job across pages.** OWNER-CALL — severity medium
- Where: Projects family `SectionTitle.jsx:9` `text-body font-[520]` (14px); Settings/Workspace `SettingsSection.jsx:8` `text-prose leading-5 font-semibold` (15px/600 — comment in the file says "w550"); Workspace invitations `WorkspacePage.jsx:39` and UpgradePro `:107,:116` `text-prose leading-[inherit] font-[550]` (a `leading-*` override beside a role class, the `leading-override` guard's category); Dashboard `DashboardPage.jsx:154` `text-body font-[450] text-muted`; Billing plan name `BillingSection.jsx:59` repeats the settings heading by hand.
- Rule: Tokens → Font weights (550 = "Settings-vocabulary section headings on full pages (Workspace, Upgrade)"; 520 = Projects), §10 "new heading styles need a Tokens row first".
- Fix: owner picks one rule per surface type; at minimum make `WorkspacePage.jsx:39` and UpgradePro reuse `SettingsSection as="h2"` (drops the `leading-[inherit]` hack), and make `BillingSection.jsx:59` use a shared heading class. Fix the stale comment in `SettingsSection.jsx:1` (says w550, code is 600).

**13. Header primary-action buttons differ between sibling list pages.** OWNER-CALL — severity medium
- Where: `ProjectsPage.jsx:167` `<Button size="sm" className="ml-2" onClick={openCreate}><Plus size={20} />New project</Button>` (Button primitive, press = darken); `ChatListPage.jsx:53-59` and `WorkspacePage.jsx:86-92` raw `<button className={\`${TOOLBAR_BTN} ${TOOLBAR_BTN_FILL_PRIMARY}\`}>` (`SHAPE` includes `active:scale-[0.995]`, buttonStyles.js:16 — a press-shrink Button dropped in pick 15). The Projects search icon (`ProjectsPage.jsx:156-165`, `Button icon-sm` + mauve override) is built differently from Chat's (`ChatListPage.jsx:43-52`, `TOOLBAR_ICON_BTN`). The Projects view picker (`:150`) is `TOOLBAR_BTN`+`CaretDown` — the comment says it is "FilterPill's trigger" but `FilterPill` is not used.
- Rule: SKILL part 3 sibling match; DESIGN §4 Page headers ("every header control is 28px, 8px radius… The one labelled button comes last"); Reference: dropdown trigger = `FilterPill`.
- Fix: pick one implementation for header controls (either all `Button`, or all TOOLBAR_* — then drop `active:scale` from `SHAPE`); use `FilterPill`'s trigger for the view picker (or add a `menu` mode to it); share one `HeaderSearchToggle` for Chat/Projects.

**14. Chat list search field is a hand-rolled input that differs from Projects' (Input) search.** INVISIBLE → VISIBLE (chat is parked; low) — severity low
- Where: `ChatListPage.jsx:67-76` `<input … className="w-full h-9 pl-9 … border-[0.5px] … focus:border-[var(--text-primary)] …">`, hand-placed `MagnifyingGlass` `text-[var(--text-muted)]` (a muted icon colour, forbidden §5). Also `:99` `<X className="w-3.5 h-3.5" />` (14px icon, off the 16/20 scale) and `hover:text-[var(--label-red-text)]`.
- Rule: Reference `Input leadingIcon`; §5 icon sizes/colour.
- Fix: `<Input leadingIcon={<MagnifyingGlass size={16}/>} …>` like `ProjectsPage.jsx:173`; `<X />` default size. Mark low (parked).

**15. Delete/confirm patterns for destructive actions are inconsistent across the same surfaces.** OWNER-CALL — severity medium
- Where: project delete → `ConfirmModal` (`ProjectCard.jsx:94`, `ProjectPage.jsx:297`); account delete → bespoke `DeleteAccountModal`; cancel plan → `ConfirmModal`; workspace delete/leave → inline two-step button swap `WorkspaceDangerZone.jsx:22-30` with no `ConfirmModal`; **member remove → immediate, no confirm and no undo** `WorkspaceMembers.jsx:63-72` (`onClick={() => onRemove(m.user_id)}`); invitation cancel immediate (`WorkspaceInvitations.jsx:90`). No error handling on `deleteWorkspace`/`leaveWorkspace`/`removeMember` (silent failure).
- Rule: §5/§6 feedback tiers; consistency; deleting a person's access is destructive (§1 red = destructive).
- Fix: owner pick one pattern for irreversible actions (suggest `ConfirmModal` for Delete workspace/Remove member; inline confirm is documented for Danger zone in §4 "inline confirm is Cancel + red action", so Danger zone can stay). Add `showToast.error` or an `InlineNotice` on failure, and a `Tooltip` + confirm on the Remove X.

**16. Workspace member/invitation avatars are hand-rolled instead of `Avatar`.** INVISIBLE — severity low
- Where: `WorkspaceMembers.jsx:43` `<div className={\`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${bg} ${textColor}\`}>` + `getInitials`; `WorkspaceInvitations.jsx:83` placeholder circle `h-8 w-8 … bg-[var(--surface-hover)]` (`surface-hover` is flagged legacy in Tokens).
- Rule: Reference "Person → `Avatar`".
- Fix: `<Avatar name={m.display_name} size="md" />` (extend `Avatar` with `color`/`icon` props if the profile colour/icon must show); pending invite → `Avatar` placeholder or a `ListRow` icon tile with `--surface-raised`. Also "Owner" at `WorkspaceMembers.jsx:55-57` could be `Badge neutral`.

**17. Icon-only buttons with no `Tooltip` (and some raw `button`s) where siblings have them.** INVISIBLE — severity low
- Where: `WorkspaceMembers.jsx:64-72` (Remove X), `WorkspaceInvitations.jsx:90-97` (Cancel invitation), `WorkspaceHeader.jsx:94-101` (Rename pencil), `ProjectCard.jsx:68-75` and `ProjectPage.jsx:190-197` (⋯), `SessionsList.jsx` ⋯, `CreateProjectModal.jsx:190-198` remove X (while `ContextRows.jsx:145` wraps the identical button in `Tooltip content="Remove"`, and `WorkspacePage.jsx:64` wraps Decline). Dialog closes (`SettingsModal.jsx:99`, `CreateProjectModal.jsx:124`, `WorkspaceCreateModal.jsx:87`, `ShortcutsSheet.jsx:30`, `SearchDialog.jsx:166`) also have none.
- Rule: Reference "Hint on hover → Tooltip"; sibling consistency.
- Fix: wrap with `Tooltip` (and `aria-label` stays). Not `title=` — grep found zero `title=` on DOM elements in scope, good.

**18. Swatch pickers: three hand-rolled implementations with different sizes, rings and no keyboard focus ring.** VISIBLE — severity medium
- Where: `ProfileSection.jsx:139-150` `h-6 w-6 … ring-2 ring-[var(--accent-lime-soft)] ring-offset-2` (lime = success; index.css:155 says this is the "one caller left" and to prefer mauve-cream; no `aria-pressed`/focus style; `hover:scale-110` is a transform on hover); `WorkspaceColorPicker.jsx:16` `h-6 w-6 … ring-1 ring-[var(--ink)] ring-offset-2` (has Tooltip + `aria-pressed`); `WorkspaceCreateModal.jsx:161` `w-8 h-8 … ring-2 ring-[var(--ink)]` (no Tooltip, comment "2 rows × 5 cols" but `grid-cols-7`). DESIGN §4: "colour swatches are round in both pickers" (so round is decided; size/ring is not).
- Rule: Building checklist 1; state coverage (focus-visible missing on all three).
- Fix: extract one `ColorSwatchGroup` (radiogroup, 24px, `ring-1 ring-[var(--ink)] ring-offset-2`, `focus-visible` blue ring, Tooltip) in `ui/` and use it in the three places; drop lime ring and `hover:scale-110` (§7 transform only on motion tokens).

**19. WorkspaceCreateModal captures a Description that is never saved.** VISIBLE (misleading) — severity medium
- Where: `WorkspaceCreateModal.jsx:25-28` comment "description is captured but not persisted yet", UI at `:123-138`, the value is dropped in `handleSubmit` (`createWorkspace(name.trim(), color)` at `:60`).
- Rule: no dead controls (honest UI — Billing's "nothing here fabricates records" principle, `BillingSection.jsx:13`).
- Fix: remove the Description field until the column exists, or add the column + store arg. Also the primary field should be `Input variant="large"` like `CreateProjectModal.jsx:135` / CreateBoardModal (CLAUDE.md: "large — a dialog's primary name field"), the Create button has no `loading` (`:177`), and the failure copy sits in `FieldError` under Name though it's a form-level failure (`:65`) — use `InlineNotice`.

**20. WorkspaceHeader/ProjectPage rename inputs are bespoke, with focus-timer hack and silent failure.** INVISIBLE — severity low
- Where: `WorkspaceHeader.jsx:25` `setTimeout(() => inputRef.current?.focus(), 50)`, `:78-89` raw `<input … border-b … focus:border-[var(--border-focus)]>`; `ProjectPage.jsx:221-233` the same idea with `autoFocus`; `onRename`/`onIconChange` errors dropped (`WorkspaceDetailView.jsx:83-91` ignores `error`, no toast). A third copy lives in ChatPage (referenced in the ProjectPage comment).
- Rule: Building checklist: prefer extending a pattern; §6 feedback (a failed save must tell the user).
- Fix: one `InlineTitleEdit` in `ui/` (or `Input variant="bare"`), `autoFocus` instead of timers; on failure `showToast.error("Couldn't rename")`.

**21. Project page: non-owners can't pin; "New board" tile is a hand-rolled solid tile; tile styles are split.** VISIBLE — severity low
- Where: `ProjectPage.jsx:161` `const actions = isOwner && (<Menu …>)` hides Pin for members, while `ProjectCard.jsx:51` lets any viewer pin; `:259-266` raw `<button className="min-h-25 rounded-2xl border border-[var(--color-mist)] …">` duplicating `PROJECT_TILE` classes (and `min-h-25` vs the card's `h-37.5`).
- Rule: §4 "dashed = ghost / empty slot" (an add-slot tile is that case) / reuse `PROJECT_TILE`.
- Fix: show Pin in the menu for non-owners (Rename/Archive/Delete owner-only, as in ProjectCard); build the New-board tile from `PROJECT_TILE` + a dashed ghost variant if the owner agrees (OWNER-CALL for dashed).

**22. Three unrelated "tile/card" vocabularies on list-like pages.** OWNER-CALL — severity low
- Where: Dashboard `TemplateCard` (`DashboardPage.jsx:201-212`, `rounded-xl border-default`, hover mist); Projects `PROJECT_TILE` (`rounded-2xl border-mist`, hover ink-soft); Workspace list tile (`WorkspacePage.jsx:127` `h-16 rounded-xl bg-[var(--fill-secondary)] hover:bg-[var(--fill-ghost-hover)]`). None use `Card`. The Workspace tile hovers to `--fill-ghost-hover` but its rest is an opaque fill — the Tokens hover rule says an opaque raised rest uses `--fill-secondary`→`-hover` — and its inner icon well (`:129`) is the same `--fill-secondary`, so it barely shows.
- Rule: Reference `Card`; Tokens hover rule.
- Fix: workspace tile `hover:bg-[var(--fill-secondary-hover)]`, icon well `bg-[var(--surface-raised)]` (as the invitation tile `:52` does); owner to confirm whether all three should share one tile spec.

**23. Workspace page controls use raw buttons/off-scale pieces.** INVISIBLE — severity low
- Where: `WorkspacePage.jsx:103` `style={{ maxWidth: 704 }}` (literal; use `max-w-176` or a token), `:75` `<Check size={16} />` inside `Button size="sm"` (buttons use 20px), `:124-136` workspace tile `<button>` has no focus-visible style, Accept/Decline (`:67,:74`) have no loading/error handling (double-click safe? no).
- Rule: §5 Icons "20 in buttons"; focus ring in Button section; states.
- Fix: `size={20}`; add `focus-visible` outline (`FOCUS_OUTLINE` from buttonStyles); disable + `loading` while accepting; toast on error.

**24. Dashboard template cards create a board with no loading/duplicate guard or error feedback.** INVISIBLE — severity medium
- Where: `DashboardPage.jsx:72-78` `const newBoardId = await addBoard(...); if (newBoardId) {…}` called from `TemplateCard onClick` (`:168`); nothing disables the card in flight (double click creates two boards) and a falsy id gives no message.
- Rule: SKILL States: loading, error (§6 transient tier → `showToast.error`).
- Fix: `creating` state → `disabled`/`aria-busy` on the cards; `else showToast.error("Couldn't create that board")`.

**25. Dashboard hacks around the primitives.** INVISIBLE — severity low
- Where: `DashboardPage.jsx:138` `className="!bg-[var(--surface-page)]"` on `Button variant="secondary"` (important override); `:140` `<Icon className="w-4 h-4 …">` (16px glyph in a button; §5 says 20); `:155-158` `Button variant="ghost" className="-mr-2.5"` with an inner `<span className="text-[var(--text-muted)]">` to recolour (negative margin + colour hack; DESIGN §4 line ~961 documents "A muted ghost link", so check it matches); inline `style={{ gap: '0.3em', fontFamily, fontWeight: 400 }}` at `:99` (allow-listed).
- Fix: add a `variant="outline"`-style or a documented `quiet` class instead of `!bg`; icons `size={20}`; keep the muted-ghost recipe only if §4's recipe is identical.

**26. Auth-family links use lime as link colour; links are hand-rolled with two other styles.** VISIBLE — severity medium
- Where: `ForgotPasswordPage.jsx:66,110` `text-[var(--color-lime-dark)] hover:text-[var(--color-lime-dark)]` (hover = same colour, i.e. no hover state); Onboarding `OnboardingPage.jsx:413,422,454,464,565,572,799` and `PrivacySection.jsx:28` repeat `underline underline-offset-[3px] decoration-[var(--color-sand)] hover:decoration-[var(--text-secondary)]` in secondary/primary ink.
- Rule: §1 blue = links, lime = success state ("lime never a button"); one link style.
- Fix: add a `LINK` class string (or `ui/Link`) in `buttonStyles.js`/`ui` and use it everywhere; Forgot page links → that class. `PrivacySection` uses `<a href="/privacy">` (full reload) → router `Link` in the app shell.

**27. ForgotPassword/UpdatePassword cards are hand-rolled panels with raw shadow, and duplicate "Back to sign in".** VISIBLE — severity low
- Where: `ForgotPasswordPage.jsx:57,73` and `UpdatePasswordPage.jsx:66` `bg-[var(--surface-card)] border … rounded-xl p-6 shadow-sm`; `:64-70` plus `:109-113` show the same "Back to sign in" link twice in the sent state; `w-4 h-4` icons in `size="lg"` buttons (`ForgotPasswordPage.jsx:103`, `UpdatePasswordPage.jsx:107`); no success feedback after `updatePassword` (`UpdatePasswordPage.jsx:49` navigates silently).
- Rule: Reference `Card` (`surface`, no resting shadow per §4 "no resting shadow" on 12px tiles); §6 transient tier for success.
- Fix: `<Card variant="surface" padding="lg">` (drop `shadow-sm`); hide the bottom link in the sent state; icon 20; `showToast.success('Password updated')`.

**28. Onboarding disclaimer uses three meaning colours decoratively.** OWNER-CALL — severity medium
- Where: `OnboardingPage.jsx:760,775,791` icon discs `bg-[var(--label-purple-bg)] text-[var(--label-purple-text)]`, `bg-[var(--accent-lime-wash)] …lime-text`, `bg-[var(--label-blue-bg)] text-[var(--text-accent)]`.
- Rule: §1 "hue = meaning, never swap them" (lime = success, blue = link/upsell/focus, purple = label hue); Tokens/§1 neutral surfaces.
- Fix: make all three discs `--surface-raised` with `--text-primary` icons (the `DIALOG` icon-tile pattern, `WorkspacePage.jsx:52`), or record the owner's pick in DESIGN.md. Same in `PlanCard.jsx:70-72` (lime wash badge for non-Pro).

**29. Settings: SessionsList `Current` chip, ⋯ glyph size, and table are hand-built.** INVISIBLE — severity low
- Where: `SessionsList.jsx:96` `<span className="shrink-0 rounded-md bg-[var(--color-mauve-cream)] px-1.5 py-0.5 text-caption …">Current</span>` (a chip → `Badge`; mauve-cream is allowed for "current" but there's no Badge tone — add `tone="current"`); `:136` `<DotsThreeVertical size={16} />` in `Button size="icon-sm"` (rule: 20 in buttons; sibling kebabs use `DotsThree size={20}` — ProjectCard, ProjectPage); a raw `<table>` with `text-caption font-medium` header (no hairline on header row, no empty state when `sessions.length === 0`).
- Rule: §5 icons; Reference Badge; states (empty).
- Fix: `size={20}` and the same `DotsThree` as the other kebabs; add `Badge tone="current"`; render an empty row/`SettingsRow` "No other sessions" when the list is empty.

**30. Profile "Avatar" button hand-rolled with opacity hover and no focus ring.** INVISIBLE — severity low
- Where: `ProfileSection.jsx:51-60` `<button … className="flex h-10 w-10 cursor-pointer … rounded-full transition-opacity hover:opacity-80 …">`; `:63` `className="h-5 w-5"` icon sizing; hover dims instead of the ghost fill; the swatch buttons at `:139` the same. Name and nickname fields autosave on blur with success toast "Profile updated" per field (toast for a receipt of each blur), while name errors use FieldError (good).
- Fix: use `ICON_BTN`-family or `Button variant="ghost"` with the Avatar inside; focus ring via `FOCUS_OUTLINE`.

**31. SettingsRow description is 14px muted — Billing text and DeleteAccount differ.** INVISIBLE — severity low
- Where: `DeleteAccountModal.jsx:77` hand label `text-caption`; `:68` `<strong className="block font-semibold …">` inside `InlineNotice` (hand-bolded title); `BillingSection.jsx:49` `mb-8 … gap-8` (Tokens say `--gap-*`/steps; `gap-8`/`mb-8` are flagged by the SKILL grep); `:100` button label "Cancel" in a "Cancellation" section with a "Cancel plan" confirm — ambiguous with a Cancel/dismiss button.
- Fix: `Field label`; label the button "Cancel plan"; token gaps (`gap-[var(--gap-lg)]`).

**32. Error boundaries: `InlineErrorBoundary` is a hand-rolled persistent notice.** OWNER-CALL — severity low
- Where: `InlineErrorBoundary.jsx:43-48` `<div role="alert" className="flex items-center gap-3 px-4 py-2 text-body text-[var(--text-muted)]"> … <Button variant="secondary" size="sm">Try again</Button>` — recorded as "owner's call 2026-12-09" in the file, but the persistent tier (`InlineNotice` with `action`) was defined the same day (§6).
- Rule: §6 Persistent: `InlineNotice` (error variant + Retry action).
- Fix: show `<InlineNotice variant="error" action={<Button …>Try again</Button>}>X didn't load.</InlineNotice>`; record the supersession in DESIGN.md. `ErrorBoundary.jsx:36` `font-heading text-heading font-[425]` and `mb-2/mb-6` are fine; `Back to Dashboard` uses a plain `<a>` by design.

**33. Settings nav items are hand-rolled rows with `max-sm` pill hack.** OWNER-CALL — severity low
- Where: `SettingsModal.jsx:133-145` raw `<button className="flex w-full … max-sm:h-8 max-sm:py-0 max-sm:w-auto max-sm:px-3 …">` (`h-8` is flagged by the SKILL grep; Tokens control heights are 24/28/40) and the `opacity-40` dimmed state for non-matching sections (`:141`); the phone pill row isn't a `Tabs`/`SegmentedControl`.
- Rule: Tokens control heights (`h-control` 28, no 32); Reference `Tabs`/`ListRow`.
- Fix: `max-sm:h-control`; consider `ListRow selected` for the desktop nav (it already is 32px min / mauve-cream selected) — pairs with #9.

**34. ProjectCard/ProjectBoardCard icon tile is a raw 36px box and cards have `h-37.5`.** INVISIBLE — severity low
- Where: `ProjectCard.jsx:22` `className={\`${PROJECT_TILE} h-37.5\`}` (fixed height clips on long goal/chips at large text; `line-clamp-2` helps), `:31` and `ProjectBoardCard.jsx:21` `flex w-9 h-9 … rounded-lg bg-[var(--surface-raised)]` (36px isn't a control token); `PROJECT_TILE` `p-3.5` (14px) isn't a `--pad-*` step (6/8/12/16/24).
- Rule: Tokens → Control heights and spacing ("`--pad-xs…xl`").
- Fix: `p-[var(--pad-md)]` (12) or `--pad-lg` (16) after owner pick; icon tile `size-control-lg`-compatible 40px or document 36px as the "card icon tile" step.

**35. File upload area in CreateProjectModal is a bare `<button>` with no focus ring and no error row.** INVISIBLE — severity low
- Where: `CreateProjectModal.jsx:203-215` `<button type="button" … onDrop …>` full-width drop zone (no `focus-visible` style, no `aria-describedby` to the size hint at `:216`); failed uploads after navigation are only a toast (`:106` `showToast.error('Failed to upload file')` from a fire-and-forget loop, after the modal closed); selected files list has no error/progress state. `ContextRows.jsx:58-64` ignores `fetchContextFiles` failure (`res.ok` false → silent empty list, no empty state "No files").
- Rule: SKILL States: focus, empty, error.
- Fix: `focus-visible:` ring (FOCUS_OUTLINE), `aria-describedby`, empty row text in ContextRows ("No instructions yet" / "No files") and an inline retry on fetch failure.

**36. Billing hero and copy hand-rolled; Klay used as decoration in Settings.** OWNER-CALL — severity low
- Where: `BillingSection.jsx:51-57` `PixelKlay` plan mascot in a settings pane; §8 "Klay only where the owner asked". `BillingSection.jsx:72` `variant="primary"` Upgrade, fine.
- Fix: confirm §8 allows Klay in Billing (add a line to DESIGN.md §8 if it does).

**37. ShortcutsSheet title/close hand-rolled; dialog headers differ across dialogs.** INVISIBLE — severity low
- Where: `ShortcutsSheet.jsx:29` `<h2 className="text-heading font-semibold … leading-6">` instead of `DIALOG_TITLE` (`leading-6` beside a role = `leading-override`); `WorkspaceCreateModal.jsx:84` wraps `DIALOG_TITLE` with extra `flex w-full break-words` + inner span; `CreateProjectModal.jsx:128`/`WorkspaceCreateModal.jsx:97` subtitle `mt-1 mb-3` hand-spaced; `ICON_BTN -mr-1` negative margins (SKILL grep) in four dialogs.
- Rule: Dialogs: "`DIALOG_TITLE` on every dialog title".
- Fix: `className={DIALOG_TITLE}`; add a `DIALOG_HEADER` row constant (title + close with the same offsets) so the `-mr-1` lives in one place.

**38. `SettingsModal` content pane and rows have no empty/loading semantics for search results.** INVISIBLE — severity low
- Where: `SettingsModal.jsx:121-125` no-match line is a bare `<p>` (not `EmptyState`), while non-matching sections are only dimmed (`opacity-40`, `:141`) and still shown/active — two different match feedbacks.
- Fix: dim → hide non-matching sections, or keep dim but make the nav `aria-disabled`; use the same "No results" text style as SearchDialog.

**39. Settings controls rely on native `required` validation in some forms and `noValidate` in others.** INVISIBLE — severity low
- Where: `OnboardingPage.jsx:~495` details form (no `noValidate`, inputs `required`) shows the browser's native tooltip, while `ForgotPasswordPage.jsx:73` and `WorkspaceInvitations.jsx:50` use `noValidate` + FieldError because "the browser's native tooltip" is the bad path (comments there say so). UpdatePasswordPage `:66` also lacks `noValidate`, so its `PASSWORD_TOO_SHORT_MESSAGE` path is preempted for empty fields.
- Rule: §6 Field tier — our message, not the browser's.
- Fix: add `noValidate` to the onboarding details and update-password forms and validate in the handler.

---
## Summary
1. Biggest real defects: hover-only controls with no touch path (#1), ProjectsPage missing loading/error state (#2), onboarding/auth validation in the wrong feedback tier + hand-rolled labels (#3-5), and a dead Description field in the workspace dialog (#19).
2. Primitive drift is mostly small hand-rolled copies: swatch pickers (x3), badges/chips (x4), notices (UpgradePro, InlineErrorBoundary), role dropdown, avatars, link style, rename inputs; each has an existing primitive or an obvious one to extract.
3. OWNER-CALLs to settle before fixing: section-heading style (#12), header-button vocabulary (#13), selected fills in settings nav/search (#9), destructive-confirm pattern (#15), tile spec (#22), decorative meaning colours in the disclaimer (#28); none were changed (read-only).
