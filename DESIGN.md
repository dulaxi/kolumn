# Kolumn design system

**This file is the single source of truth for how Kolumn looks.** CLAUDE.md,
the skills, `.design-sync/conventions.md` and code comments point here — if
any of them disagree with this file, this file wins and the other one is the
bug. Token *values* live in `src/index.css`; this file says what they mean and
when to use them.

Last reconciled: 2026-12-10.

---

## Building a new feature

Six steps. The guards (`npm run test`) fail when one of the first five is skipped.

1. **Compose from `src/components/ui/`.** Never hand-roll a button, field,
   menu, dialog, row or tile. Find the part in **Reference → Components**.
2. **Style with tokens.** Text: a role class (`text-body`…), a weight
   from **Tokens → Font weights**. Corners: `rounded-lg`…. Heights:
   `h-control-xs` / `h-control` / `h-control-lg`. Space: `--pad-*` /
   `--gap-*`. Motion: `--dur-*` / `--ease-*`. Colour: `var(--token)`.
   Every value is in **Tokens** below.
3. **Never:** a free-form `text-[13px]`, `rounded-[10px]`, `h-[30px]`,
   `leading-[18px]`, `p-[5px]`, `p-1.25`, `font-[460]` or `duration-150`;
   inline `fontSize` / `borderRadius` / `lineHeight`; a raw colour (hex,
   `rgb()`, `bg-white`); a native `<textarea>`, `<select>` or checkbox;
   `transition-all`; text under 11px; a non-Phosphor icon; a `leading-*`
   beside a role class (the role carries its line height); a literal
   padding, margin, gap, weight or timing in a `style={{…}}` object or a
   framer-motion `transition`; a raw size, corner, spacing, time or colour
   in a `.css` rule outside the token blocks. **Not guarded, so hold the
   line by hand** (§11): a style object built by spread or a function.
   **What blocks you** below lists the rest.
4. **A value is missing?** Do not invent one. Add the step to **Tokens** and
   to `src/index.css` first, then use it. A one-off: ask the owner (§10).
5. **Check it.** Add your component to `/sandbox/system` (dev only, both
   themes). Run `npm run test`, `npm run lint`, `npm run visual`. A diff you
   meant: `npm run visual:update`, committed with the change. A diff you did
   not mean is a bug. Baselines are macOS + Chrome font rendering, not
   run in CI: a Linux or CI run can differ with no drift.
6. **Review it.** Run the `design-review` skill before the work merges into
   `development`: it checks the choices the guards can't see (a hand-rolled
   control, a missing state, a look that differs from its sibling surface).

### Reference

**Components** (`src/components/ui/`)

| Need | Use |
|---|---|
| An action | `Button` (primary / secondary / ghost / destructive); icon-only: `ICON_BTN` family in `buttonStyles.js` |
| One-line text field / many lines / a choice | `Input` / `Textarea` / `Select` (inside a `Field` for label, help, error) |
| On-off, tick | `Switch` (a setting) / `Checkbox` (a choice or an agreement) |
| Pick a colour | `ColorSwatches` |
| Pick one of few | `SegmentedControl`; sections of a page: `Tabs`; a dropdown trigger: `FilterPill` |
| Floating menu, anchored panel | `Menu` (`Item`, `Divider`, `Label`, `Sub`, `description`) on `Popover` |
| Dialog | `Modal` + `DIALOG_PANEL` / `DIALOG_TITLE` / `DIALOG_ACTIONS` (`dialogStyles.js`) |
| Hint on hover | `Tooltip` (never `title=`) |
| Panel or tile | `Card` (`surface` / `raised` / `outline`) |
| List row | `ListRow` |
| Layout spacing | `Stack` / `Row` (gaps from `--gap-*`) |
| Small label / count / key | `Badge` / `Kbd` |
| Person | `Avatar` (you, to yourself: `ProfilePicture` via `PersonAvatar`) |
| Where am I | `Breadcrumb` |
| Day picker | `Calendar` |
| Usage meter | `Progress` |
| Code | `CodeBlock` (`INLINE_CODE` for inline) |
| Loading | `Skeleton` (shapes), `Spinner` (route), `LetterWave` / `ThinkingWave` (waiting words) |
| Nothing here / not found | `EmptyState` / `NotFoundState` |
| Jump to latest | `ScrollToLatest` |
| Feedback | `showToast.*` (passing), `InlineNotice` (staying), `FieldError` (one field) — §6 |

**What blocks you** (all in `src/__tests__/`):

| Guard | Blocks |
|---|---|
| `designSystemGuards.test.js` | `transition-all`; inline font families; text under 11px; toast imports; raw colours (not `href="#abc"` anchors or `rgb(var(--x))` channels); free `leading-[…]`; `p/m/gap/space-[…]`; off-scale fractional steps (`p-1.25`, `leading-4.5`); free `h/min-h/size-[…px/rem/em]`; `font-[N]` outside the weight set; raw `duration-N` / `delay-N` / `ease-*` / `animate-[…ms…]`, timed `transition*` / `animation*` strings (`transitionDelay: '100ms'`) and easing literals on `*TimingFunction` keys; a `ui/` transition without a `--dur-*` token; inline `lineHeight` / colour keywords / literal `padding*` / `margin*` / `gap` / `rowGap` / `columnGap` / `fontWeight` / numeric `transition*` / `animation*` (`inline-style`); a named `leading-*` (`leading-6`, `leading-relaxed`) in one class list with a type role (`leading-override`); a literal `duration` / `delay` in a framer-motion `transition` (`motion-js`); in `src/**/*.css` outside `@theme`, `@font-face` and plain `:root` / `[data-theme]` token blocks, a literal `font-size` / `line-height` / radius / padding / margin / gap, a `font-weight` outside the set, a time in `transition` / `animation`, a colour keyword or raw colour, and the class guards inside `@apply` (`css`); native textarea / select / checkbox |
| *(nothing)* | a style object built by spread or a function (`style={{ ...base, fontSize }}`, `style={makeStyle()}`); a framer-motion duration that starts with an identifier (`isClick ? 0.32 : 1.05`); a conditional or named framer-motion transition (`transition={cond ? {…} : undefined}`, `transition={t}`) (§11) |
| `controlTokens.test.jsx` | `--spacing-control*` outside `@theme` or declared twice; `--pad-*` / `--gap-*` anywhere but one plain `:root` (a theme or `@media` copy fails); a `h/w/size-control-*` class with no declared step; icon buttons off `size-control*` |
| `typeRoles.test.js` | raw `text-[Npx]`, Tailwind's `text-xs…6xl`, inline `fontSize` |
| `radiusScale.test.js` | numeric `rounded-[…]`, `borderRadius: 18`, Tailwind's removed radii |
| `iconRules.test.js` | non-Phosphor icons, wrong weight or size, muted / faint icon colour |

`designSystemAllowList.js` is for **documented exceptions only**: one entry per
file + value + exact count, each with a reason that says who decided and when.
A fix is never a new entry. Entries that stop matching fail as stale. The main
group left is owner-deferred landing art (below); the rest are avatar
initials, brand marks, other apps' colours in landing demos, and data hex.

---

## Tokens

The one table per scale. Values are read from `src/index.css` (`@theme` and
the light / dark vars); a change goes in both places. The sections after this
say *why* and *where*; this one says *what*.

Tailwind drops an `@theme` var that no scanned file uses. A token only the
catalog (`/sandbox/system`) shows — `--color-walnut` today — goes in
index.css's `@theme static { … }` block, which is always emitted; never keep
one alive by naming it in a string somewhere.

### Type roles

Class carries its own line height. Faces: `--font-sans` Inter Variable,
`--font-heading` Clash Grotesk 425, `--font-logo` Clash Grotesk 300,
`--font-mono` JetBrains Mono. Rules and history: §2.

| Class | Size / leading | Use |
|---|---|---|
| `text-micro` | 11 / 16 | badges, eyebrows, counts |
| `text-caption` | 12 / 16 | mono chrome, captions, a row's second line |
| `text-footnote` | 13 / 18 | dense UI, tooltips, field errors |
| `text-body` | 14 / 20 | default UI and body text |
| `text-prose` | 15 / 22 | chat and long reading in the app |
| `text-composer` | 15 / 19 | the board composer's chips (`CMD_TOKEN`, the command form's blanks): with the chip's 2px bottom padding, 21px tall (claude.ai's composer line) and the text 1px high, optically centred (owner, option C, 2026-12-12) |
| `text-reading` | 16 / 24 | large controls, marketing small copy |
| `text-heading` | 20 / 28 | section and dialog headings, error/404 titles |
| `text-page-title` | 24 / 32 | page titles |
| `text-hero` | 32 / 40 | the home greeting, big numbers |
| `text-mk-display` | 42 → 72 / 1.08 | marketing h1: landing, index pages |
| `text-mk-title` | 38 → 64 / 1.1 | marketing h1: inner pages |
| `text-mk-article` | 35 → 52 / 1.2 | marketing h1: posts, tutorials |
| `text-mk-section` | 34 → 52 / 1.15 | marketing h2 |
| `text-mk-lead` | 20 / 1.6 | lead under a marketing heading |
| `text-mk-copy` | 17 / 1.6 | marketing section and card copy |

Letter-spacing: Tailwind's named steps (`tracking-tight` on headings, …)
plus one token, `tracking-eyebrow` (`--tracking-eyebrow`, 0.08em): the
marketing eyebrow only (owner pick 2026-12-12, marketing pass). No
arbitrary `tracking-[…]` on a new surface.

### Font weights

Tailwind's named weights stay (`font-normal` 400, `font-medium` 500,
`font-semibold` 600 — dialog and settings titles, `font-light` 300,
`font-bold` 700). Arbitrary weights are this set and no other; a new
`font-[N]` fails `designSystemGuards.test.js` (rule `weight`, list in
`designSystemScan.js` `FONT_WEIGHTS`).

| Class | Use |
|---|---|
| `font-[425]` | The heading face's weight: `font-heading` / `font-logo` titles, the hero and page-title roles, empty-state and marketing headings. Every marketing h1 (owner pick 2026-12-12, marketing pass: one h1 weight; FeaturePage's `font-[300]` and the `font-normal` h1s went) |
| `font-[450]` | Inter's UI weight: `Button` sm / md, header controls, menu items, sidebar page rows (the lists under section headings are `font-normal`, 2026-12-14), chips; the Threads page's day headings (claude.ai's 435, 2026-12-13) |
| `font-[520]` | Section labels: sidebar section headings, `Menu.Label`. Also Projects section headings (Projects spec 2026-12-11): `SectionTitle` (`src/components/projects/SectionTitle.jsx`, 14px primary) on the Projects list, the project page and the board panel: a 28px `h-control` row, an optional control at the right, an optional 12px secondary note under it |
| `font-semibold` | Settings-vocabulary section headings: the Settings panes, and full pages that use the vocabulary (Workspace, Upgrade) — 15px on a 20px line, one style (owner, 2026-12-13, audit DS12; the full pages were `font-[550]`) |

### Radius

| px | Class | Use |
|---|---|---|
| **6** | `rounded-md` | Chips, badges, tags, key chips, segmented-control thumb, checkboxes, the chat bubble's bottom-right tail (`rounded-br-md`), the landing transcript highlight |
| **8** | `rounded-lg` | **Every `Button` size** (icon buttons too); inputs, menu items |
| **10** | `rounded-field` | `Input variant="large"` and the dialog icon tile beside it; `Button size="lg"`; status banner |
| **12** | `rounded-xl` | Panels, tiles, nav dropdown panel, toast, inline notice, `Card`, `CodeBlock` |
| **14** | `rounded-menu` | *Kept step (owner, 2026-12-09).* Floating menus and popovers (`Popover`/`Menu`, workspace dropdown, label autocomplete) — claude.ai's menu radius. Every chat composer (`COMPOSER_SHELL` / `COMPOSER_BAR`: dashboard, chat page, board composer, the landing hero's mock) — claude.ai's composer, remeasured 2026-12-09. Mobile bottom-sheet tops (`rounded-t-menu`: `Popover` sheet, `IconPicker`). Nowhere else |
| **16** | `rounded-2xl` | **Every dialog** (`DIALOG_PANEL`) and the settings modal; kanban card surfaces; marketing small tiles; plan cards on a phone; the chat row's hover fill (`ChatRow`, claude.ai's Library, owner 2026-12-13) and the Agents page's opened session row around it (owner, 2026-12-16) |
| **18** | `rounded-bubble` | *Kept step (owner, 2026-12-09).* The chat user bubble (`USER_BUBBLE`, with a `rounded-br-md` tail) and the loading skeleton that stands in for it. Nowhere else |
| **20** | `rounded-sheet` | ⌘K search dialog; the landing hero's mock composer |
| **24** | `rounded-3xl` | Plan / upsell cards; every marketing content card |
| **32** | `rounded-panel` | *Kept step (owner, 2026-12-09).* Large marketing and auth panels: feature and closing-CTA panels (from `md`), landing hero illustration frames, the landing sign-in card, onboarding's auth card. Nowhere else |
| **9.6** | `rounded-auth` | *Kept step (owner, 2026-12-09).* The 44px fields and buttons inside the sign-in card and onboarding's terms / details cards — mirrors claude.com's own auth card (§0). Nowhere else |
| full | `rounded-full` | Pills, avatars, dots; the scrollbar thumb |

Non-numeric values stay legal: `rounded-[inherit]`, `rounded-[var(--…)]`.

### Control heights and spacing

| Token | Value | Use |
|---|---|---|
| `h-control-xs` (`--spacing-control-xs`) | 24px | sidebar-row buttons (`SIDEBAR_ICON_BTN`); `Button` xs / icon-xs, the board composer's controls row (claude.ai's composer row, 2026-12-12) |
| `h-control` (`--spacing-control`) | 28px | the default: `Button` sm / md, header controls, filled `Input`, rows |
| `h-control-lg` (`--spacing-control-lg`) | 40px | `Button` lg / xl / cta, `Input variant="large"` |
| `size-control*` | same three | square icon buttons (`ICON_BTN`, `SIDEBAR_ICON_BTN`) |
| `h-bar` (`--spacing-bar`) | 45px | the bar: sidebar logo row, desktop page header (`min-h-bar`), sidebar footer |
| `--pad-xs … xl` | 6 / 8 / 12 / 16 / 24px | padding (`Card` sm / md / lg = `--pad-md` / `-lg` / `-xl`) |
| `--gap-xs … xl` | 8 / 12 / 16 / 28 / 40px | gaps (`Stack` / `Row`) |
| `--sidebar-w` | 287px | docked sidebar, border-box, 1px edge included; never a literal 287 |
| `--mk-nav-h` | 68 / 84 (from 640) / 88px (from `nav-desktop`) | marketing nav bar; what sits flush under it uses `top-(--mk-nav-h)` |
| `--breakpoint-nav-tablet` / `-desktop` | 834 / 1104px | marketing nav breakpoints, the `nav-tablet:` / `nav-desktop:` variants (`@variant nav-desktop` in CSS). JS mirror: `src/constants/breakpoints.js`, pinned by `breakpoints.test.js`. Px, so they sort before Tailwind's rem `sm:` … `2xl:`: never mix the two on one property (§11) |
| `--page-margin` | 32 → 64px fluid | marketing side margin |
| `--section-gap` | 96 → 128px fluid | marketing section spacing |
| `--hero-top` | 120 → 156px fluid | space above an inner page's h1 |

A free-form `h-[Npx]` / `min-h-[…rem]` / `size-[…em]` fails the `height`
guard; the existing ones (primitive geometry such as `Badge`
18 and `Kbd` 22, layout floors) are counted in the allow-list with a
reason. Viewport and percentage heights (`h-[65vh]`) and `max-h-*` caps
are layout and stay legal. Spacing uses Tailwind's steps (integers and
0.5 / 1.5 / 2.5 / 3.5); any other fraction (`p-1.25`) and any fractional
`leading-*` fails the `fraction` guard.

**Full-height frames use the visible height.** The app frame, side panels and
the route loading shell are `h-dvh` / `min-h-dvh`, never `h-screen`: on
iPhone `100vh` includes the strip behind Safari's bar, so a `100vh` frame is
taller than the screen, the page scrolls and the composer's controls sit under
the bar (owner, 2026-12-13). Scrolling marketing pages keep `min-h-screen`.

**Hangs — the one use of a negative margin.** A ghost control or a list of
hover rows inside a padded panel may pull out by exactly its own inline
padding, so its text lines up with the panel's text edge and only the hover
fill reaches into the gutter: the label manager's "Archived" toggle
(`-ml-2.5`, a `Button` sm's padding) and its merge list (`-mx-2`, `ListRow`'s
padding), the activity rows, a dialog's × (`-mr-1`). Owner-approved in the
audit's Group 2 sheets (2026-12-12). A button that only needs to sit closer
to its row's edge takes less row padding instead (the checklist ×, audit
DB35).

### Colour — surfaces, text, borders, fills

Light / dark. "ink" is warm ink `27 27 24` (light) / `240 237 232` (dark).
Meanings (which hue says what): §1.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--surface-page`, `--surface-board` | `#FCFBF9` | `#1C1B19` | App background |
| `--surface-sidebar` | `#F7F5F2` | `#22211F` | Sidebar |
| `--surface-card` | `#FFFFFF` | `#22211F` | Cards, panels |
| `--surface-popover` | `#FFFFFF` | `#33322F` | Menus, popovers, floating dialogs |
| `--surface-raised` | `#F1F0EE` | `#292825` | Opaque raised tile: chips, code, bands; hover target on card / page rests |
| `--surface-hover` | `#EBEAE8` | `#2C2B28` | Legacy opaque hover (prefer the fills below) |
| `--text-primary` | ink .92 | ink .93 | Body text **and icons** |
| `--text-secondary` / `--text-muted` | ink .62 | ink .60 | One secondary grey: meta, row-trailing icons |
| `--text-section-label` | ink .60 | ink .60 | Sidebar section headings |
| `--text-faint` | ink .54 | ink .455 | Placeholders and hints only (held to 3:1). Words a reader needs — a count, a done checklist item, a breadcrumb's "/", an "Add a description…" invite, a list's empty line — are `--text-secondary` (owner, 2026-12-13, audit A14 pick C: the token stays 54%, its use narrows) |
| `--text-disabled` | ink .35 | ink .35 | Disabled only |
| `--border-subtle` | ink .08 | ink .06 | Dividers inside a surface |
| `--border-default`, `--color-sand` | ink .12 | ink .12 | Every 1px border |
| `--border-divider` | ink .10 | ink .10 | Menu separators |
| `--color-mist` | ink .20 | ink .20 | Strong border, hover border |
| `--fill-ghost-hover` | ink .05 | ink .075 | Hover on transparent rests |
| `--fill-field` | ink .05 | ink .05 | Filled input rest |
| `--fill-secondary` / `-hover` / `-active` | .06 / .085 / .12 | .12 / .18 / .24 | Secondary button rest / hover / pressed |
| `--switch-track-off` / `-hover` | ink .20 / .35 | ink .20 / .35 | `Switch` track off / off under the pointer (claude.ai measured, pick 48, 2026-12-10; dark was .24) |
| `--tooltip-bg` / `--tooltip-fg` | `#1B1B18` / `#FFF` | `#33322F` / text-primary | Tooltip |
| `--ink` / `--ink-soft` | `#1B1B18` / `#5C5C57` | `#E8E5E0` / `#B0ADA7` | **Opaque** ink for shapes (fills, dots, borders). Text tokens are text-only so translucency never stacks |
| `--text-on-fill` | `#FFF` | `#FFF` | White text on a saturated fill (destructive button, count badge, `Checkbox` tick) |
| `--fill-on-accent` | `#FFF` | `#FFF` | White shape on an accent fill (`Switch` thumb) |
| `--btn-primary-bg` / `-text` | `#1B1B18` / `#FFF` | `#EDEAE5` / `#1C1B19` | Primary button |
| `--btn-primary-hover` / `-active` | `#3D3D39` / bg + 18% black | `#D6D2CC` / bg + 18% black | Primary button hover / pressed |
| `--text-accent` | `#1757AC` | `#6AABF1` | Links and upsell text |
| `--fill-accent`, `--border-focus` | `#257DE0` | `#257DE0` | Focus, accent fills |
| `--border-mark` | `var(--border-focus)` | `var(--border-focus)` | Composer preview/working/answer rings on cards and the bar's drop outline. Focus blue — decided (owner, 2026-12-12); see §6 The board composer |
| `--label-blue-bg-active` | `--label-blue-bg` + 8% `--ink` | same | The composer's blue command chip, pressed (owner, 2026-12-12) |
| `--text-danger` | `#A42528` | `#F49090` | Destructive and invalid-field text |
| `--text-warning` | `#895902` | `#E49C06` | Warning, overdue, offline |
| `--color-mauve-cream` | `#F0E8EB` | `#2E2832` | Selected / current |

Hover rule: transparent rests hover to `--fill-ghost-hover`; an opaque raised
rest uses `--fill-secondary` / `-hover`; a card or page rest hovers to
`--surface-raised`. Selected is never a hover colour. Text tokens are never a
fill or border; use `--ink` / `--ink-soft`.

### Shadows, rings, overlays, focus

| Token | Light | Dark | Use |
|---|---|---|---|
| `--shadow-raised` | `0 4px 24px` ink .10 | `0 25px 50px -12px` black .35 + `0 2px 8px` .24 | Raised surfaces (the inline card editor) |
| `--shadow-dialog` | `0 4px 8px` + `0 12px 28px -2px`, ink .08 each | = dark `--shadow-raised` | Dialogs (`DIALOG_PANEL`) |
| `--shadow-settings` | `0 1px 3px` + `0 1px 2px -1px`, black .10 | = dark `--shadow-raised` | Settings sheet |
| `--shadow-overlay` | `0 8px 24px` ink .12 + `0 2px 6px` .08 | `0 8px 24px` black .32 + `0 2px 6px` .20 | Menus, popovers, toasts |
| `--overlay-ring` | inset 1px ink .08 | inset 1px white .05 | Edge of every floating surface (no outline) |
| `--overlay-backdrop` | black .40 | black .40 | Dim behind a modal or sheet; no blur |
| `--chat-input-shadow` | `0 4px 20px` black .035 + 1px `--border-default` | same | Every composer, never changes on hover or focus |
| `--focus-halo` | `0 0 6px 1px` blue .12 | same | Soft glow beside a focus edge |
| `--focus-halo-danger` | `0 0 6px 1px` `#A42528` .22 | `0 0 6px 1px` `#F49090` .22 | Halo on an invalid field |

Focus ring: 1px `--fill-accent` / `--border-focus` outline at offset 0 plus
`--focus-halo`; `Checkbox` / `Switch` / destructive `Button` draw it 1px out.
Full rules: §4.

### Motion

Only `transform` and `opacity` animate (colour on hover); durations and
easings from these tokens, mirrored for JS in `src/constants/motion.js`. §7.
Write them as `duration-[var(--dur-hover)] ease-hover` or
`duration-(--dur-drawer) ease-(--ease-drawer)`. A raw `duration-150`,
`delay-N`, `ease-out` / `ease-in-out` / `ease-linear`, `ease-[…]`,
`animate-[… 175ms …]` or a style string such as `transition: 'opacity
200ms'` fails the `motion` guard; every transition in `src/components/ui/`
names a `--dur-*` token (no Tailwind 150ms default).

| Token | Value | Use |
|---|---|---|
| `--dur-hover` / `--ease-hover` | 60ms / easeOutQuart | Every hover / colour transition in `ui/` and `buttonStyles.js`: `Button`, icon buttons, fields, `Checkbox`, `Select`, rows, tabs, menu items, breadcrumb, calendar days, the `Switch` track; and the sidebar, workspace-dropdown, workspace-sidebar and icon-picker rows (owner pick 5, 2026-12-10: was 75ms, standard ease). Since audit DB3 (2026-12-13) also every hand-built app hover that had Tailwind's default 150ms: the bell, account menu, card chips and ticks, label and board dialogs, Home tiles, onboarding and upgrade choices. A `transition` with no duration in app code is a miss |
| `--dur-toggle` | 150ms | A control's moving part: `Switch` and `SegmentedControl` thumbs, `FilterPill` caret |
| `--dur-overlay-in` / `-out` | 120 / 120ms | Tooltip (with `--ease-opacity` + `--ease-snap`); the `ScrollToLatest` fade; the marketing nav dropdown's exit. Menus and popovers don't animate (§7) |
| `--dur-modal-in` / `-out` | 200 / 200ms | Modal panel and backdrop (claude.ai's dialog: the same both ways) |
| `--dur-slide-in` | 200ms (`--ease-out-quart`) | A side panel slides in 24px: the workspace sidebar (claude.ai `side-panel-in`) |
| `--dur-editor-in` | 120ms (`--ease-out-quart`) | Inline card editor (claude.ai `cds-reveal-in`) |
| `--dur-fade-through-out` / `-in` | 90 / 210ms | Fade-through panels |
| `--dur-drawer` / `--dur-sheet-out` / `--ease-drawer` | 300 / 200ms / easeOutQuart | Phone drawer and bottom sheet |
| `--dur-greeting-in` | 350ms (ease-in-out) | Dashboard greeting (claude.ai `greeting-fade-in`) |
| `--dur-shake` | 400ms | Invalid field wobble (claude.ai's `shake`) |
| `--dur-skeleton-wait` / `-breathe` | 500ms / 2s | Skeleton invisible wait, then breathe |
| `--ease-enter` / `--ease-exit` | `cubic-bezier(0.16, 1, 0.3, 1)` / `(0.4, 0, 1, 1)` | Decelerate in, accelerate out: the marketing nav and the landing's fade-through (dialogs left them 2026-12-14) |
| `--ease-out-quart` / `--ease-snap` / `--ease-opacity` | `(0.165, 0.84, 0.44, 1)` / `(0.32, 0.72, 0, 1)` / `(0.1, 1.18, 0, 1)` | claude.ai's `--cds-ease-out` / `-snap` / `-fade`: dialog scale and backdrop, side panel, inline reveal / the tooltip's grow / tooltip and dialog opacity |

**Naming rule (2026-12-10).** A motion token is named for the *kind* of
motion — hover, toggle, overlay, drawer, layout, expand, reveal, crossfade,
… — never for the surface that uses it. Same kind + same value + same
easing → one shared token; add a token only when the kind, the value or the
easing differs (a second token of a kind gets a qualifier: `--dur-hover-long`,
`--dur-reveal-fade`). Some older `ui/` tokens predate the rule and still
carry a surface name (`--dur-modal-*`, `--dur-editor-in`,
`--dur-greeting-in`, `--dur-skeleton-*`); rename them when next touched.

Outside `ui/` (2026-12-10): today's values, merged by that rule. Folding any
of them into a `ui/` token changes a value, so it is an owner pick, not a
cleanup (the 75ms sidebar rows were folded into `--dur-hover` that way, pick 5).

| Token | Value | Kind · use |
|---|---|---|
| `--dur-hover-long` | 150ms (standard ease) | Hover · marketing cards (blog, customers, tutorials) |
| `--dur-expand` / `--ease-decelerate` | 300ms / `cubic-bezier(0, 0, 0.2, 1)` | Expand · a box grows to its new extent: Get-started progress fill, marketing FAQ answer; the chat page growing out of the board panel's peek (motion JS: one uniform scale, panel width / page width, from the panel's top-left, opacity 0.6 → 1; never separate scaleX/scaleY, which stretches text) and the panel settling back in from scale 1.04 on the way back (Esc, the crumb, or the browser's Back from a chat opened on the peek). JS mirror: `EXPAND_MS` / `EASE_DECELERATE` |
| `--dur-reveal` / `--ease-standard` | 320ms / `cubic-bezier(0.4, 0, 0.2, 1)` | Reveal · a hidden strip slides open: `BoardSelector`'s filter drawer (max-width); the landing demo slider's track (owner pick 2026-12-12, marketing pass; was a raw 500ms — a slide brings a hidden panel in, the same kind) |
| `--dur-reveal-fade` / `-fade-delay` / `--ease-fade` | 180ms / 80ms / `ease-out` | Reveal · …its contents fade in |
| `--dur-crossfade` | 500ms (standard ease) | Crossfade · onboarding upsell: the active feature's tag and art swap |

---

## 0. The reference: claude.ai

Kolumn follows **claude.ai's design system for structure** — radius, sizing,
spacing rhythm, component shapes, restraint — and, since 2026-12-08, for
**neutrals**: surfaces, text, borders and fills follow claude.ai's measured
`cds` colour system (opaque surfaces, translucent ink for text, borders and
hovers), built from Kolumn's warm ink so they stay a touch warm. Kolumn keeps
**its own identity** for brand: accents (lime, copper, honey, mauve),
mauve-cream as the selected state, typefaces, mascot. Translate claude.ai
into Kolumn tokens; never copy its serif or logo.

Workflow when matching a claude.ai surface:
1. Measure the real thing (computed styles in a browser, or pasted DOM/CSS).
2. Map each value onto the scales below. If it doesn't fit a scale, the
   scale needs a new step — add it here first, then use it.
3. Compare live in the app, both themes. Trust the eye over measurement math
   for sub-pixel alignment (screenshot and check the bitmap).

Measured from claude.ai (2026-12-06, its `cds` system): radius tokens
sm 8px / base 8px / lg 10px; 28–32px controls → 8px; 40px buttons and
inputs → 10px; plan cards → 24px; auth card → 32px.

Measured from claude.ai's colour system (2026-12-08): no warm cream; opaque
surfaces with translucent text, borders and hovers; one secondary grey
(its muted equals secondary) plus a 35% disabled tone; icons 20px in the
primary text colour. Decision records:
`docs/design-mockups/claude-palette-compare.html` and
`accent-alternatives.html` (the owner kept blue). Spec:
`docs/superpowers/specs/2026-12-08-claude-palette-design.md`.

Measured from claude.com, the marketing site (2026-12-07): full sheet in
[docs/design-reference/claude-com-landing.md](docs/design-reference/claude-com-landing.md).
It is a different system from the claude.ai app. Where the two disagree, a
decision below says which one Kolumn follows (buttons follow claude.com).

---

## 1. Color

**Rule: never write a hex code in a component. Always `var(--token)`.**
Every token has a light and a dark value in `src/index.css`.

### Surfaces, text, borders
Flavour: **Claude structure, Kolumn warmth.** Surfaces are **opaque**; text,
borders and hover/field fills are **translucent** warm ink (`27 27 24` light,
`240 237 232` dark). "Blend" means that alpha flattened onto the page, for
roles that must stay opaque.

Every value (light and dark) is in the **Tokens** table at the top of this
file; do not repeat them here.

**Hover rule.** See Tokens → Colour. Selected is never a hover colour; it
stays `--color-mauve-cream`.

**Accent (blue — links and focus).** `--text-accent` (`#1757AC` / `#6AABF1`)
for link and upsell text; `--fill-accent` and `--border-focus` (`#257DE0`) for
focus and accent fills; `--focus-halo` (`0 0 6px 1px` accent at 12%) the soft
glow beside a focus edge. Focus is blue everywhere; ink is affirmative on
primary buttons only. `--btn-primary-bg` / `-text`: `#1B1B18` / `#FFF` light,
`#EDEAE5` / `#1C1B19` dark.

Guard tests: `designSystemGuards.test.js` (no `transition-all`, no font family named inline, toasts only via the helper — from the 2026-12-09 sweep), `src/__tests__/paletteTokens.test.js` (every token defined in
both themes, values per this table), `paletteUsage.test.js` (no text token
as a fill, no retired token, no hex in components), `iconRules.test.js` (§5).

### Meaning colors — hue = meaning, never swap them
| Color | Token(s) | Means | Never |
|---|---|---|---|
| **Ink** | `--btn-primary-bg` | Affirmative primary buttons: create, save, submit, retry | focus, links |
| **Blue** | `--text-accent`, `--fill-accent`, `--border-focus` | Links, upsell text, keyboard focus | selected state |
| **Red** | `--color-red`, `--text-danger` | Destructive intent: delete, remove, leave (buttons, menu items, confirms, hover). `#C83839` / `#DC3C3D` fill; text `#A42528` / `#F49090` | errors |
| **Copper** | `--color-copper`, `--notice-error-text` | Failure: something went wrong | destructive buttons |
| **Honey** | `--color-honey`, `--notice-warn-text`, `--text-warning` | Warning / time: overdue, offline (text `#895902` / `#E49C06`) | — |
| **Lime** | `--accent-lime*`, `--accent-lime-text` | Success and positive state: success toasts, badges, checkmarks | **any button or link fill** |
| **Mauve-cream** | `--color-mauve-cream` | Selected / current — "you are here": active nav row, open card, filter pills, segmented thumb, the "Current" session badge. `#F0E8EB` / `#2E2832`, unchanged | focus |
| **Mauve-wash** | `--color-mauve-wash` | Current value inside a dense grid (icon picker) | — |

Focus (blue) and selected (mauve-cream) must never converge: a focused
element must not look selected.

One exception to copper = failure — decided (owner, 2026-12-16): a failed
agent card's ring is **red** (`--text-danger`), and so are the session's
"Error" and "N failed" words: on an agent card red means "stopped, look
now". Failure text there stays copper (§6 Agent sessions).

There is exactly one warning yellow (honey). There is no amber.
`--label-blue-text` remains a label colour only.

### Labels
Eight pairs: `--label-{red,orange,yellow,green,blue,purple,pink,gray}-{bg,text}`
(plus `-light` variants). Use the `LABEL_BG` / `LABEL_BG_QUIET` /
`PRIORITY_DOT` class strings in `src/utils/formatting.js` — don't hand-code.

### Avatars
**Teammates and everyone you see** are `ui/Avatar`: initials on
`--profile-1…12` with matching `-fg`, assigned by hash. **You see yourself**
as a profile picture (`ui/ProfilePicture`, 2026-12-17), wherever you appear to
yourself (user menu, assignee circles and pickers, member lists) through
`PersonAvatar`, which falls back to initials until your picture loads or if it
can't be drawn. The picture is **private**: it lives in the owner-only
`profile_pictures` table and never in `profiles`, presence or `last_move`;
teammates keep seeing your initials. The old Phosphor profile icon is gone
everywhere.

- **A picture is `{ style, seed, colour }`**, drawn live at any size
  (16–40px). 33 styles (`1d 2c 2d 3a 4a 5b 5c 5d 7b 7c 8a 9 11 12 15 16 19 20
  23 24 25 28 29 30 32 34 36 38 43 48 49 52 54`), each producing endless
  drawings from the seed. **The drawings are frozen:** editing a style's code
  redraws everyone who has it (`profilePictureFrozen.test.jsx` pins them).
- **Every picture is a circle** on its colour's wash. A style flagged `inset`
  in `styles.jsx` (23 of the 33) draws at 80% of the circle, so its marks
  never touch the edge; the rest fill it. The pebble styles (2c, 3a, 7b),
  drawn bare in the sandbox, gained the circle and the inset.
- **Two colours minimum** (circle plus one colour; ink doesn't count). Styles
  that can draw a second colour use their two-colour version; five (5b, 5c,
  24, 29, 43) draw none for some seeds, so a roll skips those pictures
  (`drawsInColour`; Sand is always accepted). **23
  Kaleidoscope and 49 Dice are exempt** (owner pick: their original
  versions). A shape "in the circle's colour" is the tone at 55% opacity
  (`toneOpacity`); on Sand it is `--color-stone` at 40%, never the circle's
  own grey.
- **Colours** are today's palette, rolled with the picture (you don't pick):

  | Colour | Circle | Colour on it |
  |---|---|---|
  | Lime | `--color-lime-wash` | `--color-lime` |
  | Mauve | `--color-mauve-wash` | `--color-mauve` |
  | Copper | `--color-copper-wash` | `--color-copper` |
  | Honey | `--color-honey-wash` | `--color-honey` |
  | Mint | `--color-mint-wash` | `--color-olive` |
  | Blue | `--label-blue-bg` | `--label-blue-text` |
  | Sand | `--surface-hover` | `--color-stone` at 40% (never the circle's own grey) |

  Blue is the one place `--label-blue-text` is allowed outside labels
  (`paletteUsage.test.js` exempts `ui/profilePicture/colours.js`). Dark mode
  uses the same tokens, which resolve to the deep washes.
- **Ink** is the original mix: felt marker by default (`--text-primary`),
  pencil for thin lines, torn paper where a style is made of paper; "paper
  white" parts use `--surface-card`. No single-ink option.
- **Monogram (15)** draws a letter from the seed alone; a roll that lands on
  it picks a seed whose letter is your display name's first (any letter if
  empty). Renaming doesn't redraw it.
- **Settings → General → Profile** has one row, `Picture` ("Only you see
  this."): your picture at 40px and a secondary `Button` `Shuffle` (no
  success toast; a failed save shows `Couldn't save your picture`). Under it,
  right-aligned, `Earlier` and up to 8 earlier rolls at 24px, newest first,
  each a little fainter; click one to take it back. The strip lives only while
  Settings is open. First load with no row rolls and saves one, for new and
  existing users.
- **Name-only lists** (assignee filter, member avatars) match "you" by display
  name, so a teammate with exactly your name shows your picture, to you only.
- **Teammates' colour** (`profiles.color`) is set once at random from the 12
  `PROFILE_COLORS` for anyone still on the default, and is no longer editable.

---

## 2. Typography

| Token | Face | Use |
|---|---|---|
| `--font-sans` | **Inter Variable** | All body and UI text |
| `--font-heading` | **Clash Grotesk 425** | Page titles; every h1/h2 on marketing pages |
| `--font-logo` | **Clash Grotesk** (variable 200–700; each use sets its weight) | The "Kolumn" wordmark (500); pre-auth display (300 on the password pages, 425 on onboarding and the plan picker); the home greeting (400); the chat voice — `ASSISTANT_FONT` (`src/constants/chatStyles.js`) sets the whole reply body at 400, `MarkdownRenderer`'s `###` headings and bold at 500 |
| `--font-mono` | **JetBrains Mono** (400/500/600) | Small system chrome: toasts, notices, badges, counters, IDs, code, eyebrows |
| *(illustration only)* | **Sentient 300** (`src/fonts.css`, 24 KB, landing only) | The landing's draft-notes demo tile and its mirror (`LandingPage.jsx`, `MirrorNotes`): it imitates someone else's notes app, so its title is serif. Never product UI or landing chrome; no token |

- `--font-logo` and `--font-heading` are the same face; they differ only
  in weight, so the greeting and the chat voice keep `--font-logo`
  (owner pick 2, 2026-12-10: on `--font-heading` the greeting looked the
  same and chat headings read weaker). The token carries no weight — the
  old "Clash Grotesk 300" here was the password pages' weight, not the
  token's.
- Sentient is an illustration face, not a fourth product face (owner
  pick 1, 2026-12-10): in Inter or Clash the notes tile read as Kolumn UI
  and the notes → cards story blurred.
- JetBrains Mono is the **only** mono face. IBM Plex Mono was removed
  2026-12-06; SF Mono before that. Anything mono reads `var(--font-mono)` —
  never name the family inline.
- Readability beats character for body text. Personality lives in the
  headings, the mono chrome and the palette — not the body face. Test any
  typeface change at dense 13px UI first.
- **Type roles** (decided 2026-12-09, design-system foundation). Every
  text size is a named role that carries its own line height; the class
  says what the text is for. Tokens live in `src/index.css` `@theme`.

  The role table is in **Tokens → Type roles**.

  Marketing keeps its fluid sizes under an `mk-` prefix (values unchanged;
  also in Tokens, §9).
- **Tailwind's default text scale is cleared** (`--text-*: initial`):
  `text-xs`…`text-6xl` no longer exist, and a raw `text-[Npx]` or inline
  `fontSize` fails `typeRoles.test.js` unless it is in
  `src/__tests__/designSystemAllowList.js` with a reason (avatar initials,
  HeroAnimation's mock, glyph/logo sizing). An element's own `leading-*`
  class still beats the role's leading. Role leadings are stored as ratios
  (`calc(20 / 14)`) that compute to the table's px, so a child of another
  size (avatar initials) inherits a ratio exactly as under Tailwind's scale.
  Where an element used to be a raw `text-[Npx]` with no leading and sat
  under a custom or root line height (chat markdown under 1.7, settings
  headings, marketing mocks), it carries `leading-[inherit]` so its old
  line is kept; dropping that is a visible change and needs a pick. Off-scale sizes were mapped by the
  owner's picks (17→reading, 18/19/22→heading, 21→mk-lead, 26→page-title,
  28/30/36→hero, legal h1→mk-article, landing h1→mk-display, greeting→hero).
  The migration codemod is `scripts/codemods/type-roles.mjs`.
- **An element takes its role's own line height** (owner picks 35–38, 45,
  47, 2026-12-10). The free-form `leading-[1.15]` / `[1.4]` / `[21px]` /
  `[13px]` / `[17px]`, the greeting's inline `lineHeight: 1.2`, and the
  marketing `leading-[1.6]` / `[1.3]` / `[23px]` / `[26px]` / `[15px]` /
  `[17px]` / `[19px]` / `[1.1]` are gone: hero headings (onboarding, plan
  picker, upsell, greeting, support article) sit on 40px, card description
  on prose 22, file tag on micro 16, account email on footnote 18, label
  chips on caption 16, the Get-started item on footnote 18. A `leading-*`
  that repeats the role's own value is deleted, not kept "for safety";
  `InlineCardEditor`'s `leading-[18px]` stays because `Textarea` sets its
  own leading. Ratio leadings lay out in 1/64px steps (13px footnote =
  17.98px), the same as every other role use — no visible change. Where
  the hero mock's inline-sized captions need a line height they borrow a
  role's: `leading-(--text-mk-display--line-height)` / `-mk-title-`.
- Copy voice: sentence case, no exclamation marks, short declaratives.
- **Nothing under 11px** (2026-12-09 sweep, measured on claude.ai). Count
  badges are 11px w500 in an 18px pill (claude.ai's "Preview" badge); menu
  section labels are 12px w520 sentence case, not uppercase; menu shortcuts
  are 12px muted sans; a row's second line (archived card's column, file
  size) is 12px muted. **Exception:** avatar initials in 20–26px circles may
  be 9–10px, as claude.ai's 20px avatar uses 9px. Guarded by
  `designSystemGuards.test.js`.
- **Badges on an icon are dots, not counts** (owner's pick B, 2026-12-09):
  8px, the icon's meaning colour (copper for notifications, ink for active
  filters), a 2px ring in the surface colour behind it. The count lives
  where the items are listed; the button's aria-label still says it.
  Number pills (11px, 18px) are for text rows only.
- **Archived tasks is a dialog** built like Activity (owner's pick,
  2026-12-09): title, one explaining line, title + column rows, a
  secondary sm Restore button and a delete icon revealed on hover/focus,
  "No archived tasks." when empty.
- **Hidden-surface fixes** (owner's picks, 2026-12-09 hunt):
  - *Notifications list:* the unread dot is copper, the same as the
    bell's dot. Every row icon (notification or invitation) is
    text-secondary; lime and mauve are not used there. Its rows are not
    `ListRow`: they keep the full sentence (wrapping) and a mention's
    message preview — an approved exception (owner, 2026-12-13, audit DB21).
  - *Keyboard shortcuts:* sans 14px rows, one 22px `--fill-secondary`
    chip per key (12px sans, secondary), ⌘ on a Mac and Ctrl elsewhere,
    and the close X every dialog has. Keys are never mono or mauve.
  - *Menus with a search field* (labels, assignees, workspace dropdown):
    a bare search row with a hairline under it, never a filled box. Action
    rows at a menu's foot use primary text with secondary icons.
  - *Empty-looking pages list what they count:* the workspaces page lists
    each workspace as a row that opens it, instead of "You have 1
    workspace".
  - *Search with no match says so:* "No settings match “…”" replaces the
    list; results are never just faded out.
  - *New-task drafts:* however the inline editor closes (Esc, clicking
    another card, pressing + again), what was typed is kept and a draft
    left blank is dropped silently — no "Task deleted" toast, since
    nothing was lost.
  - *Inline add editors match:* "Add section" is built like the new-task
    editor: 16px card surface with no shadow, 14px input, a secondary
    sm Cancel and a primary sm Add section from `Button`. Never a
    hand-made button or a bare X.
  - *Key chips are one style everywhere:* the ⌘K footer uses the
    shortcuts sheet's filled `--fill-secondary` 6px chip, never an
    outlined 4px box.
  - *Badges are sentence case in the body face:* the plan card's
    "Recommended" is 12px medium sans, not mono capitals.
  - *Small things on the scale:* colour swatches and skeleton lines are
    6px (`rounded-md`), list-row hovers 8px. Raised surfaces use
    `--shadow-raised` (a hard-coded shadow only matched light mode).
    Every backdrop is `--overlay-backdrop` (40%, 2026-12-10): Modal, the phone Popover sheet, the icon-picker sheet and the board-loading fallback (pick 42). There is no exception: the docked board composer (2026-12-11) dims nothing, so QuickAdd's 10% `--overlay-scrim-soft` (owner pick 3) went with it.
  - *Who's on a board:* a quiet `TOOLBAR_BTN` "N here" with a 16px Users
    icon; the names are in an ordinary menu ("On this board now"), each
    with a 20px avatar in their picked colour (hash colour otherwise).
    Never an overlapping, ringed avatar stack.
  - *A part that fails keeps the page's shape* (`InlineErrorBoundary`):
    the default is the persistent tier, `InlineNotice variant="error"`,
    full width: the icon and "Header didn't load." on the left, a
    secondary sm "Try again" on the right, all vertically centred on the
    button (`items-center`; owner, 2026-12-13, audit DS32; was a muted
    text-only line). A surface
    can pass its own `fallback`: the sidebar guards the workspace
    switcher (steps aside) and the board lists ("Your boards didn't
    load." on the row-icon column, x16) separately, so Search, Threads and
    Builder keep working; the whole-sidebar fallback is an empty sidebar
    of the right width with the logo and the same message.
  - *`Button` sizes own their font weight.* `sm` is 450, the others 500;
    a weight in the base classes silently beat `sm`'s 450 by stylesheet
    order (fixed 2026-12-09, guarded by `Button.test.jsx`).
  - *New-task editor:* adding a label is a "Label" chip (`CARD_CHIP`, Tag
    icon) beside Deadline, opening the same label menu as the card
    dialog; labels already chosen show under the title as on the card
    face. Never a bare + on its own line.
  - *Sidebar board icons are ink on every row* (owner's call 2026-12-09),
    like Search/Threads. They had inherited `--text-secondary` from the
    Change-icon button and went dark only when it was hovered, so every
    board but the open one read as disabled. The open board is marked by
    its mauve fill and filled glyph. Note `DynamicIcon` reads `className`
    for size only — colour it from a wrapper.
  - *Every workspace section has the Boards section's Sort menu* in its
    reserved slot; it is one shared setting (`boardSort`), so changing it
    in any heading reorders every section. (Its "Show: Pinned only" filter
    went 2026-12-15 with pinned boards leaving their sections.)
  - *Home placement is claude.ai's, not centred* (measured 2026-12-09 at
    14 window sizes; greeting lands on Claude's pixel at all of them).
    ≥768px wide: greeting top = `max(28vh + 9px, min(192px, 100vh − 272px))
    + 12px` below the top bar (`32vh + 21px` once 850px+ tall); the
    composer follows, landing just below the middle; short windows scroll.
    640–767px: `10vh + 28px`. Under 640px: same greeting, and the composer
    docks to the bottom edge (sticky, page fill behind it) with the board
    tiles above and the quick-action pills hidden.
  - **Chats are called Threads** (owner, 2026-12-13). Every word a user
    reads says *thread*: the sidebar row and page (`/threads`, old `/chat`
    links redirect), "New thread", "Search threads", "Rename thread",
    "Delete thread?", the board panel's and project page's "Threads"
    section, `?thread=` for the panel peek. The sidebar row's icon is
    Phosphor `Scroll` (owner, 2026-12-14, picked from 16 in the real
    sidebar: a thread is a saved record you come back to, not a live
    chat). Projects keep `FolderSimple` everywhere (owner, 2026-12-14,
    after seeing ten alternatives beside Scroll). *Chat* stays a verb
    ("Chat with your boards"). Code names (`chatStore`, `ChatPage`,
    `components/chat/`) and the marketing copy's "Chat" feature name are
    unchanged.
  - *List pages follow claude.ai's Library and Projects.* **Thread lists**
    (owner, 2026-12-13, replacing the 2026-12-09 one-line rows after the
    chat-lists audit, `docs/audits/2026-12-13-chat-lists.md`): one row,
    `ChatRow` / `ChatListItem` (`components/chat/`), on the Threads page, a
    project page and the board panel alike — claude.ai's Library as
    measured 2026-12-13. 64px, two lines: the title (14px primary), then a
    detail line (13px `--text-secondary`: where the chat lives · when — "Welcome
    board · 3h ago"; leave out what the list already says). No rule between
    rows; hover `--fill-ghost-hover` on a 16px radius; rows bleed `-mx-3`.
    The title is the row's one link (its `::after` covers the row), so Tab,
    Enter and ⌘-click work. A ⋯ menu (Star, Rename, Delete — delete asks
    first) sits right after the title: on hover, focus or while open, and
    always on touch screens. Times come from `lib/chatTime.js`: "2m ago" /
    "3h ago" today, "Yesterday", then "Dec 4". The Threads page groups by
    day under 13px / 450 secondary headings (Today, Yesterday, "Friday
    Dec 11" this week, then "December 4"), rows under a past day giving
    the clock time; starred threads sit first under "Starred"; skeleton
    rows until the threads load. A project page lists its own threads and
    its boards' threads (the board named). An empty board panel says "No
    threads on this board yet." Workspaces meet Claude halfway (owner's pick "M2"): our centred
    Klay, title, line and "New workspace" lead, and below them Claude's
    Projects grid — two columns of 64px cards, `--fill-secondary`, 12px
    radius, a 32px icon well holding the coloured Cube, 14px / 450 name,
    13px board count. **One workspace is one card**, a grid column wide
    and centred under the hero; two or more fill the two columns (owner,
    2026-12-14). The card hovers one step darker
    (`--fill-secondary-hover`, the secondary-fill rule) and the well is
    `--surface-raised` (owner, 2026-12-13, audit DS22; it hovered lighter).
    "New workspace" is `Button size="sm"` with a 20px plus, built like
    Projects' "New project" (owner, 2026-12-13, audit DS13). Claude's own header-row version was built first and
    replaced the same day.
  - *404 follows claude.ai's* (measured 2026-12-09, light only): the logo
    pinned 24px from the top, no "404" eyebrow, 20/28 (`text-heading`; 22 until the type-role picks) display-font title,
    14/20 secondary body at 448px, one 40px "Back to Dashboard" button.
    Klay stays where Claude draws a compass.
  - *The error screen is the 404's family* (`ErrorBoundary`, owner's pick
    "option C", 2026-12-09): Klay's `sweep` where the copper alert circle
    was, the same 20/28 display title and 14/20 secondary body, and two
    40px buttons — Try again, and a ghost "Back to Dashboard" that is a
    plain link (a full load also clears the broken state, and it works
    outside the router). Copper stays the failure colour for toasts and
    notices; a whole broken page reads calmer with Klay.
  - *Raised things inside a scroll box need room:* the column's card list
    overhangs 10px on both sides (`-mx-2.5 px-2.5`, exactly half the 20px
    column gap, so lists never overlap) so the editor's `--shadow-raised`
    isn't sliced flat.
  - *A blank draft never outlives the page:* closing the tab or reloading
    deletes it with a `keepalive` request (`deleteCardOnUnload`).

---

## 3. Radius — the scale

Radius grows with the size of the thing (claude.ai's rule). The scale is
the whole of `--radius-*` in `src/index.css` `@theme` (decided 2026-12-09):
Tailwind's defaults are cleared, so `rounded-xs`, `rounded-sm`, bare
`rounded` and `rounded-4xl` do not exist, and a numeric arbitrary radius
(`rounded-[10px]`, inline `borderRadius: 18`) fails
`src/__tests__/radiusScale.test.js`. Use the class named in that table;
corner forms (`rounded-t-menu`, `rounded-br-md`) and variant prefixes
(`md:rounded-panel`) follow the same names. Non-numeric values stay legal:
`rounded-[inherit]`, `rounded-[var(--plan-card-radius)]`, `rounded-full`.

The scale and where each step is allowed is in **Tokens → Radius**.

Notes:
- The four kept steps (`menu`, `bubble`, `panel`, `auth`) are claude.ai /
  claude.com measurements that fall between steps; their names say where
  each is allowed. Don't reach for one outside its row.
- Skeleton blocks that stand in for a larger surface (route loading shell,
  board skeleton) set their radius with an inline `style`, not a class:
  `Skeleton`'s `block` variant already carries `rounded-md`, and classes
  are joined as plain strings, so a passed `rounded-2xl` could lose to it.
  The style names a token var (`borderRadius: 'var(--radius-bubble)'`),
  never a number. `showToast`'s style object does the same.
- Anything that must stay free-form goes in
  `src/__tests__/designSystemAllowList.js` (rule `radius`) with a reason.
  There are none today.

Anything else is drift.

---

## 4. Borders, shadows, overlays

- **Borders:** always 1px, `--border-default` — translucent ink, so they sit
  correctly on any opaque surface (`--border-subtle` for inner dividers,
  `--color-mist` for strong/hover). Never an opaque grey.
- **Shadows:** minimal, and **theme-aware** — a light-tuned shadow vanishes
  on a dark page, so dark redefines each one much heavier (claude.ai does
  the same). `--shadow-raised` for dialogs/modals; `--shadow-overlay` for
  menus and popovers. Composers use the one `--chat-input-shadow` (soft
  4/20 at .035 — claude.ai's, pick 30, 2026-12-10, was .075 — + a 1px
  `--border-default` ring; placeholder `--text-faint`, 54% ink, pick 31) and never change on hover
  or focus — the caret is the cue. The same holds for bare inline
  editors (the card dialog's title, a checklist's "Add an item"): no focus
  ring, the caret shows focus (owner, 2026-12-13, audit A17 / A9). A focus state once made the chat page,
  which autofocuses, look darker than the dashboard's identical box.
- **Floating surfaces have no outline** (decided 2026-12-07): menus,
  popovers, the search dialog and the settings modal draw their edge with
  `--overlay-ring` (a 1px inset ring) plus their shadow —
  `shadow-[var(--overlay-ring),var(--shadow-overlay)]`.
- **claude.ai's light edges** (owner picks 19, 22, 25, 2026-12-10; claude.ai
  dark was not measured, so dark keeps its own heavier values):
  `--overlay-ring` is 8% ink in light (was 6%; dark stays white 5%);
  `--shadow-overlay` (menus, popovers, toasts) is 8/24 at 12% + 2/6 at 8%
  in light. Dialogs (`DIALOG_PANEL`) use `--shadow-dialog` — light 4/8 at 8%
  + 12/28 −2 at 8% — and the settings sheet `--shadow-settings` — light
  1/3 + 1/2 −1 at 10% black; both equal `--shadow-raised` in dark.
- **Modals:** 40% black backdrop, `--overlay-backdrop` (both themes; pick
  24, 2026-12-10, was 50%), **no backdrop blur**. In dark the dialog keeps
  its white 5% ring and 40% dim even though it sits close to the board's
  tone (owner, 2026-12-13, audit W4: a 12% ring + 55% dim was shown and
  declined). `Modal`, the phone
  `Popover` sheet, `IconPicker`'s sheet and BoardsPage's loading fallback
  all use it (pick 42); no `bg-black/*` backdrop remains.
- **Focus ring:** claude.ai's flush ring — a 1px `--fill-accent` outline on
  the control's edge (offset 0) plus `--focus-halo` (2026-12-09; was 2px, 4px
  off). `Input` focus is a
  1px `--fill-accent` border + halo. An invalid field keeps its red border
  while focused and takes `--focus-halo-danger` (the halo in
  `--text-danger` at 22%); a focused destructive `Button` draws a 1px
  `--text-danger` ring **1px out** (flush, it vanishes into the red fill)
  plus the danger halo (pick 13, 2026-12-10). No lime ring. Hover bumps
  the border sand → mist.
- **Global focus fallback** (pick 3, 2026-12-10): anything focusable that
  draws no ring of its own gets Kolumn's ring (1px `--border-focus` +
  `--focus-halo`) from a `:where(:focus-visible…)` rule in `@layer base`, in
  place of Chrome's two-tone default. Zero specificity under every utility,
  so a component's own ring always wins; elements with `outline-none` /
  `outline-hidden` are skipped (their focus is drawn elsewhere). The board
  card's tab stop is its open button, which is also the keyboard drag
  handle (Space lifts, arrows move, Space / Enter drops, Escape cancels;
  2026-12-12, audit A2/A3); the card draws its ring (below). Sidebar board
  rows and section headings do the same: the row draws its open button's
  1px ring + halo on its own edge (`ROW_OPEN_RING`, `data-row-open`;
  2026-12-12, audit A1/A26). **An own ring wins only for what it sets:**
  an outline-only `focus-visible:outline-…` ring still gets the fallback's
  `--focus-halo` box-shadow under it. So a ring of your own is outline +
  shadow (`focus-visible:shadow-[var(--focus-halo)]` or `shadow-none`), or
  opt out with `outline-none` and draw focus elsewhere.

- **App chrome** (decided 2026-12-07, `/sandbox/inside-match`, all B —
  claude.ai's signed-in structure, Kolumn's colours):
  - Sidebar logo row and the desktop page header are **45px** (were 64), `h-bar`.
  - Sidebar rows (`SIDEBAR_ROW_REST`), the workspace switcher's trigger and
    the activity list hover to the see-through `--fill-ghost-hover`, like
    every clear row (owner, 2026-12-13, audit DB9; was opaque
    `--surface-raised`). The workspace switcher's list is `Menu`: 28px rows,
    the chosen workspace marked by its blue tick, arrow keys (audit DB8).
  - Sidebar rows 32px, 14px **w450**, padded 0 4 0 8 (claude.ai's; pick
    29, 2026-12-10, was 6 / 8). **Hierarchy (owner, 2026-12-14, claude.ai
    measured):** the page rows (Search … Builder) keep w450 and sit **2px
    apart** (`gap-0.5`, was 1px); the list rows
    under the section headings — pinned projects and boards — are **w400**
    (`SIDEBAR_LIST_ROW`, claude.ai's lists), so pages read first; the lists
    keep 1px gaps and their icons (2026-12-09 rule). Each section starts
    **20px** below what is above it (8px padding + the heading's 12px; was
    28px). The workspace switcher stays as it is, the last row of the page
    block (owner: "never a problem"); its trigger has always drawn at w400. Section headings 12px **w520 on a 20px
    line in `--text-section-label` (60% ink)** with 12px above (pick 28,
    2026-12-10; were w550 muted on 16px), indented 10px, **28px tall** (claude.ai, measured 2026-12-08;
    no hover fill — the owner's call, unlike claude.ai); their + and sort buttons and the row trash are
    `SIDEBAR_ICON_BTN` (24px). Selected stays `--color-mauve-cream` (identity, not
    structure).
  - **An empty sidebar section says so** (owner, 2026-12-14; claude.ai's
    empty section, measured): "Nothing here yet" (`SidebarEmptyLine`) under
    the Boards or a workspace heading, 12px (`text-caption`) w450 in
    `--text-secondary` (the heading's grey), on a 32px row at the heading's
    10px indent, 4px lower than a list row (claude.ai's taller heading).
    When the section has boards but every one is pinned it reads "All
    pinned" (the same for Shared with me). Not a button: the heading's +
    already makes a board.
  - **Every sidebar row has one trailing control, a ⋯ menu** (owner,
    2026-12-15; claude.ai's sidebar row: a 24px button, hidden until the
    row is hovered, kept while open; menu bottom-end, 28px rows). Its hover
    box sits 6px in from the row's right edge, mirroring the board icon's
    6px on the left (owner, 2026-12-16; claude.ai uses 4px), and the menu's
    right edge lines up with it. `SidebarRowMenu`: `SIDEBAR_ICON_BTN` +
    `HOVER_REVEAL` (always shown on touch), `DotsThree` 20. Rows, by what
    the row can do, in the owner's order: Move to project › (owner),
    Pin/Unpin, Rename, Delete (owner) or Leave board (shared), divider,
    Archive (owner) last. Pinned projects: Unpin, Delete, divider, Archive. It replaced the bare pin,
    trash and leave icons; a pinned row no longer shows a pin at rest.
    Icons on the rows (Kolumn's menus have them; claude.ai's sidebar menu
    doesn't). Archive at the bottom is the owner's call (2026-12-15) and
    the one exception to "destructive last"; the board's own ⋮ menu keeps
    the app order.
  - **Archived boards** (owner, 2026-12-15): `boards.archived_at`. An
    archived board leaves every list, search and Pinned, and comes back
    from "Archived boards" (count) under a board section's menu, a dialog
    built like Archived tasks (`ArchivedBoardsDialog`: Restore + delete
    permanently on hover). Archiving says "Board archived" with Undo. The
    board's own ⋮ menu has "Archive board" too.
  - **A pinned board shows only under Pinned** (owner, 2026-12-15;
    claude.ai: a starred chat leaves Recents). It leaves Boards, its
    workspace and Shared with me (`arrangeBoards` drops it); unpinning puts
    it back in its section's sort order.
    (Its menu is the one it has in its own section.)
  - Sidebar footer 45px (`h-bar`), hairline top border, 28px controls; the user button
    is one line (20px avatar + name) — no plan subtitle.
  - The sidebar's **Get started** card is a flat `Card surface` (no shadow:
    it sits in the sidebar, it doesn't float); its rows hover to
    `--fill-ghost-hover` at 8px corners (owner, 2026-12-12, audit DB29).
  - The **Workspaces** sub-sidebar matches the main sidebar: a 45px
    `h-bar` header and `SIDEBAR_ROW` rows (audit DB32, 2026-12-12).
  - Menus: 14px radius, 6px padding, 28px rows at px-10 w450, hairline
    dividers inset 10px. Account menu is 272px, headed by the email alone,
    with Sign out after a divider (not red — signing out loses nothing).
  - ⌘K search: 672px, 20px radius; All/Boards/Cards scope tabs; results
    grouped (boards answer from the first keystroke and list as recents
    when empty, cards from 2 characters); key-hint footer. Rows are
    `ListRow` (32px, 16px icon, the board name as trailing meta) and the
    scope switch is `Tabs` (underline) — owner, 2026-12-13, audit DS11;
    were 36px rows with 20px icons and pill tabs. With no match it stays a
    quiet muted line ("No results found"), not `EmptyState` (same pick).
    Refined 2026-12-08 (round 2, below).
    The selected result is mauve-cream; rows and scope tabs hover to
    `--fill-ghost-hover` (owner, 2026-12-12, audit DS9; were mauve-wash /
    `--surface-raised`).
  - **Icon picker** (`IconPicker`, claude.ai's project icon picker,
    measured 2026-12-08): a 288px popover pinned under the button that
    opened it (callers pass `anchorRef`; it slides up to stay on screen),
    transparent backdrop, 12px radius, 12px padding, `--surface-popover`.
    Search is `Input variant="filled"` with a 16px glyph 10px in and text
    at 34px; it is focused on open (blue border + halo). Grid: 8 columns
    of 29.5px cells, 4px apart, 8px radius, 16px glyphs, in a fixed 288px
    scroller; muted at rest, `--fill-secondary` + ink on hover, mauve wash
    + ink when selected; the name shows above a cell after 300ms. Kolumn
    keeps its category tabs (owner's call; claude.ai has none): a row of
    28px tabs under a hairline, mauve-cream when current, no scrollbar
    (the wheel scrolls it sideways), shown even while searching. "Remove
    icon" is claude.ai's full-width 28px reset row under a hairline, only
    when an icon is set. **Every part is a fixed height** — the old phone
    sheet shrank to fit short categories and jumped; the sheet is now
    `min(560px, 85dvh)` tall.
  - Settings modal: 1024×800 max, 16px radius, 28px nav rows w450 (4px
    top / bottom, 20px icons; picks 26 + 27, 2026-12-10, were 32px / 16px),
    15px section headings on a 20px line at **w600** (`font-semibold`; owner
    2026-12-10, 600 after real-font comparison — 520 from pick 27 read too
    light in real Inter; were 22.5 / w550), `Input variant="filled"` (28px, `--fill-field` fill, no
    border until focus). Its shell and rows were redone 2026-12-08 (round 2,
    below) — claude.ai had changed.
    The current nav row is mauve-cream and rows hover to
    `--fill-ghost-hover`, like every other "you are here" row (owner,
    2026-12-12, audit DS9; was the legacy `--surface-hover` grey).
- **Phones and tablets** (decided 2026-12-07, `/sandbox/mobile-match`, all B
  — claude.ai measured at 375 touch, 700, 767, 768):
  - **The sidebar docks from 701px** (`DOCKED_QUERY`, `useIsDesktop`), so a
    tablet gets the desktop layout. At 700 and below it is a drawer.
  - **No bottom tab bar, at any size.** The phone bar is 48px: a 32px
    sidebar button at the left, one action (New board) at the right, no
    title — the page carries its own.
  - **Drawer:** full width under 640px; 288px with the overlay shadow and
    *no dimming* at 640–700 (an invisible layer catches tap-outside).
    Header row = ✕ + logo; the account row sits at the bottom (no collapse
    button). Moves on `translate` only, `--dur-drawer` 300ms
    `--ease-drawer` (easeOutQuart).
  - **Touch sizing** applies only on a phone *with a finger*
    (`TOUCH_PHONE_QUERY` = coarse pointer and under 640px): sidebar rows
    44px / 15px, Search a filled 40px pill (`touch-row`, `touch-search`).
    A narrow desktop window stays compact.
  - **Menus become bottom sheets** under the same query — `Popover` does it
    for every menu: full width, 14px top corners, grab handle, 50% black
    scrim, 40px / 15px rows; in on the drawer curve, out in 200ms
    (`SHEET_EXIT_MS`).
    A submenu inside a sheet drills in: the sheet shows its items under a
    ‹ back row (decided, owner, 2026-12-12). The back row is a 40px sheet
    row with a 20px `CaretLeft` and the Sub's label; it, Escape or ← go
    back and refocus the Sub's row. No side panel, portal or fixed
    position in a sheet (`Menu.Sub` reads Popover's `SheetDrill`).
- **The board on phones** (decided 2026-12-07, `/sandbox/board-mobile`, all B):
  - **One row of header:** 24px title, then 28px icon buttons (filter,
    search, …) with no fill or shadow until active, and Share as the last,
    outlined button. The view switcher is hidden.
  - **Column tabs:** a sideways-scrolling row of pills above the board, one
    per column with its card count (the selected one filled
    mauve-cream, like claude.ai's phone settings pills). Tapping one scrolls
    to that column; swiping the board moves the selection.
  - **No column heading on phones** (owner, 2026-12-13, pick B over keeping
    just the + and ⋯): the tab already names the column and its count
    (`n/limit` with a WIP limit, red when over), so the heading row is
    hidden below 640px. The selected tab carries FilterPill's caret (16px,
    60%) and tapping it again opens the column menu — Add task, Rename,
    WIP limit, Delete — as a bottom sheet on touch. Rename brings the
    heading row back with only the name field until it is saved.
  - **Columns are full width** (`calc(100vw - 2rem)`), one per screen, with
    a 32px gap so the next one doesn't peek. The right-edge fade is off
    on phones: nothing is previewed there, so it would only dim the cards.
  - **No grip on cards.** The whole card is the handle; on touch the
    TouchSensor's 200ms delay makes it a long-press, so a quick swipe still
    scrolls. Phones turn off text selection and the iOS callout on cards.
  - **Toasts sit at the bottom on phones** (`bottom-center`); desktop and
    tablet keep top-center.
- **Page headers on phones stay one row** (owner, 2026-12-13, pick A over
  claude.ai's two rows): below 640px a header's labelled primary button
  drops its text and becomes a 28px square holding only its 20px icon,
  still named by `aria-label` (Projects' "New project" → +). Dropdown pills
  keep their label on one line (`whitespace-nowrap`). A button never wraps
  its text onto two lines.
- **Logo and icon sizes** (decided 2026-12-07, `/sandbox/logo-match`, all B
  — claude.ai measured at 1440 and 375):
  - **One lockup size in the product: `KolumnLockup text={20}`** (mark 16) —
    sidebar, phone drawer, loading shell, onboarding, auth pages, 404.
    Marketing keeps its own (nav 28, footer 32).
  - **The sidebar logo sits on the icon column:** the mark starts at x16,
    over the row icons. The collapsed rail shows the same 16px mark, so
    collapsing never resizes it.
  - **A mark beside text is that text's size.** The Home greeting's sparkle
    is `1em` with a `0.3em` gap; the chat typing mark is 14 beside 14px text.
  - **Sidebar rows: 20px icon, 8px gap, label** (claude.ai's x16 / x44).
  - **Every collapsed-rail row is the same box:** full rail width, 32px,
    its 20px icon on one column. The workspace switcher's `Menu` is a
    `flex-col` so its Tooltip anchor stretches like the nav rows' (it
    shrank to 36px, icon 1.5px off; owner, 2026-12-14).
  - **Chrome icons come in two sizes, one weight (regular):** 20 in buttons
    (sidebar toggle, bell, header actions), 16 for small in-row affordances
    (section +, chevrons, pin, trash, leave); menu items and the settings
    nav are 20 (§5 Icons → Sizes). Exception: the board composer's 24px
    controls row draws 16, as claude.ai's does (§6 The board composer →
    Sizing, 2026-12-12).
- **Borders and text greys are translucent warm ink in both themes**
  (decided 2026-12-07, `/sandbox/border-match` and `/sandbox/text-contrast`;
  values replaced 2026-12-08 by the Claude palette, §1 table): borders
  `--border-default` .12, `--border-subtle` .06 dark / .08 light,
  `--color-mist` .20, over warm ink `240 237 232` (dark) / `27 27 24`
  (light). Never a solid grey — a see-through line keeps the same contrast
  on every surface it crosses. Text: `--text-secondary` = `--text-muted`
  (.62 light / .60 dark), `--text-faint` .54 / .455 — the floor for any
  readable hint (placeholders, timestamps, counts); never go lighter.
  Placeholder text is held to 3:1, body text to 4.5:1; check a new text
  token's contrast in both themes, not just the one on screen. The page
  canvas (`html, body`) follows the theme too, so no cream shows at
  overscroll.
- **Page headers and toolbar controls** (decided 2026-12-07,
  `/sandbox/header-match`, all B — claude.ai Projects / Recents / Artifacts /
  Scheduled / Plugins at 1440):
  - **Title row is 64px:** the 24px title (`text-page-title leading-8`) sits on its
    bottom line; controls centre on it (`PageHeader` in `headerSlot.jsx`).
    Narrow pages are `max-w-5xl` (1024, 960 of content).
  - **Control heights, spacing and layout widths are tokens** (2026-12-09;
    table in Tokens, incl. `--sidebar-w`, pick 41, 2026-12-10). Never a literal
    287. Tooltip padding stays 3px / 8px, off the spacing scale: it is
    claude.ai's measured value (pick 39: no, 2026-12-10).
  - **Every header control is 28px**, 8px radius, 14px / weight 450, **no
    shadow** (`buttonStyles.js`). Icon buttons are bare until hovered (fill
    only when active — mauve-cream), 20px glyphs, 4px apart. The one labelled
    button (New chat, New build, Share) comes last, 8px after the icons.
  - **Search is an icon**, not a standing field: it opens the field under
    the header and stays open while it holds a query (Chat).
  - **List rows are 52px**, 20px icon, 8px radius.
- **Dialogs** (decided 2026-12-07, `/sandbox/overlay-match`, all B —
  claude.ai's Rename dialog at 1440 dark): one shell for every `Modal`-hosted
  dialog, in `src/constants/dialogStyles.js`.
  - `DIALOG_PANEL`: the card surface, 16px radius, no border — inset
    `--overlay-ring` + `--shadow-raised`. 24px padding (20 on a phone).
    Simple dialogs are 400px wide.
  - `DIALOG_TITLE`: 20px / **600** (`font-semibold`), on every dialog title
    (owner 2026-12-10, 600 after real-font comparison: pick 23's 520 was
    judged on a crop rendered in fallback fonts; with Inter and antialiasing
    it read too light — `docs/design-sheets/parity/row23-weights.png`; was
    550). `DIALOG_ACTIONS`: right-aligned, Cancel
    (`secondary`) before the action, both `Button size="sm"` (28px).
  - **Default `Input`** (parity audit 2026-12-09) is claude.ai's text
    field: 28px, 14px text, `--fill-field`, no border at rest; focus draws
    the 1px blue border + halo. **Known exception (owner, 2026-12-13, audit
    A16):** at rest a filled field is about 1.1:1 against its surface,
    under WCAG 1.4.11's 3:1; the owner kept claude.ai's look over a 3:1
    edge (ink 47% light / 39% dark). Don't raise it again. The pre-sign-in pages (landing sign-up,
    onboarding, password pages, upgrade) pass `variant="bordered"` — the old
    36px white field with a 1px `--border-default` edge.
  - Fields inside dialogs are `Input variant="filled"`. A dialog's one
    primary name field (Create board, Board details) is
    `Input variant="large"`: 40px, 15px text, 10px radius, `--fill-field`,
    (claude.ai's "New project", measured 2026-12-08). The board icon stays
    its own button beside it (owner's call, unlike claude.ai): a 40px
    square with the same fill and 10px radius.
  - **Create a project** needs only a name: the goal ("What are you trying
    to achieve?") is optional, so Create is live as soon as a name is typed
    and a project without a goal shows no goal line (owner, 2026-12-13,
    audit W3; the Projects spec had both required).
  - Create board's column chips are 36px and filled (`--fill-field`, no
    rest border), like the fields around them (owner's pick, 2026-12-08).
  - Menu rows highlight with the grey `--fill-ghost-hover`. claude.ai uses a
    solid blue focus fill with white text; the owner kept grey (2026-12-08); re-confirmed in the 2026-12-09 parity audit.
  - `Input` sets fill, rest border and radius per variant, never in its
    base: a second class for the same property loses by stylesheet order
    (the filled fields were opaque until 2026-12-08).
  - `Button size="sm"` is 14px / 450 (was 12px), matching the header controls.
  - The icon picker's phone sheet is Popover's sheet (14px corners, ring +
    overlay shadow, same handle). Menus were already one standard.
  - **Menu with a search** (claude.ai's Project selector, measured
    2026-12-09; the card's assignee picker): a bare 28px search row — 16px
    muted glass (`picker-muted`), muted placeholder, no field box — ruled off
    from the rows by a hairline the panel's full width. Rows are menu rows
    (28px, 14px / 450, 10px side padding); the bottom action ("Clear all")
    is an ordinary ink row under a divider, not a grey one.
  - The card's **label adder** is the same menu (owner's pick B2,
    2026-12-09): the + stays a + and opens it; rows are a colour dot and
    the label, then "Create “x”" and "Manage labels". A new label
    takes the first colour the board isn't using — no swatch row; recolour
    in the label manager. The new-card editor's typed `/label` field keeps
    its inline input and swatches but uses the same menu rows.
  - **Activity log** (owner's pick A2, 2026-12-09): type filters are the
    28px soft-fill chips (`--fill-secondary`, 8px radius, 14px / 450),
    mauve-cream when on, several at once; rows are 14px. claude.ai's
    equivalent (Recents) uses single-select underline tabs — kept multi-select
    on purpose. Times stay JetBrains Mono.
    Each row's type icon is `--text-secondary`, the verb's shade (owner's
    pick over ink, 2026-12-09; was muted).
  - Board filter menus and the label manager were checked against
    claude.ai the same day and already match (shared Menu rows; the dialog
    standard).
  - **Calendar** (`ui/Calendar`; claude.ai has none, so Kolumn's scales):
    weekday letters 12px, the smallest text step (were 10px); Clear and
    Today are `Button size="sm"` at their documented 450 (2026-12-09).
  - **Tap targets:** anything a finger hits is at least 28px of hit area.
    A smaller drawn control (the card's 18px complete toggle, the 20px
    checklist circle) keeps its look and grows an invisible
    `after:absolute after:-inset-*` hit area instead (phone pass,
    2026-12-09).
- **Card detail dialog** (decided 2026-12-07, `/sandbox/card-match`, all B):
  the dialog shell plus the page-header vocabulary inside it.
  - Top row: where the card lives ("Board / Column", 14px secondary) on the
    left; attach · ⋮ · close on the right as bare 28px icon buttons with
    20px glyphs. No hairline dividers, no back arrow. Delete sits in the ⋮
    menu as a destructive item (its toast carries Undo).
  - Title 24px (`text-page-title leading-8`, Clash 425) beside a bare 28px icon
    button (`ICON_BTN`, claude.ai's project-icon size; was 32 until
    2026-12-08) — no bordered icon tile.
  - **One property row** under the title: labels, deadline, priority,
    assignee and a + (add label), all 28px soft-fill chips
    (`TOOLBAR_BTN` + `TOOLBAR_BTN_FILL`). claude.ai's composer selectors
    are bare until hovered; the owner kept the fill (2026-12-08). The deadline's icon carries the
    overdue/today/later hue; priority shows its word beside the flag. No
    dashed "empty" chips, no footer row.
  - Description is 15px / 21px (claude.ai's composer text).
  - Sections (Checklist, Files) get a 14px secondary label — the checklist
    with a done/total count — and 32px rows with an 8px hover fill. A
    row's remove button is `SIDEBAR_ICON_BTN` (24px), not a bare glyph.
  - The dialog hugs its content (no minimum height).
  - Escape closes the innermost layer only: popovers and the label combobox
    listen on window capture, ahead of `Modal`'s document capture.
- **Project tiles wear the board card's face** (owner, 2026-12-12): the
  Projects list's project cards, a project page's board cards and its
  "New board" tile (`projectTileStyles.js`) use the kanban card's frame —
  16px, mist border, flat `--surface-page` fill, card-white fill and
  `--ink-soft` border on hover — not the 12px Home tile. "New board" is
  that same solid tile with a centred 20px plus, never dashed. Their
  "last edited" chip is one short word or date (`shortDayLabel`: Today,
  Yesterday, Dec 9, Mar 2025), so it never wraps (owner, 2026-12-13; it read
  "less than a minute ago").
- **Board card + quick-add editor** (decided 2026-12-07, `/sandbox/card-face`,
  all B): the card dialog's vocabulary at card scale. claude.ai has no card
  to measure (Projects is a list), so the card view is the reference.
  - `CARD_CHIP` (`buttonStyles.js`): 20px, 6px radius, soft fill, 12px / 450.
    Date and checklist chips use it; the hue (overdue / today / later, all
    done) sits on the 14px icon, never the chip. No outlined round pills.
  - Icon tile 36px, raised fill, no border. Title 14px / 450, description
    13px / 18px, complete check 18px. Padding 14px. No resting shadow.
  - The complete check is `--text-secondary` until done or hovered (then
    lime: lime means done, §1). Priority no longer tints it; a high-priority
    card that isn't done shows a "High" `CARD_CHIP` with a filled copper
    flag first in its bottom row; medium and low show only in the dialog
    (owner, 2026-12-13, audit DB22 pick C).
  - Expanded checklist: hollow circle / filled tick, 28px rows, hover fill.
  - The quick-add editor is the card frame with metrics identical to the
    card plus the themed `--shadow-raised`; its empty date reads "Deadline";
    Discard (`secondary`) before Save, no hairline above them.
  - The label-style and icon-style toggles are unchanged.
  - **The card is a `<div>`, never a `<button>`** (it holds buttons). A
    full-size open button sits first, under the content; controls are
    `relative` to paint above it. Keyboard focus is a 2px
    `--border-focus` outline **inset over the card's own border**
    (`-outline-offset-2`) — drawn outside, the column's scroll area clips
    it (2026-12-08).
- **Round 2: search, notifications, settings, home, workspace, empty
  states** (decided 2026-12-08, before/after review at `/sandbox/round-2`,
  all kept — claude.ai re-measured at 1440 dark that day):
  - **⌘K search** placement: see the 2026-12-09 pass below. Header: a bare 14px "Search" field at a 24px
    left inset and an `ICON_BTN` ✕ — no magnifier. Scope tabs 28px, 14px /
    450, over a hairline. Results inset 10px; group labels 12px muted on the
    field's 24px edge; the selected row shows a `↵` key chip. Footer 42px
    (24px left, 16px right, hairline top): Close `Esc` · Change type `←`
    `→` · Navigate `↑` `↓` · Open `↵`.
  - **⌘K search, 2026-12-09 pass** (claude.ai remeasured at 600–1400 tall):
    the box sits where Claude's does — Claude centres its 575px panel, never
    lower than 25vh, with a 32px floor — so `pt-[clamp(32px,calc(50vh_-_288px),25vh)]`
    (32 / 112 / 212 / 350px at 600 / 800 / 1000 / 1400 tall; Claude 32 /
    113 / 213 / 350). The top is fixed by the window, not the result count,
    so the box never jumps while typing. Unselected scope tabs are ink, like
    Claude's (selected stays mauve). Row icons are ink at 20px (were 16px
    muted, against §5). *Superseded 2026-12-13 (audit DS11): `Tabs` and
    `ListRow` with 16px ink icons, above.* `←` / `→` change the scope tab, but only when the
    caret already sits at that edge of the query, so they still move the
    caret through typed text. Not taken: Claude's light-mode panel shadow
    (25/50 at .25) is deeper than ours, but ours is the shared dialog
    `--shadow-raised`; changing it would change every dialog.
  - **Key chips** are `Kbd` (`src/components/ui/Kbd.jsx`, 2026-12-10): the
    shortcuts sheet's 22px filled chip (see "Key chips are one style
    everywhere" in §2). Was a local 18px outlined `Kbd`, then a 20px filled
    one, in `SearchDialog.jsx`.
  - **Notifications** follow the menu vocabulary (claude.ai has no
    notification panel): 360px panel with Popover's 6px padding; a 36px
    one-line header (14px / 500 title, ghost "Mark all read"), no divider;
    rows are 8px-radius with a hover fill and no dividers; 14px body with
    names in primary ink, 12px muted meta, 16px icons; section labels 12px
    muted sentence case. Unread is the dot alone — no tinted row fill.
  - **Settings shell:** a 44px header bar (15px / 600 "Settings" left, 16px
    in; `ICON_BTN` ✕ right) over a hairline. The 212px nav sits on
    `--surface-sidebar` with a hairline on its right; the pane is the card
    surface, 16px in. On phones the nav loses its fill and border and its
    sections are 28px `h-control` pills (owner, 2026-12-13, audit DS33; were
    32px).
  - **Settings rows:** 12px above and below, a `--border-subtle` hairline
    between rows (none above the first). Title 14px; description 14px
    muted. Sections 40px apart. Billing and session-table text is 14px too.
  - **Home** (claude.ai's home): greeting tops out at 32px, line-height 1.2.
    Templates are claude.ai's "Recent" cards — 12px radius, 1px border, an
    88px raised preview of the board's columns, then a 40px row of 14px
    name + 13px muted meta (a Columns icon + count). Headed by "Start a
    board" (14px / 450 muted) and a muted ghost "All boards" link, like
    "Recent · View all". A "New board" card closes the row.
  - **Workspace page** uses the settings vocabulary: 15px / 550 section
    headings, 14px muted descriptions and emails, `--border-subtle` row
    dividers, "Owner" as 12px muted text (no capitals badge).
    (Section headings are now Settings' own 15px semibold — owner,
    2026-12-13, audit DS12.)
    Finished 2026-12-08: the sections *are* `SettingsSection` /
    `SettingsRow` (`as="h2"` under the page h1, optional `description`).
    No boxed lists — member and invitation rows are settings rows (12px
    above and below, hairline between, no outer border). Invite is a 28px
    `Input variant="filled"` beside a 28px primary `Button`; pending
    invitations sit under a 12px muted group label. Danger zone is a
    settings row: delete is `destructive` sm, leave `secondary` sm, and
    the inline confirm is Cancel (`secondary`) + the red action, both sm.
    Removing a member asks first in `ConfirmModal` ("Remove Sam Rivera?",
    red Remove) — it used to happen on the click; focus moves to the next
    member's remove after (owner, 2026-12-13, audit DS15). Delete / Leave
    workspace keep the inline confirm (same pick).
    The header icon is a 64px raised tile without a border. The landing's
    invitation cards are 12px tiles without a shadow; their icon is the
    workspace's filled `Cube` in its colour (the old `DynamicIcon` got a
    colour name and drew nothing), decline is `ROW_ICON_BTN`. The create
    dialog uses `DIALOG_TITLE` and a filled Name field; it has no
    Description (no column saves one; owner 2026-12-12, audit DS19).
    Both workspace colour pickers are `ColorSwatches` (§5).
  - **`EmptyState`:** title in the heading face, 20px (`text-heading`, 22 before the type-role picks) / 425, 28px line;
    body 14px muted up to 448px; the action 20px below (claude.ai's empty /
    not-found screen).
  - **A muted ghost link:** `Button variant="ghost"` sets its own ink, and
    two Tailwind colour classes resolve by stylesheet order, not
    `className` order — put the muted colour on an inner `<span>`.
- **Onboarding** (2026-12-08):
  - **It follows the app theme.** Onboarding, `/plans` and `/upgrade/pro`
    render outside `AppLayout`, which was the only theme owner; the boot
    pick also pinned them light. So a dark-theme user got a light
    onboarding. Every signed-in surface outside the shell now calls
    `useAppTheme()` (`src/hooks/useAppTheme.js`, shared with `AppLayout`),
    and `pickBootTheme`'s app paths include them. Public and auth pages
    (`/`, marketing, `/forgot-password`, `/update-password`, 404) stay
    light — and **own** it: each applies light on mount with
    `usePublicTheme()` (layout effect, before paint). Nothing resets the
    theme on unmount: the page that mounts sets it. (An unmount reset
    painted a light Suspense frame between two dark pages, and a
    signed-out redirect from a themed path left `/` dark.)
  - **Except the pre-account steps** (owner decision, 2026-12-08): terms
    and details stay light; from the plan step on, onboarding follows the
    app theme. Reason: there is no account yet, so they continue the
    light landing page and auth card the visitor just came from.
    `useAppTheme({ light })` switches in the same layout effect as the
    step change (no flash), and `pickBootTheme` reads `?step=` so a hard
    load boots the right theme (`isPreAccountStep` in
    `src/lib/onboardingSteps.js`; a missing step means terms, so light).
  - **Terms and details are the auth card** — the named exception in §3,
    shared with the landing sign-in card: 32px card, 1px border, no
    shadow, 44px fields and buttons at 0.6rem.
  - **The later steps use the app scale:** 40px `Button size="xl"`; the
    name field is a centred 40px `Input`; the role picker is the `Select`
    primitive (28px filled trigger, owner 2026-12-12, audit DS6; was a
    hand-rolled 40px bordered field); starter boards and the
    disclaimer list are 12px tiles with a 1px border and no shadow. The
    disclaimer's three icon circles are one neutral `--surface-raised` disc
    with an ink icon — colour is for meaning (owner, 2026-12-13, audit
    DS28; were purple, lime and blue). Every step title is 32px (the plan
    step was 40).
  - **The Pro upsell's accent is blue:** the tag of the card Klay is
    performing at turns `--label-blue-bg/-text` (was lime). Card borders
    and dividers are `--border-default`, no resting shadow. Klay's art and
    geometry are untouched (station positions measured identical).
  - The details step's password errors use the field tier (owner
    2026-12-12, audit DS3, DS4): a short password is a `FieldError` under
    the password `Input error`, and a confirm mismatch turns the confirm
    `Input error` beside its line. The banner (`InlineNotice`) is for the
    sign-up call's own failures.
  - The terms checkbox is the shared `Checkbox` (2026-12-10): accent blue
    with a white tick, focus ring 1px out (§5). It was ink with a paper
    tick and a 2px outline 2px out.
- **Sweep** (2026-12-08):
  - `Input`'s focus border is `--border-focus` (blue since 2026-12-08), not
    `--color-ink` (ink is not themed, so dark-theme focus was invisible). Same token on the
    inline rename fields (column, sidebar board), which move 4px → 6px.
  - Board share dialog's "Owner" is 12px muted text, like the workspace
    page (no capitals badge).
  - The delete toast's injected Undo button reads `--toast-paper`
    (`--text-secondary` since the 2026-12-09 feedback restyle).
  - Landing carousel tabs, arrows and illustration frames use palette
    tokens instead of the same hex (pixel-identical; the landing is light).
  - Deliberately left: hex inside the landing / hero illustrations (they
    draw other apps — Gmail, Slack, macOS window dots), the Kolumn mark's
    fills (art, theme-stable like Klay), legacy hex class strings in
    `formatting.js` (stored-value compatibility), workspace colour hex in
    `constants/colors.js` (data). The icon grid's native `title` is a
    documented exception (~80 cells). Inline edit fields (search, card
    editor, rename) stay bare by design.
- **Plan picker and Pro checkout** (2026-12-08; onboarding's plan step and
  `/plans` share `PlanPicker`):
  - **Plan cards are claude.ai's:** 24px radius (`rounded-3xl`), 1px
    `--border-default`, 24 → 32 padding, no shadow. Every card is the same
    surface (Free stays on the page colour); Pro is set apart only by the
    **blue upsell accent** on its icon and "Recommended" badge plus the ink
    CTA. No 2px ink border (it vanished in dark) and no mauve-cream fill
    (that colour means selected). Check marks are `--text-secondary`.
  - **CTAs are `Button size="xl"`** (40px, 8px): primary on Pro, secondary
    on the others; loading uses Button's own wave. (The old hand-rolled
    44px CTA put white text on `--text-primary`, which is near-white in
    dark — Pro's button was blank.)
  - **Back is `ICON_BTN`** (28px, 20px regular arrow) on both pages.
  - **Checkout (`/upgrade/pro`):** 24px page title (the page-header size);
    15px / 550 section headings; billing-period options are 16px tiles —
    selected = mauve-cream with an `--ink` edge, keyboard focus
    the real outline; "Save 17%" is a blue mono badge; info tiles 12px with
    `--border-default`; the order summary is a 24px upsell card with no
    shadow.
  - The marketing plan cards (`PlanCard mode="landing"`) are unchanged.

---

## 5. Components — reuse, never hand-roll

`src/components/ui/` — the list, with a "use for" line each, is the
checklist at the top of this file.
No `ui/` file imports a store or `src/lib/env.js`, and nothing it reaches
imports `lib/env` or `lib/supabase` (prerender; `uiImportGraph.test.js`).
A native `<textarea>`, `<select>` or checkbox outside `ui/` fails
`designSystemGuards.test.js` — use these.

- **Form controls** (2026-12-10, claude.ai's; every one is tested in
  `data-theme="dark"` for hardcoded colour):
  - `Checkbox` — 16px box, 6px (`rounded-md`; claude.ai measures 5px),
    1px `--border-default` → mist on hover; checked = `--fill-accent` with a
    white (`--text-on-fill`) 12px tick. `role="checkbox"`, Space toggles
    (Enter doesn't). `label` (node, links allowed) makes the whole row a
    `<label>`; `labelClassName` replaces the label's default colour.
  - `Switch` — 32×18 track, 14px `--fill-on-accent` thumb inset 2px,
    slides 14px; on = `--fill-accent`, off = `--switch-track-off` (20%),
    off + hover = `--switch-track-off-hover` (35%) — claude.ai's values.
    `role="switch"`, Space toggles. Same `label` API as Checkbox.
  - Both draw Button's 1px blue ring + halo **1px out**
    (`outline-offset-1`): flush, the blue ring disappears into a blue
    checked fill.
  - `Textarea` — Input's rules for many lines: `default` / `filled` are
    the 14px `--fill-field` field, blue border + halo on focus, `error`
    keeps its red border while focused. `bare` is the inline editors'
    field (no box, fill or focus border; caller sets type and colour).
    `autoGrow` fits the content; the caller owns overflow / `max-h-*`.
  - `Select` — the trigger is `Input variant="filled"` with a 16px
    `CaretDown`; the list is a `Menu` whose chosen row ticks. Select-only
    combobox: focus stays on the trigger; Enter / Space / ↓ open on the
    current value, ↑ ↓ Home End move, Enter / Space choose, Escape closes
    the list only (never the dialog around it).
  - `Field` — label 13px w500 primary, 6px gap, the control, then a help
    line (12px secondary) or its `FieldError`; wires `aria-describedby`
    and, on error, `aria-invalid` + the control's `error`. Every `ui/`
    control takes `error` as a look + `aria-invalid`, never a DOM
    attribute: `Input` / `Textarea` / `Select`'s trigger draw the red
    border that survives focus; an unchecked `Checkbox` draws its box edge
    red; `Switch` is `aria-invalid` only (either position is an answer).
  - `ColorSwatches` — every colour picker (the workspace header's colour
    popover, the create-workspace dialog; owner 2026-12-12, audit DS18)
    except the label colours: the label manager and the card's label menu
    keep their square chips with the thicker ring, so a label colour reads
    as a label (owner, 2026-12-13, audit DB18). Swatches: 24px round dots,
    the chosen one a 1px `--ink` ring 2px out, drawn as an outline so the
    gap is see-through on any surface. No lime ring, no hover scale (hover is
    opacity .9 on `--dur-hover`). Each dot is a toggle button
    (`aria-pressed`, `aria-label`, optional Tooltip) in a labelled
    `role="group"`; Tab reaches each, Enter / Space picks. Focus: an
    unchosen dot takes the global ring; a chosen one turns its ring blue.
    `className` sets the layout (a 7-column grid in the workspace pickers).
- **`Kbd`** — the one key chip (§2): 22px, `--fill-secondary`, 6px, 12px
  sans secondary. One per key.
- **`Badge`** — 18px pill, 11px w500 sans. `neutral` (`--fill-secondary`
  / secondary text) or `accent` (`--label-blue-bg` / `--text-accent`, the
  upsell blue). For text rows; on an icon it is a dot (§2). At least 18px
  wide, so a one-digit count is a circle; the sidebar's and workspace
  dropdown's invitation counts use it (owner pick 7, 2026-12-10).
  `current` (mauve-cream / secondary text) marks "you are here", the
  current session in Settings › Account (owner, 2026-12-13, audit DS29).
- **Kind-4 swaps** (owner "All", 2026-12-13): every form label is `Field`'s
  13px w500 primary label, auth pages included (a swatch group's label
  copies its style); forms are `noValidate` and show `FieldError`, never
  the browser bubble (DS5, DS39); Home's quick-action icons are 20px
  (DS25); project and board tiles pad `--pad-lg` 16px (DS34); every
  dialog title is `DIALOG_TITLE` (DS37); Billing's downgrade button reads
  "Cancel plan" and its hero spaces on `--gap-lg` (DS31). Workspace member
  circles stay hand-built: they show the member's own colour and icon,
  which `Avatar` can't (DS16).
- **Kind-5 picks** (owner "Apply all three", 2026-12-13): the board
  activity dialog fits its content up to 65vh, then scrolls, instead of a
  fixed 65vh (DB34); a Settings search hides the sections it doesn't
  match rather than fading them, so they leave the Tab order too (DS38);
  the sidebar section heading's hover "Hide / Show" hint is
  `--text-secondary` at full strength, not faint at 75% (DB25).
- **`ListRow`** — 32px min, 8px radius, 16px ink icon, 14px title, 12px
  secondary description, secondary trailing slot. A button only with
  `onClick` (hover `--fill-ghost-hover`); `selected` = mauve-cream, kept on
  hover, `aria-current`. Never blue.
- **`Card`** — a panel or tile, 12px radius: `surface` (`--surface-card` +
  1px border), `raised` (`--surface-raised`, no edge), `outline` (border
  only). Padding `sm` / `md` / `lg` = `--pad-md` / `-lg` / `-xl` (12 / 16 /
  24). Not the kanban card.
- **`Stack` / `Row`** — flex column / centred row spaced by `--gap-xs…xl`
  (8 / 12 / 16 / 28 / 40); `as` sets the element.

- **From the claude.ai sheet** (2026-12-10, measured in
  `docs/design-sheets/claude-design-system.pdf`; gallery
  `docs/design-sheets/parity/components-6b-*.png`):
  - `Tabs` — claude.ai's underline tabs: 28px, 12px sides, 14px w450,
    8px top corners, 2px apart. Selected = `--text-primary` over a 2px
    `--ink` underline as wide as the label (claude.ai's capture), no fill;
    idle = secondary, primary on hover. A `count` sits after the label in
    secondary. Tablist with a roving tabindex: ← → select and wrap,
    Home / End jump. Focus = the blue flush ring.
    **Not the board's phone column switcher** (owner, 2026-12-12, audit
    DB10): that stays 32px mauve-cream pills, since it picks a column, not
    a page section. The board's column header also keeps its own rename
    field and its red mono over-limit count (`4/3`) (owner, same day, audit
    DB11). Don't move either onto `Tabs`, `Input` or `Badge`.
  - `Progress` — claude.ai's usage meter: an 8px pill (`sm` 4px for a card
    face), 1px `--border-subtle` inset ring. Neutral: `--fill-secondary`
    track, `--ink` bar. `warning` (honey) and `danger` (red) put the bar on
    a 12% `color-mix` tint of itself, as claude.ai does. claude.ai's blue
    credit bar is not carried over (blue = links / focus). `label` is 13px
    secondary after the bar and the bar's `aria-valuetext`. No fill
    animation (width is not a motion property, §7).
  - `Menu.Item description` — claude.ai's model picker row: 13px
    (`text-footnote`, claude.ai's size; pick 50, 2026-12-10, was 12) secondary
    second line, the row grows to 48px (4px top / 6px bottom; claude.ai's
    5px bottom is no step). Opt-in: a row without it is unchanged. The
    chosen tick is accent blue (`--fill-accent`, claude.ai's; pick 21,
    2026-12-10 — lime means success, and a choice is not one).
  - `Menu.Sub` — a row with a trailing caret that opens a nested panel
    (the menu surface: `--surface-popover`, 14px, ring + overlay shadow) to
    its right, flipping left at the viewport edge. Hover opens / leaving
    closes after `SUBMENU_HOVER_MS` (150ms hover intent); click
    opens (never toggles shut under the pointer); → opens and focuses its first row, ↑ ↓ move, ← or Escape
    close only the submenu and return focus to its row (Popover steps
    aside while a submenu is open). The panel is `role="menu"` with
    `menuitem` rows, linked from its row by `aria-controls`; `disabled`
    blocks hover, click and →. It renders in a body-level portal, fixed
    to its row (6px past the parent panel's edge, 6px above the row), so a
    scrolling parent cannot clip it; it registers with its Popover
    (`PopoverLayers`), so a click inside it is not an outside click.
  - Menu roles (2026-12-10): a `Menu` panel is `role="menu"` and every
    `Menu.Item` a `menuitem` — `menuitemcheckbox` with `checkbox`,
    `menuitemradio` when given `selected` at all (a single-select list),
    both with `aria-checked`; `Menu.Divider` is a `separator`. A panel
    that is not a list of actions passes `panelRole="dialog"` (Select's
    listbox, PresenceBar's list of names, the label colour grids); a
    caller's own `role` on a row wins (Select's `option`, the multi-select
    Priority / Label filters' `menuitemcheckbox`). `FilterPill` and
    `AssigneePicker` panels are menus too. An empty menu shows a disabled
    row ("No labels"), never an empty `role="menu"`.
    `menuSemantics.test.jsx` checks every menu surface it can render.
  - Menu keyboard (2026-12-10, `ui/menuKeys.js`, shared by every
    `role="menu"` panel and `Menu.Sub`): ↑ ↓ move and wrap, Home / End
    jump, disabled rows are skipped, Enter / Space activate a non-button
    row; in a search box Home / End stay with the caret and ↓ steps into
    the rows. Opened from the keyboard (Enter, Space, ↓ on the trigger) a
    menu focuses its first row, unless something in it took focus
    (`autoFocus`); a pointer open leaves focus on the trigger. Escape from
    inside returns focus to the trigger; Tab closes the menu and continues
    from the trigger, landing where Tab from the trigger would (a closing
    panel is `inert`, so the browser's Tab skips it). No type-ahead.
  - `Breadcrumb` — 14px; earlier crumbs secondary (primary on hover), "/"
    secondary, the current page primary with `aria-current="page"`;
    `trailing` holds the ⋯ menu at the crumb. The header's border and right
    tools are the caller's.
  - `CodeBlock` — claude.ai's code card on Kolumn's scales: 12px radius,
    `--surface-card`, 1px `--border-subtle` (claude.ai 0.5px 8%); header =
    language 12px secondary + a ghost 28px copy `Button` (16px icon, Check
    in lime for `COPY_FEEDBACK_MS`; a failed copy is `showToast.error`);
    body 13px JetBrains Mono, `leading-relaxed`, `--pad-md` sides
    (claude.ai 14px). Long lines wrap (`whitespace-pre-wrap break-words`),
    never a sideways scroll (owner, 2026-12-17). No syntax colours yet. `INLINE_CODE`: 13px mono,
    `--fill-field`, 6px radius (claude.ai 4px → the smallest step), 4px /
    1px padding. The chat's `MarkdownRenderer` draws every fenced block
    as a `CodeBlock` (pick 49, 2026-12-10), language from the fence,
    trailing newline dropped, react-markdown's outer `<pre>` removed.
    Chat inline code is unchanged (`--surface-raised` chip).
  - `ScrollToLatest` — claude.ai's 36px round "jump to latest": the menu
    surface (`--surface-popover` + `--overlay-ring` + `--shadow-overlay`;
    claude.ai's is 80% page, translucent), 20px `ArrowDown`, hover
    `--surface-raised`. Fades with `.animate-fade-in-overlay` /
    `-out-overlay` (overlay durations; in both reduced-motion lists) and
    unmounts after `OVERLAY_EXIT_MS`. It does not watch scroll.

- **Menus** (owner picks 18, 20, 2026-12-10): `Menu.Item`'s icon slot is
  20px and sizes whatever glyph it is handed (`[&>svg]:size-5`); dividers
  are `--border-divider` (10% ink; was `--border-subtle`'s 8%).
- **Buttons:** `primary` (ink) · `secondary` · `ghost` · `destructive` (red).
  No lime variant — it was removed and must not come back.
  Decided 2026-12-07 (claude.com structure, `/sandbox/buttons` comparison):
  - **Sizes:** sm = md 28px (14px / 450) · lg/xl 40px tall; icon buttons
    the same squares. 8px radius, except `lg`: claude.ai's large button —
    16px sides, 10px (`rounded-field`), 15 / 22 text (pick 14, 2026-12-10;
    was 20px / 8px / 14 — `xl` keeps 20px, 8px, 16px text). claude.ai has
    no 36px button, so the default `md` became 28px in the 2026-12-09 parity
    audit (icon-md keeps its 36px square).
    Marketing pages' in-page actions use `size="marketing"` (36px / 13px
    w500 — their pre-audit look); heroes and plan cards use `cta`; the
    marketing nav bar uses `size="nav"` (36px / 16px sides / 15px w500,
    2026-12-12 — §9 Nav buttons).
  - **Hover:** every fill steps to its hover shade; nothing grows a ring
    (parity audit 2026-12-09 — the old 2px ring read as a size change and as
    a second focus outline). Primary → `--btn-primary-hover` (light #3D3D39,
    claude.ai's ink #191919 → #3c3c3c; dark #D6D2CC), destructive →
    `--color-red-dark`, secondary `--fill-secondary` → `--fill-secondary-hover`,
    ghost transparent → `--fill-ghost-hover`.
  - **Secondary has no edge** (2026-12-09): fill only, like claude.ai — the
    1px sand ring went with the input borders, so filled controls sit
    together.
  - **Hover speed:** colour only, `--dur-hover` (60ms) `--ease-hover`
    (easeOutQuart) — claude.ai's; was 200ms ease-in-out (pick 16).
  - **Press:** the fill darkens, no shrink (pick 15, 2026-12-10; was
    `scale(0.985)`): primary → `--btn-primary-active`, destructive →
    `--btn-destructive-active` (each the resting fill mixed with 18% black),
    secondary → `--fill-secondary-active` (12% / 24%), ghost →
    `--fill-secondary`.
  - **Disabled:** 40% opacity (claude.ai's; pick 17, was 50%) — Button and
    every `ui/` control.
  - **Keyboard focus:** claude.ai's flush ring — a real `outline`, 1px solid
    `--fill-accent` (blue in both themes) at offset 0, plus `--focus-halo`.
    Never a lime ring; the ring itself is never a box-shadow (those vanish
    in forced-colors mode — only the halo is).
  - **Icon buttons outside `Button`** (decided 2026-12-07,
    `/sandbox/button-audit`, all B — measured on claude.ai's Search dialog,
    Recents rows and sidebar). Use the constants in `buttonStyles.js`; never
    size an icon button by padding (`p-1` / `p-1.5`).
    - `ICON_BTN` — 28px, 8px radius, bare, 20px glyph, primary ink: dialog
      close (X), standalone actions. Every dialog's X is this one button.
      `ICON_BTN` and `ROW_ICON_BTN` carry Button's keyboard-focus ring
      (1px blue `--border-focus` on the edge + `--focus-halo`).
    - `ROW_ICON_BTN` — the same 28px square in secondary ink, for actions
      inside content rows (column + / ⋯, member remove, archived restore,
      calendar month arrows, rename). 20px glyph. Destructive ones add a
      `--text-danger` hover text (never a `--label-*` red). Hover-revealed
      ones use `HOVER_REVEAL` (`constants/buttonStyles.js`): `opacity-0
      group-hover:opacity-100 focus-visible:opacity-100`, and **always
      shown on a coarse pointer** (`TOUCH_SHOW`,
      `[@media(pointer:coarse)]:opacity-100`), since a finger can't hover
      (owner, 2026-12-12; audit DB1/DB2/DS1). A reveal keyed to a named
      group (`group-hover/label:`) adds `TOUCH_SHOW` itself.
    - `SIDEBAR_ICON_BTN` — 24px, 6px radius, 16px glyph: buttons inside a
      sidebar row (invite accept/decline, dismiss, board icon). claude.ai's
      sidebar row ⋯ and section + are this size.
  - **Small text actions are `Button size="sm"`** (28px, 14px / 450): never
    an 11–12px text link or a 24px mini-button. Ghost for quiet actions
    (Mark all read, Clear, Today, Remove icon, Leave), secondary for the
    second choice (Decline, Retry), primary for the one affirmative (Accept).
- **Tooltips** replace `title=` attributes. claude.ai's style (2026-12-09):
  13px / 400, `px-2 py-[3px]`, 6px radius, `shadow-sm`, **no arrow**; an
  optional `shortcut` prop renders after the label in 12px at 57% opacity.
  Which buttons get one (audit DS17, 2026-12-13, owner left it to Claude,
  following claude.ai): every icon-only button that acts (×, pencil, remove,
  a dialog's close, whose hint reads "Close" placed below), with a short
  verb ("Remove", "Rename", "Cancel invitation") while `aria-label` keeps
  the full name ("Remove Sam"). A ⋯ trigger that opens a menu gets none,
  like the column and board ⋯ menus: the menu explains itself. A dialog
  that puts focus on its × when it opens shows no hint until the next
  focus or hover. Tooltip sits at z-90, above nested dialogs (the icon
  picker at 60 hid it); no hand-rolled hover labels (the icon picker's
  went, DB33).
- **Segmented control** (2026-12-09): the inset track is claude.ai's — 28px,
  `--fill-field`, 1px inset; its white thumb has no border or drop shadow,
  only a 1px `--border-subtle` ring. The flush variant (mauve-cream thumb)
  is unchanged.
- **Icons:** Phosphor only (`@phosphor-icons/react`; the `ph` icon font for
  DB-stored card icons). Prefer extending the vocabulary already in use.
  One icon language (2026-12-08; enforced by `iconRules.test.js`):
  - **Defaults:** `IconContext.Provider` in `App.jsx` supplies
    `ICON_DEFAULTS` (`{ weight: 'regular', size: 20 }`, `src/constants/icons.js`)
    so a bare icon starts right. Marketing routes get a nested provider with
    `MARKETING_ICON_DEFAULTS` (Phosphor's own: `1em`, regular) because the
    prerender renders without `App`.
  - **Weight:** `regular` everywhere in product UI. `fill` only for an
    active/selected state that already toggles (pin, filter on, current nav)
    and brand marks (workspace `Cube`, sparkle). No `bold`, `duotone` or
    `light` in product UI; marketing illustrations may keep theirs.
  - **Sizes:** 20 (buttons, sidebar rows, header, **menu items and the
    settings nav** — owner pick 2026-12-10, sheet 2 rows 18 + 26), 16 (other
    in-row affordances, chips, `ListRow`), `1em` beside text; display icons 32 or 48. No
    11/12/13/14/18/22/24/28. In-box ticks (checkbox check, tiny remove X)
    are exempt via `data-icon-exempt="tick"`.
  - **Colour:** `--text-primary` by default; `--text-secondary` for meta and
    row-trailing icons; `--text-disabled` only when disabled; meaning colours
    only for meaning (accent, danger, warning, lime success). Never
    `--text-muted` / `--text-faint` as an icon colour. One named exception:
    the icon picker, whose grid, tabs and search glyph are muted until
    hovered or selected, as claude.ai's are (owner's pick, 2026-12-08;
    `data-icon-exempt="picker-muted"`; the assignee search glass shares it).
    An icon inherits its wrapper's colour, so a muted button greys its icon
    too: the sidebar footer's bell and collapse and the dashboard's "New
    board" + were ink-ed 2026-12-09, and `iconRules.test.js` now walks
    wrappers as well as icon tags. An icon picked at runtime
    (`const [ActionIcon] = …`) is never imported by name, so the check also
    treats any JSX name ending in `Icon` as an icon — keep that naming. Two more named exemptions, no visual
    change: `placeholder` (a glyph standing in for a missing avatar — the
    empty assignee, a pending invitee) and `disabled` (the activity log's
    deleted-card chip greys whole).
- **Workspace icons:** `CubeFocus` = all workspaces · outline `Cube` =
  Personal · filled `Cube` in the workspace color = a real workspace.

---

## 6. Feedback — three tiers

Follows claude.ai (measured 2026-12-09; captures in
`docs/design-sheets/claude-design-system.pdf`). claude.ai does not use
colour to signal feedback: its toast, usage banner and error popover are
all neutral surfaces, and red appears only as the ring on an invalid
field. So every tier here is a neutral surface in the body font, and
**meaning lives in the icon's colour alone**: `--text-danger` for failure
and destructive receipts, `--text-warning` for warnings and time, plain
`--text-primary` for everything else.

| Tier | Component | Look |
|---|---|---|
| Transient | `showToast.*` (`src/utils/toast.js`) | `--surface-popover` card, 1px `--border-default`, `--shadow-overlay`, 12px radius, 14px sans, 420px, top-centre. Pick the most specific intent (`delete` not `error`) — it picks the icon and its hue. Never roll your own. |
| Persistent | `InlineNotice` | No fill: 1px `--border-default`, 12px radius, 14px sans in `--text-secondary`, 16px icon tinted by variant. |
| Field | `FieldError` + `Input error` | The input's border turns `--text-danger` and **stays red while focused**, with the red `--focus-halo-danger` (no blue focus border on an invalid field). Under it, a 13px sans line in `--text-danger`, no icon. claude.ai shows the ring only; we keep the line so the reason is readable. When an `Input` turns invalid, and on every submit of its form that leaves it invalid, it wobbles once (`.animate-shake`, `--dur-shake` 400ms; pick 12): claude.ai's shake since 2026-12-14, ±3px then ±2px, tilting ±1° then ±0.5°, held at 102%. |

**Retired 2026-12-09:** the saturated toast fills (lime / copper / red /
amber with an ink border), the mono 12px / 11px feedback type and the
wash-filled notices, along with every `--toast-*` token. The decision
records in `docs/design-mockups/error-style-decisions*.html` are history.

**Deliberate differences from claude.ai:** toasts stay top-centre
(claude.ai's sit top-right, 56px down, 16px in) and the field keeps its
message line.

### The board composer (2026-12-11)

- *Sizing — claude.ai's thread composer (measured live 2026-12-12, owner
  pick "apply it"):* the bar is 44px (8px padding round a 28px field, no
  extra row padding). The controls row under it is 40px with 6px sides and
  no gap above it, so its 24px buttons sit 8px below the bar and 8px above
  the window edge: the board view adds only the safe-area inset below it.
  Row buttons are `Button size="xs"` / `"icon-xs"` (24px, 6px corners,
  13px / 450, 16px icons — the §5 "20 in buttons" rule's one exception,
  as claude.ai draws them); each grows an invisible 2px ring so a finger
  still gets 28px (Tap targets). The smart hint beside them is 13px
  secondary. claude.ai's row is inset 7px; ours is 6 (`--pad-xs`).
- *No column-strip scrollbar (owner, 2026-12-12):* the board's sideways
  column strip hides its scrollbar (`scrollbar-none`); it drew a stray
  line just above the composer. It still scrolls by trackpad, shift +
  wheel, keyboard and touch.
- *Putting it away (owner, 2026-12-12; picked from a sandbox of A/B/C
  and five handle versions):* a 36×4 `--ink-soft` grab bar in a 56×16
  button sits 6px above the bar (`ComposerDock`). It is invisible until
  the pointer is over the dock; it shows on keyboard focus, and it is
  always shown on coarse pointers. Dragging it down more than 40px, or
  clicking it, slides the composer off the bottom (`--dur-drawer` /
  `--ease-drawer`, translate + opacity). When the slide ends, the dock
  leaves the layout and the board gets the room. A 24px handle at the
  bottom edge brings it back by click, a drag up, or ⌘J (which then
  focuses the field). Height is never animated. The choice persists
  (`settingsStore.composerHidden`). claude.ai never hides its composer;
  this is ours, because a board needs vertical room a thread doesn't.
- *Tokens in the bar:* a typed command, date, label or `!priority` is
  blue; an `@`-mentioned card is mauve-cream; a person or section is a
  neutral fill. Each is a `box-shadow` pill with no padding, so the
  highlight mirror's glyphs stay exactly under the textarea's.
- *Card adding without AI — decided (owner, 2026-12-18, from before/after
  images in both themes):* on a card line, a person picked from the `@`
  list assigns the card and a section picked from it is where the card
  goes (the last section wins); only an `@`-mentioned card (or a command,
  a dropped card, a file) makes the line an ask. `!high`, `!medium` /
  `!med` and `!low` set priority (the first one counts). Dates also read
  "in 3 days / 2 weeks / a month", ordinals ("Mar 5th"), day-first
  ("5 March"), "next friday" (that day of next week) and "tmrw" / "tmr";
  times are not read (cards show a day only). In a list, each part keeps
  its own people, section, priority and date. The line under the bar
  names them in order: section, date, "High priority", labels, `@person`
  ("2 new cards" when parts go to different sections); the receipt names
  the section when all went to one.
- *Card marks:* a previewed card gets a dashed ring, a working card a
  solid ring and fades (never an agent card's: §6 Agent sessions), an
  answer card a solid ring. All use `--border-mark` and layer on top of the
  mauve selected fill.
  *Decided (owner, 2026-12-12):* `--border-mark` is focus blue, and every
  mark is 2px, inset 2px — the card focus ring's width and inset
  (`CardVisual` `MARK_CLASSES`). So an answer card and a keyboard-focused
  card look alike, by choice.
- *Receipt:* a run that changed the board ends in `showToast.undoable`,
  the receipt toast with an Undo action.
- */sort and /group without AI — decided (owner, 2026-12-18):* both run
  on the board itself (`tool.local`, `useArrange`), with no "Ask first"
  hold. /sort reorders the chosen section by due date (no date last),
  priority (high first), person (A to Z, unassigned last) or title (A to
  Z, numbers in order); ties keep their order. /group keeps every section
  (owner's pick A over making new sections) and inside each puts cards
  that share a label, person or priority together: groups in the order
  they first appear (priority high, medium, low), cards with none last, a
  card with several labels under its first A to Z. Its Tools hint reads
  "Same label, person or priority together". Positions save as a drag's
  do. The receipt is `showToast.undoable` ("Sorted To do by priority",
  "Grouped cards by label"), whose Undo puts the old order back; nothing
  to change is a `showToast.info` ("To do is already in that order").
- *Drop target — decided (owner, 2026-12-11):* while a card is dragged
  over the bar, the bar drops its composer shadow and shows a dashed
  `--border-mark` outline over a `--label-blue-bg` wash. An approved
  exception, for the composer bar only: §4's "composers never change"
  and "dashed = ghost / empty slot", and §7's "Not adopted: the
  drop-target ring", still hold everywhere else. The outline is 2px, like
  the card marks (owner, 2026-12-12).
- *Command face — decided (owner, 2026-12-11):* a command is blue
  (`--text-accent`) everywhere outside the field. The `CMD_TOKEN` chip in
  the command form, the smart hint and the working line is the field's
  own face (owner, option C, 2026-12-12; was 13px mono in a 24px box):
  15px sans on a 19px line (`text-composer`) plus 2px bottom padding, so
  21px tall with the text 1px high: a lowercase command with descenders
  ("/group") sits optically centred (owner pick, 2026-12-12). 6px side
  padding, 6px radius (`rounded-md`), `--label-blue-bg` fill. The
  `CmdMark` on Tools / slash-panel rows stays mono.
  The `/word` typed in the bar stays in the field's sans 15px, because the
  highlight mirror must share the textarea's metrics to keep its glyphs
  under the caret.
- *Scope and Mode pickers — decided (owner, 2026-12-11):* the bar keeps a
  Scope picker (what Kolumn may change: this board / selected cards / all
  boards) and a Mode picker (Auto / Ask first).
  *Look — decided (owner, 2026-12-12):* Scope, Mode and the selection's
  "N cards" are ghost `sm` Buttons with a 16px `CaretDown` at 60% (the
  `FilterPill` caret), not `FilterPill` itself — claude.ai's own row under
  its composer is plain text with a caret ("Project ⌄ / Opus ⌄"), and
  FilterPill's filled chip would outweigh it.
  *Phone row — decided (owner, 2026-12-12):* under 640px (`useIsMobile`)
  the row can't fit "N cards" beside the Scope picker, so while the board
  has a selection "N cards" takes the Scope picker's place (Scope comes
  back when the selection clears), and Tools is icon-only (named "Tools").
  640px and up is unchanged.
- *Touch selection — decided (owner, 2026-12-12):* on a touch screen
  (`pointer: coarse`, any width) holding a card and lifting it in place
  opens the card menu; while the board has a selection, a tap toggles a
  card instead of opening it.
- *Send and Stop — decided (owner, 2026-12-12):* Send is a ghost ↵
  (`ArrowElbowDownLeft`); it stays quiet until there is a card to add,
  when it becomes the primary +. Stop is primary with a filled square. An
  approved exception to the chat composer's primary ↑ Send, which keeps
  its look.
- *Hint command chip — decided (owner, 2026-12-12):* the smart hint's
  blue `CMD_TOKEN` chip is a button that underlines on hover; pressed, it
  keeps the underline and fills with `--label-blue-bg-active`.
- *Floating lists — decided (owner, 2026-12-12):* the slash and `@` lists
  above the bar are floating menus: `PANEL` is Menu's surface
  (`--surface-popover`, `shadow-[var(--overlay-ring),var(--shadow-overlay)]`,
  14px). The slash list is 380px from the bar's left edge (the Tools
  menu's width); the `@` list is 320px.
- *Command-form blanks* (`BLANK_TOKEN`): the command chip's face
  (`text-composer`, 21px, text 1px high; owner, 2026-12-12 — were 24px /
  14px), so chip and blank line up. Context chips (files, "+N") keep
  `PLAIN_TOKEN`, the 24px row of `CARD_TOKEN`. An unchosen blank rests on `--fill-secondary`,
  hovers to `-hover` and is `-active` while its list is open (the opaque
  raised hover rule).
- *Small dialogs:* the connector notice and Rename card are simple
  dialogs (400px, 14px body); Create a tool, with three fields, is 448px.
- *Deleting a saved tool:* the row's trash turns `--text-danger` on hover;
  deleting shows `showToast.undoable('Deleted /cmd')`, whose Undo puts the
  tool back where it was, and focus moves to the next row.
- *Phone chips:* on phones the context chips stay on one line: the first
  chip plus a +N chip that opens the rest (decided, owner, 2026-12-12).
  Under 640px (`useIsMobile`); the +N chip wears the chips' own look and
  is named "N more cards"; its menu (a sheet on a touch phone) lists the
  rest, each row removing its card or file. 640px and up is unchanged.
- *Touch hints:* keyboard hints (⌘J, ⌘ click, the slash footer) are
  hidden on touch screens (decided, owner, 2026-12-12), read as
  `pointer: coarse`.
- *Tooltips:* every icon-only composer button has a Tooltip naming it, as
  claude.ai's composer does (decided, owner, 2026-12-12): +, @, mic, Send,
  Add card, Stop, voice cancel / keep, Tools when icon-only, a saved
  tool's trash. The text is the button's `aria-label`. `Tooltip` never
  shows from a touch tap and stays down while a popup trigger
  (`aria-haspopup`) has its popup open.
- *Card menu placement:* opened at the pointer, the card menu stays
  on-screen: Popover's portal path flips it above the pointer near the
  bottom, and its x is clamped 6px inside the right edge. It is 288px
  wide, the icon picker's popover width (owner, 2026-12-12, audit W2: at
  260px "Remove from selection" truncated beside its "⌘ click" / "Ctrl
  click" hint; 272px fit "Ctrl click" by under 2px).

### Agent sessions (2026-12-16)

Everything here applies only to a board an agent session keeps
(`boards.agent_session_id` set); every other board renders as before (the
visual baselines pin it). Every surface is watch-only: no Allow, Retry or
Resume. Spec: `docs/superpowers/specs/2026-12-16-agent-card-design.md`; the
looks were picked from images of dev-only comparison pages, deleted once
recorded here.

- *Connecting an agent is a page, not a dialog — decided (owner,
  2026-12-17):* `ConnectAgentSetup` is three numbered steps
  (`SectionTitle` "1. Create a key" / "2. Add Kolumn to your agent" /
  "3. Tell your agent") in a `max-w-xl` column under a secondary intro
  line. Step 1 is a `Field` "Name" + filled `Input` with a `sm` "Create
  key" beside it; once made, a lime `CheckCircle` line and a warn
  `InlineNotice` ("…once you leave this page"). Step 2 is `Tabs` (Claude
  Code / Codex) showing only that tool's `CodeBlock`s; step 3 the
  sentence. Steps 2–3 read as a secondary line until the key exists. The
  empty Agents page *is* this setup (no header button, no Klay — the old
  `blueprint` empty state is gone); with sessions listed, the header's
  "Connect an agent" goes to `/agents/connect`, the same setup under a
  `Breadcrumb` "Agents / Connect an agent". Why a page: a stray click or
  Escape can't throw away a key shown once, and the setup has room to be
  read beside a terminal.
- *Held review items — decided (owner, 2026-12-17, all as proposed):*
  - **Collapsed rail:** the Agents icon wears §2's 8px dot, not a count:
    honey (`--text-warning`, the needs-you colour) with a 2px ring in the
    row's own fill (`--surface-sidebar`, or `--color-mauve-cream` on the
    selected row). The count is in the row's name and tooltip ("Agents, 2
    need you"); the open sidebar keeps its `Badge`. Every collapsed rail
    row now takes its tooltip text as its accessible name.
  - **Agent keys (Settings › Account):** `SessionsList`'s states — two
    `Skeleton` lines while loading, an error `InlineNotice` with a
    secondary "Retry" on failure; "No agent keys yet" only after a load
    that found none.
  - **Agents page, failed load:** with nothing to show, an error
    `InlineNotice` "Couldn’t load your agent sessions." with a secondary
    "Try again" in the `max-w-xl` column — never the setup.
  - **Search on Agents:** the Threads page's search — a ghost `icon-sm`
    `MagnifyingGlass` (mauve-cream while open, `aria-pressed`) before
    "Connect an agent" (`ml-2`), the field under the header, matching
    title, tool and place; no match → `EmptyState` "No matching
    sessions". Not shown while the page is the setup.
  - **Board badge on a phone:** below `sm` the agent badge leaves the
    title row and sits on its own line under the header (`mb-3`), so the
    board name keeps its room; from `sm` up it stays beside the name.

- *Needs-you card — decided (owner, 2026-12-15; confirmed final
  2026-12-17 against B and C on today's card), option A:* the
  card wears the composer-mark ring in honey (`outline-2 -outline-offset-2
  outline-[var(--text-warning)]`, same geometry as `MARK_CLASSES`) and the
  agent's question as a footnote line (`text-footnote
  text-[var(--text-warning)]`, Phosphor `Hand` 16) under the card's chips,
  plus a dismiss X top-right (16px icon in a 24px ghost button, `Tooltip`
  "Dismiss"). Turned down: B, a `--color-honey-wash` band across the top
  (pushes the title down, so the card's height changes as questions come
  and go; muddy olive in dark) and C, a neutral card with a bordered notice
  block (too quiet to spot in a full column). Only A reads at a glance.
- *Needs review — decided (owner, 2026-12-16):* the same ring, line and
  dismiss X with `Eye` in place of `Hand` (`agent_needs_you_kind
  'review'`: the agent finished and wants a look). Used on Done cards,
  which keep their Done look (struck title, lime check). The X clears a
  question, a review ask or a failure alike, in Kolumn only, and logs a
  `dismissed` line in the timeline.
- *Agent card — decided (owner, 2026-12-16, "B2"; replaces the 2026-12-15
  "now doing" line and its `working` mark):* the kanban card's own parts
  with agent meaning, top to bottom, each only when it has a value (no "0
  files", no empty time chip):
  1. **Icon box:** the kind of work (`agent_kind`: code `Code`, bug `Bug`,
     design `PaintBrush`, tests `TestTube`, docs `FileText`, research
     `MagnifyingGlass`, config `Wrench`, deploy `RocketLaunch`); no kind →
     the card's own icon.
  2. **Title, then labels**, always in the outline style (`LABEL_OUTLINE`,
     the `'alt'` label style) whatever the person's label setting. A path
     label (it contains `/` or `.`) is gray and keeps its case as typed; an
     area label is capitalised like every label. A new label's colour comes
     from a stable hash of its text; a colour you change stays.
  3. **Chips** (`CARD_CHIP`, 16px icons), in the order tests, Blocked,
     time, steps (owner's pick, 2026-12-16: "2 failing · 25 min · 2/3"):
     time — To do `Clock` "~10 min",
     Doing `Timer` with the live `mm:ss` (mono, `tabular-nums`) on the live
     card and minutes so far on any other, Done `Timer` time taken; tests —
     lime `CheckCircle` (fill) "12/12", copper `XCircle` (fill) "2
     failing", or a neutral `MinusCircle` "No tests" on a Done card that
     changed files but ran none; `Prohibit` "Blocked", its reason in a
     `Tooltip`; steps = the checklist chip. **No priority or due-date
     chip** (2026-12-16: the time chip takes the due date's place) and **no
     assignee circle** (owner). Chips that don't fit wrap to a second line
     rather than run past the card's edge (design review, owner
     2026-12-17).
  4. **The agent's line** — Doing: the now-doing note, under the chips;
     the description is hidden while it shows (2026-12-16). On the *live*
     card (the session is working, the card is in doing and is the
     session's current card) it plays the ink letter wave, `LetterWave
     tone="agent"` (§7 `.agent-wave`), with the plain text for screen
     readers; on any other card it is a plain `--text-secondary`
     footnote. Done: the outcome ("Found 6 issues: …") in
     `--text-primary`, in the description's slot above the chips.
     Otherwise the description. The chips, the open checklist and the
     agent's lines (the note, what needs you) stack in one block 8px apart
     (`gap-2`), 12px under what sits above it — no negative margin
     (design review, owner 2026-12-17).
  5. **Receipt**, only on a card that changed files (a PR or commit alone
     shows none): a `--border-subtle` hairline, then one mono `text-caption`
     `tabular-nums` line in `--text-secondary`: `Files` "3 files · +120
     −34" (the + in `--accent-lime-text`), `GitPullRequest` "#42",
     `GitCommit` and the 7-character hash. Never more than one line
     (owner's pick, 2026-12-16): each piece (files, lines, PR, commit, in
     that order of importance) is an unbreakable unit in a one-line,
     clipped, wrapping row, so a piece that doesn't fit drops off whole
     from the end. The dialog keeps them all.

  No blue working outline, no 75% fade and no status dot: the composer's
  `working` mark never reaches an agent card (2026-12-16; the agent's own
  state is the card's). Its preview and answer marks still may. The live
  clock ticks once a second even under reduced motion: a changing number
  is not motion.
- *Failed card — decided (owner, 2026-12-16, "S4"):* a 2px ring inset 2px
  in **red** (`--text-danger`, the needs-you ring's geometry), in whatever
  column the card sits, with no line of its own: the reason is in the
  card's accessible name ("failed: …") and in its dialog. **It departs from
  §1's "copper = failure" on purpose:** on an agent card red means
  "stopped, look now". Red wins the ring over honey; a flagged card's
  question line still shows under it. The session's danger words follow
  it (the badge's "Error" and "N failed", the failed card's `XCircle` in
  the session panel's Needs you). Failure *text* stays copper: the failing
  tests chip, and the timeline's failing test runs and "Stopped:" line.
- *Card dialog — decided (owner, 2026-12-16, "DV2"):* a session-board
  card opens the same dialog (`CardDetailPanel`'s shell, header, title and
  property chips). Its description and editable checklist give way to two
  columns (`1fr 224px`, one column under `md`; the steps show as a count in
  the rail, 2026-12-16): **What the agent did** (newest first) and, past a
  `--border-subtle` hairline, a rail of `ListRow` facts — **Details** (Time,
  Tests, Steps, Files count · +/−, Agent) then **Links** (pull request
  number · state, latest commit hash · time). A row with nothing to say is
  left out. The agent's fields are read-only. The title's icon is the
  card's kind icon and the label chips read as on the card (capitalised, a
  path label as written) — owner's pick, 2026-12-16. Above Details, while set, a
  **Status** block gives the card's reasons in the session panel's Status
  pattern (16px icon, w500 body word, footnote secondary reason): "Failed"
  with a red `XCircle`, "Blocked" with `Prohibit` (the spec's "the reason
  shows in the card detail", 2026-12-16; read from the card, not the
  timeline). Design review, owner's picks 2026-12-17: the Status block
  also gives what needs you — "Needs you" with honey `Hand` or "Wants a
  check" with honey `Eye`, the question, and a ghost `sm` **Dismiss**
  (the card face's X); under `md` Status comes **first**, before the
  timeline (the grid places it at the top of the rail from `md`); the
  rail's `ListRow`s hang 8px out (`-mx-2`, as the session panel's) so
  their icons line up with the section titles and Status icons. **Links**
  are `AgentLinks`, shared with the session panel: one line each, "#42 ·
  open" and "a1b2c3d · 12:24"; a link with an `http(s)` address is a row
  that opens it in a new tab, marked by a trailing `ArrowSquareOut`, one
  without stays a plain row.
- *Timeline — `AgentTimeline`, decided (owner, 2026-12-16, "DV2"):* one
  look for the card dialog and the session panel. One line per activity
  row, newest first: the time (mono `text-caption`, `--text-secondary`), a
  16px icon on a 1px `--border-default` connector, and the line in
  `text-body` `--text-primary` (a file name in `INLINE_CODE`). The icon
  carries the meaning colour, the text never does: copper for a failure or
  a failing run, honey for a question or review ask, lime for the outcome
  ("Done · …", 2026-12-16), `--text-secondary` otherwise. In the session
  panel each line ends with its card's title, and a Done line is only
  "Done · <card>" (the dialog keeps the outcome; owner's pick,
  2026-12-16). "Show more" is a ghost
  `Button` `sm`. Design review, owner's picks 2026-12-17: **one glyph per
  action** across the timeline and the activity dialog — a move is
  `ArrowsLeftRight`, a review ask `Eye` and a question `Hand` in both;
  **day headings** as in the activity dialog (mono micro uppercase,
  Today / Yesterday / "Dec 15") once a row isn't from today, none on a
  list that is all today; the first fetch shows three `Skeleton` line
  rows, a failed one an error `InlineNotice` with a secondary `sm` **Try
  again** (never "Nothing yet." for either); in the session panel a
  line's card title is a text button (underline on hover) that opens the
  card.
- *Board header badge — decided (owner, 2026-12-15; states 2026-12-16):*
  `Badge`, text `Tool · State · N need you · N failed` (`1 needs you` for
  one; the counts only when there is something to count; a stopped session
  drops them). The State word is the session's activity: Working, Quiet,
  Needs you (a session waiting on a question; kept over "Waiting",
  2026-12-16), Paused, Error, Done, Stopped. "Error" and "N failed" are
  `--text-danger`, matching the red ring; the rest stays neutral. The badge
  is a button that opens the session panel: hover
  `--fill-secondary-hover`, open = `Badge tone="current"` (mauve-cream).
- *Session panel — decided (owner, 2026-12-16, "SV2"):*
  `AgentSessionPanel`, in the board panel's shell (`PANEL_SHELL`,
  `PANEL_HEADER`, `PANEL_TITLE`, shared with `BoardPanel`); title = the
  session's title. Top to bottom: the status (`PauseCircle` in
  `--text-primary` or a red `WarningCircle`, "Paused · resumes 3:40 pm" in
  `text-body` 500, one `--text-secondary` footnote saying why); the facts as
  `ListRow`s (Tool, Started, Time, Cards done x/y, Files); **Needs you**, a
  `ListRow` per flagged card (failed first with a red `XCircle`, then honey
  `Eye` / `Hand`), each opening the card, its second line the question or
  reason then when it asked or failed ("Use Stripe or keep PayPal? ·
  12:25", from the activity already loaded; too narrow, the question is
  cut and the time kept — `NeedsYouLine`, also in the opened Agents row,
  2026-12-17); **Activity**, the timeline across
  all the session's cards, streaming while the panel is open; **Links**.
  Section headings are `SectionTitle`. Owner's picks, 2026-12-16: a
  session's Time (here and the Agents row's "N min so far") is the time
  since it started — to its end, to now while it works, else to its last
  write — not its cards' times added up; every agent-session clock time
  with am/pm is lowercase ("3:40 pm"; 24-hour `HH:mm` elsewhere).
- *Agents rows — decided (owner, 2026-12-15):* `ChatRow`; title = the
  session's title, detail = `tool · status line · place`. Added
  2026-12-16 with the paused and error states: a paused or errored session
  leads its status with `PauseCircle` / a red `WarningCircle`; paused and
  errored sessions sit with waiting ones under "Needs you". A paused line
  reads "Paused by a usage limit · resumes 3:40 pm" (the reason, "Paused"
  without one), its `PauseCircle` in the line's `--text-secondary`, and
  keeps the pause even when cards also need you (owner's pick,
  2026-12-16; the card shows in the opened row). Too narrow (a phone), the
  reason is cut, never "resumes 3:40 pm" or the place after it (design
  review, owner 2026-12-17).
- *Opened Agents row — decided (owner, 2026-12-16, "SV3"):* a session that
  is waiting, paused, in error or has a failed card (and isn't stopped)
  opens up **by its state, not by a click**, so what needs attention is
  always open; clicking the title still opens the board. The row sits in an
  outline `Card` with the 16px radius (the `ChatRow` hover's): the
  `ChatRow` line, a `Progress` `sm` "2 of 4 cards done", the first card that
  needs you as a `ListRow` (opens it; its time as in the session panel), and "Last: …", the agent's latest
  timeline line with its card, time and minutes so far. Other rows stay one
  line.

---

## 7. Motion

- Durations/easings only from `--dur-*` / `--ease-*` tokens; JS timers mirror
  them in `src/constants/motion.js` — keep the pair in sync. Guarded by the
  `motion` rule (Tokens → Motion).
- **One hover feel.** Every hover / colour transition in `src/components/ui/`
  and `buttonStyles.js` runs `--dur-hover` / `--ease-hover` (claude.ai's
  60ms); moving parts (`Switch` / `SegmentedControl` thumbs, `FilterPill`
  caret) run `--dur-toggle` (150ms, unchanged). Before 2026-12-10 the
  primitives ran 75 (icon buttons), 100 (fields, rows, tabs), 150 (Switch,
  menu items, calendar days) and 60 (`Button`).
- **claude.ai's motion (animation audit, owner "Match all 8", 2026-12-14).**
  Measured live on claude.ai with `document.getAnimations()`. Its scale is
  60 / 120 / 200 / 300 / 450ms with easeOutQuart, snap, an opacity curve
  and an overshoot.
  - **Menus, dropdowns, `Select`, submenus, the label and icon pickers:
    no animation.** They appear and disappear on the frame (claude.ai marks
    click-opened menus `data-instant`). `Popover`'s `motion` defaults to
    `'instant'`; only the marketing nav's hover menu passes `'dropdown'`
    (claude.com's slide). The phone bottom sheet keeps its slide.
  - **Tooltip:** waits 400ms, then 120ms: opacity on `--ease-opacity`
    while it grows 98% → 100% on `--ease-snap`; it leaves the same way
    (`.animate-tooltip-in` / `-out`).
  - **Dialog (`Modal`):** 200ms both ways. The panel fades on
    `--ease-opacity` and grows 98% → 100% on `--ease-out-quart`, no slide;
    the backdrop fades on `--ease-out-quart`. Closing mirrors it.
    A dialog a parent mounts only while something is set
    (`{confirmId && <ConfirmModal …/>}`) would vanish before its close
    plays, so every such dialog goes through `ui/presence.js`:
    `<Presence value={confirmId}>{(id, shown) => <ConfirmModal open={shown} …/>}</Presence>`.
    It keeps the dialog, with the last value, for `MODAL_EXIT_MS`; build
    the dialog's text from the callback's value, not from cleared state
    (owner: "Yes, fix them here", 2026-12-14).
  - **Desktop sidebar collapse / expand: no animation** (the width and the
    page margin change on the frame; `--dur-layout` is gone).
  - **A side panel** (the workspace sidebar) slides in from 24px,
    `--dur-slide-in` 200ms `--ease-out-quart`.
  - **Inline reveal** (the card editor): 4px rise, 120ms `--ease-out-quart`.
  - Greeting and invalid-field wobble: see below and §6.
  - Already equal before the audit: the 60ms hover and focus ring, tabs and
    page changes (instant), skeletons, the spinner, the phone drawer.
  - Not measured yet: toasts, the `Switch` / `SegmentedControl` thumbs,
    hover-revealed row actions.
- Animate only `transform` and `opacity`. (`Button`'s old `box-shadow`
  exception is gone: since 2026-12-10 it transitions colour only, 60ms.)
- **Agent card wave — decided (owner, 2026-12-16, the darker wave):**
  `.agent-wave` (`LetterWave tone="agent"`) is `.btn-wave`'s travelling
  window (the same keyframe timing, 90ms a letter, opacity only) with the
  letters resting at 75% instead of 45%, so an agent card's now-doing line
  stays readable in ink. It plays only on the live card (§6 Agent
  sessions) and is in both reduced-motion lists, where the letters hold
  still at 75%.
- Reduced motion has two triggers (OS setting + Settings → Accessibility).
  Every new animation class goes in **both** selector lists in `index.css`;
  a transition that moves something (`.drawer-motion`, the `Switch`'s
  `.switch-thumb`) goes in the `transition: none` rule beside each list.
  JS animation checks `useReducedMotion()`.
- **Global details** (owner picks, pick sheet 2, 2026-12-10):
  - Skeletons (`Skeleton`, default tone) are invisible for
    `--dur-skeleton-wait` (500ms), so a fast load never flashes grey, then
    breathe 1 → 0.6 → 1 over `--dur-skeleton-breathe` (2s, claude.ai's; was
    Tailwind's pulse to 0.5) — `.animate-skeleton`. The wait is one shared
    clock per load (`ui/skeletonClock.js`, mirrored as `SKELETON_WAIT_MS`):
    skeletons from later loading stages wait only what is left of it, and
    the start survives a stage handoff for `OVERLAY_EXIT_MS`, so a cold
    board load (auth shell → page shell → board) shows its skeleton 500ms
    after the first stage, not never.
  - The dashboard greeting fades in over `--dur-greeting-in` (350ms
    ease-in-out, claude.ai's since 2026-12-14; `.animate-greeting-in`). Too wide for the screen, it wraps before
    the name, and a name too long for its own line truncates, so nothing
    runs off a phone. The chat-message arrival waits for the AI rework.
  - An invalid `Input` shakes (§6).
  - Scroll-edge fades: a board column's list fades its top / bottom 20px
    only while cards sit past that edge (`.scroll-fade` + `data-fade-top` /
    `data-fade-bottom`, stamped by `useScrollEdges`). The mask lifts while
    anything in the list but a text field has keyboard focus (the card's
    sortable wrapper, its open button, any tab stop), so a card in the band
    shows its whole focus ring and the fade holds still while you tab
    (cards have no hover shadow to protect). Text fields are left out: they
    match `:focus-visible` on a click. A pointer drag keeps the fade.
  - The card dialog draws a 1px `--border-default` hairline under its
    header only once the body has scrolled (`useScrollEdges`).
  - Changing counts use `tabular-nums` (column count, card checklist chip,
    Get-started counter, `Progress`).
  - Text is antialiased (`-webkit-font-smoothing: antialiased`, grayscale on
    Firefox/macOS) and the page never rubber-bands
    (`overscroll-behavior-y: none` on `html, body`).
  - Headings (`h1`–`h4`, `.text-hero`, `.text-page-title`) balance; body text
    wraps `pretty` — the `text-wrap-style` longhand, so an inherited nowrap
    survives.
  - Not adopted: `font-synthesis: none` (no Inter italic is loaded — it
    would erase every italic), the drop-target ring, always-on scrollbars.
    Exception — decided (owner, 2026-12-11): the board composer bar's
    dashed drop target (§6 The board composer), that bar only.

---

## 8. Klay

Pixel mascot. Full rules in `docs/klay-bible.md` (its source of truth).
Short version: 12×14 grid shown at 24×28, three-quarter view facing right,
black reserved for eyes, whole-pixel positions only, short reactions with
long pauses. Klay appears only in empty states that carry the product's
story, never on every list, and is never named in marketing copy.

- *Board composer — decided (owner, 2026-12-11):* Klay taps (`tap`,
  `px={1}`) in the board composer bar while a run works, beside the
  `LetterWave` status. An approved exception to "empty states only", for
  that bar only.
- *Two waiting moments — decided (owner, 2026-12-12, audit DB37 / DS27):*
  the Boards page with no board picked plays `pick` (`EmptyState`, px 3:
  Klay faces the sidebar and hops toward it); the reset-password "link
  sent" card plays `sent` (px 2, in place of the envelope icon: he bumps an
  envelope off, a honey tick takes its place). `sent` is the first Klay
  before sign-in, an approved exception like the composer's.
- *Settings → Billing — decided (owner, 2026-12-13, audit DS36):* Klay
  plays your plan's badge (`tier-free` / `tier-pro` / `tier-team`, once,
  px 2) beside the plan row. An approved exception to "empty states only".

---

## 9. Marketing pages

Same system, plus: one h1 per page, no heading-level skips, prose
`max-w-2xl`. Details in the `marketing-page` skill.

**Layout & type (decided 2026-12-07, matches claude.com).** Every section
uses `page-container` — the same box as the nav and footer: max 1440, side
margin `--page-margin` fluid 32 → 64. Sections are separated by
`--section-gap` (fluid 96 → 128, as bottom padding: `pb-(--section-gap)`);
the first section starts `pt-(--hero-top)`. Headings scale with the
viewport, no breakpoint jumps; section h2 is `text-mk-section` (34 → 52). All
are `clamp()` tokens in `@theme`, interpolating between 320 and 1440 wide.
Full-bleed ink bands use `py-(--section-gap) px-(--page-margin)`.
Measurements: `docs/design-reference/claude-com-landing.md` (§6 for the
page types below).

**Everything else (decided 2026-12-07, all claude.com, picked on
`/sandbox/match`):**

- **h1 by page type.** `text-mk-display` (42 → 72) on the landing and index
  pages (blog, customers, features, solutions, templates, tutorials,
  comparisons, support, connectors). `text-mk-title` (38 → 64) on inner pages
  (pricing, a feature, a solution, a comparison, a template, a customer
  story, about, careers, security, status, changelog). `text-mk-article`
  (35 → 52) on blog posts and tutorials. Help articles use `text-hero` (32; owner pick 2026-12-09, was 36).
- **Space above the h1** on every page but the landing: `--hero-top`,
  120 → 156 below the nav. (The landing has its own hero.)
- **Page tops (owner pick 2026-12-12, marketing pass).** Every page but the
  landing opens with `MarketingHero` (`src/components/marketing/`), in one
  of two shapes by page kind. *Centred*: product pages — pricing, features,
  solutions, templates, compare, connectors and their detail pages.
  *Left, one column*: resource and company pages — customers, blog,
  tutorials, support, about, careers, security, status, changelog and their
  detail pages (About and Careers lost their headline-left / copy-right
  split). A left hero's `aside` (Customers' featured card, Changelog's
  links) sits to the right from `lg` and under the copy below it; a centred
  hero's `aside` (the plan grid, a feature demo, a solution's board) sits
  under it. Order: label slot → h1 → lead (`text-mk-lead`, every index page
  has one) → optional mono meta row (wraps) → `Button size="cta"` actions
  (primary, then secondary) → optional mono caption note. Bottom padding
  `--section-gap`. **One h1 weight everywhere: `font-heading font-[425]`**
  (FeaturePage's 300 and the 400 h1s went); the size stays by page type.
- **Eyebrow (owner pick 2026-12-12).** The label above an h1 or h2 is
  `Eyebrow`: JetBrains Mono capitals, `text-caption`, `--text-secondary`,
  `tracking-eyebrow`. Never a bordered chip. Every product index page has
  one (Pricing, Features, Solutions, Templates, Compare, Connectors);
  resource and company pages have none — their h1 or lead names the page.
- **Detail-page breadcrumb (owner pick 2026-12-12).** A detail page's label
  slot is the breadcrumb, "Section / Page", in mono caption with router
  links: `MarketingCrumbs`, which is `ui/Breadcrumb` (now taking `to` for a
  router `Link`) restyled — one implementation. It replaces the detail
  page's eyebrow.
- **Landing page** (picked A/B on the live page): the hero keeps its own
  design (headline, sign-in card, animation) inside `max-w-6xl` with
  `px-(--page-margin)`, so its edge lines up with the logo on phones and
  tablets. Every section below it uses the same system as the inner pages:
  `page-container`, `--section-gap`, `text-mk-section` h2s, `text-mk-lead` intros.
  The demo and FAQ sections are `band`s.
- **Landing, marketing pass (owner picks 2026-12-12).**
  - *Hero copy:* the h1 takes the one marketing h1 weight (`font-[425]`;
    was 400) at `text-mk-display`; the sub-line is `text-mk-lead`. Below
    the hero, sections are `MarketingSection` / `SectionHeading` /
    `FaqSection` (demo band → plans, padded top → FAQ band → footer). The
    landing ends with its FAQ, not `ClosingCta`: the hero's sign-in card is
    its call to action.
  - *Visible before JavaScript:* nothing on the page starts at opacity 0.
    The page-wide JS fade-in went, the page renders while auth resolves
    (no "Loading..." screen; a signed-in visitor is redirected once the
    session is known), and the hero's first caption ships visible in the
    prerendered HTML. Entrance animation only on content that is already
    visible without JS.
  - *Reduced motion* (OS setting or Settings → Accessibility): the hero
    shows one still frame — the finished board under the outro — and runs
    no timers; each demo tile stops on its settled frame; carets
    (`.caret-blink`, `animate-pulse`) and the slider track (`.slide-motion`)
    are in both reduced-motion lists. The hero art is `aria-hidden`.
  - *Autoplay pauses.* The hero storyboard holds while the pointer is over
    it and while it is off-screen (a pausable clock: it resumes where it
    stopped). The use-case cycle holds while the pointer or focus is on
    the examples or the board, while it is off-screen, and under reduced
    motion (it starts paused there); a ghost `Button size="icon-lg"`
    pause / play under the board, with a `Tooltip`, stops or restarts it
    for good. That button sits outside the hover-pause area, so play takes
    effect at once.
  - *Use-case examples are a tablist.* Click, tap or ← → / Home / End
    select one and stop the cycle; hover previews. Selected: mauve-cream
    fill, primary text (the full stop inside the fill); others
    `--text-secondary`, underlined in `--border-default`, primary on hover;
    60ms hover tokens; blue focus ring. The selected example's template
    page is a link under the board ("Moving house template →"), so the
    internal link each example carried survives.
  - *Demo slider tabs* are a tablist too (roving stop, arrows wrap): a
    40px icon tile over an 11px label; selected tile mauve-cream, idle
    tiles `--surface-raised` (`--surface-hover` on hover), labels and icons
    `--text-secondary` → primary; never lime, never 40% opacity. Slides off
    to the side are `inert`. Prev / next are `Button` secondary `icon-md`.
  - *Sign-in card:* Continue with Google is `Button` secondary (`lg`, with
    the card's 44px / `rounded-auth` / 17px overrides, like its other
    buttons); "Change" is a ghost `Button sm`; Privacy Policy a router
    `Link`; the card is `w-full max-w-md`, so it fits a 375 column.
  - *Mock cards:* the hero's and the demo tiles' own Kolumn cards stay
    mocks, not `CardVisual` — their titles stream in word by word or
    shimmer, which the real card can't do — but take its glyph sizes (16)
    and `--shadow-raised`. The imitated apps' chrome (chat, email,
    transcript headers) keeps those apps' 14px glyphs: illustration.
  - *Landing illustration timings (owner pick 2026-12-12): art, not UI.*
    The hero storyboard (`STORYBOARD` beats, cursor and camera moves, card
    pops and drags, the word reveals, the outro), the demo tiles' 50ms
    clock and their timelines, the caret blink (1s steps), the audio-bar
    phases and the email highlight's 30ms follow are art: they keep their
    own numbers and stay allow-listed (`LANDING_MOTION` in
    `designSystemAllowList.js` points here). UI motion on the landing —
    tabs, buttons, links, hovers, the slider track — runs on tokens.
- **Example boards** (landing use cases, solution pages) keep the app's
  290px column and wrap by the width the columns actually need — landing:
  stacked → 2 per row at 760 → 3 at 1096; solutions: 1 → 2 per row at
  690 → 4 at 1336. Work a new board's switch points out from columns ×
  290 + gaps + padding + `--page-margin`; a stock breakpoint overflowed
  both of these.
- **Running text.** Lead under a heading `text-mk-lead` (20/32); section and
  card copy `text-mk-copy` (17/27); 15/24 stays for small print. Column / card
  titles `text-heading` (20; was 19, owner pick 2026-12-09) in the heading font.
- **Articles** (`src/components/marketing/articleStyles.js`, shared by
  `Prose` and `ArticleMarkdown`): body 20/28 (`text-heading`'s own line; pick 45, 2026-12-10, was 20/32), h2 `text-hero` 32/40 at every width
  (was 28 phone / 36; owner pick 2026-12-09) with 32 margin above (pick 46, was 34) and 18 below, h3 24/32, list items 10 apart, link
  underline offset 3, 640 column. Blocks sit 20px apart (`ARTICLE.flow`,
  gap-5); the h2 / h3 small negative bottom margins are that gap's
  compensation, kept on purpose.
- **One article scale (owner pick 2026-12-12, marketing pass).** Blog posts,
  tutorials, support articles, customer stories and legal documents all use
  `ARTICLE` on the 640 column inside `page-container` (support articles were
  15px on an 812 column; legal docs 16px with their own container — both
  went). Fenced code is `CodeBlock` (with its language), inline code
  `INLINE_CODE`. The pull quote stays: 2px `--border-default` rule, 20px
  italic `--text-secondary`, 24px above and below.
- **One article header (owner pick 2026-12-12, marketing pass).**
  `ArticleLayout` (`MarketingHero` with `column="article"`, left): breadcrumb
  ("Blog / Post", "Legal / Terms of service") → h1 by type (`text-mk-article`
  blog / tutorial / legal, `text-mk-title` customer story, `text-hero` help
  article) → lead → mono meta row (tag, read time, tier, category, updated
  date — whichever exist) → body 48px below, header and body on one left
  edge. A customer story's board and setup facts are the layout's
  full-width `figure` between the two. No header CTA (the closing band
  carries it), no tinted header band, no blog glyph. Then `RelatedSection`
  and `ClosingCta`; support articles' related list became content cards.
  Legal documents end with their questions line instead of a closing band —
  a legal document isn't selling. A slug with no content shows
  `MarketingNotFound`.
- **Tags and meta chips** are `MK_TAG`: 6px, 24px tall, mono 11px, 1px
  `--border-default`, `--text-secondary`; 16px icons inside (tutorial read
  time and tier were pills, owner pick 2026-12-12).
- **Filtered lists** (Blog, Changelog): an empty filter shows `EmptyState`
  (funnel icon, no Klay) with a "Show all" button — `FilteredEmpty`
  (2026-12-12).
- **Company and resource sections** (2026-12-12): About, Careers, Security,
  Status, Support, Customers and Changelog sit on `MarketingSection` /
  `SectionHeading` (left) — the `py-16` + hairline sections went. Security's
  at-a-glance and compliance facts are small tiles (16px, `p-4`), its
  controls content cards. Support's topic cards are content cards that jump
  to that topic's article list; article rows are 48px tall hairline rows
  (title darkens on hover, 16px caret), no negative margins. Tutorial
  topic groups sit 64px apart inside one section. Status ends with a
  closing band ("Visit support").
- **Cards.** Content cards 24px corners, `p-6 sm:p-8`. Small tiles 16px,
  `p-4`. One content-card look on every index page (owner pick 2026-12-12,
  marketing pass): `ContentCard` / `CONTENT_CARD` — 1px `--border-default`,
  `--surface-card`; only a card that is a link hovers, to `--surface-raised`
  on `--dur-hover-long`, with a trailing "label →" (Connectors' source cards
  are not links: no hover). The divider-grid tiles on Solutions and Compare
  became content cards. Card titles `font-heading font-[425] text-heading`
  everywhere, company pages and `TemplateTile` included; card copy
  `text-mk-copy` (small tiles keep their small print). Feature and closing-CTA panels 32px from `md`, `p-8 md:p-16`. Plan
  cards scale like claude.com's: radius 16.5 → 24, padding 24 → 32
  (`--plan-card-radius` / `--plan-card-pad`), 32px titles. The in-app plan
  picker uses claude.ai's plan card instead — see "Plan picker and Pro
  checkout" in §4.
- **Card grids fill their row.** Columns are `1fr` — never a fixed-width
  card with empty space beside it — and the count per row steps with the
  width: plans 1 → 2 (660) → 3 (1024), with an odd last card centred at
  column width; content grids 1 → 2 (`sm`) → 3 or 4 (`lg`). A "related"
  grid takes its column classes from `relatedGridCols(count)` so a short
  list never leaves an empty column.
- **Shared marketing pieces** (2026-12-08): story cards (`StoryCard`) are
  content cards — 24px, 20px body. Picture cards (`PostCard`, `StoryCard`,
  `TutorialCard`, the Customers featured card) are `MEDIA_CARD`: the
  content-card shell, the picture flush, text at `p-6 sm:p-8`, and the same
  `--surface-raised` hover; the `--ink` edge hover and the tutorial lift went
  (owner pick 2026-12-12). Template tiles (`TemplateTile`) are small tiles — 16px, `p-4`,
  outline focus. Tags (`ScenarioTag`, changelog tags, template column
  chips) are 6px, not pills; the Scenario tag's text on the lime wash is
  `--accent-lime-text` (AA). `PostCard`'s blog tag is 6px too (2026-12-08;
  was a pill). The Customers featured card's "Read the scenario" is a
  decorative span inside the card link (a real button can't nest in a
  link), drawn as a 28px soft-fill chip: 14px / 450, `--fill-secondary`,
  no border (2026-12-08, owner's pick over dropping it as claude.com does).
  Marketing pages stay light whatever the app
  theme, and take the new neutrals (2026-12-08): `--color-cream` /
  `--color-cream-dark` now equal `--surface-raised` / `--surface-hover`
  (`#F1F0EE` / `#EBEAE8`), so what were cream bands are warm grey.
- **Calls to action:** `Button size="cta"` — 40px, 17px w500 text, 24px
  sides. Every hero, plan card and closing band uses it.
- **Page endings (owner pick 2026-12-12, marketing pass).** Every marketing
  page but the landing ends with `ClosingCta`: a full-bleed `band`
  (`--surface-raised`), centred, `py-(--section-gap)`, h2 `text-mk-section`,
  one `text-mk-lead` line, a primary `Button size="cta"` and an optional
  secondary one. It replaced Features' ink band (and its hand-rolled
  inverse link), the outlined closing panels (Solutions, Compare), the
  raised and sidebar-tinted strips, Pricing's reassurance strip, Templates'
  "Don't see yours?" card and Support's "Didn't find it?" row.
- **Detail-page endings (owner pick 2026-12-12).** A detail page ends FAQ
  (band) → `RelatedSection` → `ClosingCta`. `RelatedSection`: h2
  `text-page-title` in the heading face, left, then a `gap-6` grid from
  `relatedGridCols(count)`; nothing renders when nothing is related.
  Feature pages show the other feature; solutions the rest of their group;
  comparisons the other two; templates "More like this".
- **Shared section pieces (2026-12-12).** `MarketingSection` (page
  container, `pb-(--section-gap)`; `band`; `padTop` for the section after a
  band; anchors land under the nav with `scroll-mt-(--mk-nav-h)`),
  `SectionHeading` (optional eyebrow, h2 `text-mk-section`, lead
  `text-mk-lead`, centred or left), `FaqSection`, `PlanRow` / `PlanList`
  (one 14rem plan-name column; 18rem went), `MarketingAction` (a `{ label,
  to | href }` CTA as a `Button`). Never redefine `SECTION` / `H2` in a page.
- **Pricing table:** cells 14px with 16px padding (12px, 16×8 on a phone);
  column headers 15px bold.
- **FAQ** (`FaqItem`): 32px row padding (28 phone), 19px heading-font
  question, 17px answer, 0.5px divider, plus ↔ minus. The list is a 640px
  column with no gap between rows. Plus / minus are regular weight (owner
  pick 2026-12-12; was light) in `--text-secondary`, darkening to
  `--text-primary` on row hover — the quieter of the two hovers, as on
  claude.com.
- **Compare table icons** (owner pick 2026-12-12): 16px, a filled check in
  `--text-primary`, a regular minus in `--text-secondary`, each
  `role="img"` with its label.
- **Nav bar padding:** 16px top/bottom on a phone (pick 46, 2026-12-10, was 18), 24px from `sm`; the bar is 68 / 84 / 88px (from 640 / 1104). `--mk-nav-h` mirrors it (Tokens); the sheet, scrim and sticky headers sit at `top-(--mk-nav-h)`. Change the padding and the token together.
- **Nav dropdown:** `Popover`'s own surface — `--overlay-ring` +
  `--shadow-overlay`, no outline (owner pick 2026-12-12, marketing pass;
  the 1px border went), 12px corners, a 12px muted group title; it opens on
  hover, click, Enter / Space or ↓, never on focus alone, the other links dim while one is hovered (`.nav-menu-dim`),
  slides down 8px on open (`.nav-menu-panel`).
- **Nav buttons (owner pick 2026-12-12, marketing pass).** Sign in /
  Get started / Open Kolumn are `Button` — secondary / primary — at
  `size="nav"`: 36px, 16px sides, 15px w500, 8px corners (the bar's height
  is its padding plus this, so not the 40px `cta`); 44px tall in the phone
  sheet. They take the primitive's fills, pressed step, focus ring and
  60ms hover; the hand-rolled page-surface + 1px-ring secondary went. Nav
  links hover on `--dur-hover-long`, menu rows on `--dur-hover`, the caret
  on `--dur-toggle`.
- **Footer (owner pick 2026-12-12, marketing pass).** One footer on every
  marketing page, the landing included: the ink footer (the landing's
  light-tone variant and `MarketingFooter`'s `tone` prop went). Links sit
  on 30px tap rows (`py-1.5`); group headings use `tracking-eyebrow`.
- **Nav breakpoints** (`nav-desktop:` / `nav-tablet:`, Tokens): full bar from 1104. From 834 to 1104 the links hide,
  Sign in / Get started stay, and the menu is a 480px sheet from the right
  over a light ink scrim. Under 834 it is a full-width sheet: fold-open
  sections (plus / minus regular weight), buttons pinned at the bottom. Bar and sheet use
  `--page-margin`, so the logo lines up with the content. The sheet fades
  down and its rows rise in one after another; claude.com uses a clip-path
  wipe, which §7's transform/opacity rule rules out.
- **Tinted bands:** the `band` utility puts a section on `--surface-raised`,
  full-bleed, without a wrapper. Used for the FAQ on pages that end with
  one, and the landing's demo and FAQ sections, so long pages alternate.
  A band section pads both ends (`py-(--section-gap)`), and so does the
  section right after it. Two bands never touch (owner pick 2026-12-12): an
  FAQ that comes straight before the closing band (Pricing, Templates,
  Connectors) sits on the page surface instead.

---

- **Chat mocks match the real chat** (2026-12-09): any marketing surface that
  shows a sent chat message uses `USER_BUBBLE` from
  `src/constants/chatStyles.js` (right-aligned mauve-wash bubble, 4px
  bottom-right tail) — the same constant `ChatMessage` uses — and shows the
  reply as `ASSISTANT_TEXT`, no bubble. Pill examples are commands, not chat,
  and keep the mono box. Guarded by `chatBubble.test.js`.

## 10. How design decisions get made

- Show options live (a dev-only `/sandbox/*` page or an in-app toggle), in
  both themes, and pick by eye. Delete the comparison page once decided.
- A decision isn't done until it's recorded here.
- The rules that matter most get a test (e.g. the no-lime-button test in
  `PricingPage.test.jsx`). Prose-only rules drift.

---

## 11. Known debt (fix, don't copy)

- `docs/design-mockups/*.html` are archived decision records and still name
  IBM Plex Mono / SF Mono; they are history, not guidance.
- **Drift sweep, 2026-12-09** (`docs/design-sheets/kolumn-design-system.pdf`
  lists every finding). Fixed: Avatar `xs` shows one initial at 11px; the
  share dialog's 28px circle and BoardPreview's labels are 11px (both left
  the guard's allow-list); the flush SegmentedControl lost its light-only
  shadow; file chips and inline chat code are 6px; landing plan CTAs are
  `Button size="cta"`; the marketing nav dropdown uses `--overlay-ring` +
  `--shadow-overlay`; the landing cursor reads `--color-lime-dark`;
  HeroAnimation names `var(--font-heading)` (the inline-font guard now
  catches Clash Grotesk too). **Allowed, not drift:** the landing demo
  tiles draw *other* apps (an email client, a notes app), so their whites,
  greys and Google-blue avatar are illustration colours, not Kolumn tokens.
  Kolumn's own landing art — the hero animation's cursor, composer, lifted
  card, browser stage, outro scrim and CTA, the demo tiles, sign-up card,
  hero frame and the feature page's command box — is on tokens since owner
  pick 4 (2026-12-10): soft shadows → `--shadow-raised`, lifted / CTA →
  `--shadow-overlay`, stage → `--shadow-dialog`, composer →
  `--chat-input-shadow`, scrim → mauve-cream 65%.
  **Still open:**
  - **Guards read literals only.** A style object built by spread or by a
    function (`style={{ ...base, fontSize }}`, `style={makeStyle()}`) is not
    scanned, so a raw value can hide there. Likewise a framer-motion
    `duration` that starts with an identifier (`isClick ? 0.32 : 1.05`)
    passes `motion-js`, and `motion-js` reads only a literal
    `transition={{ … }}` object or a `transition: { … }` key: a
    conditional (`transition={cond ? { … } : undefined}`) or a named one
    (`transition={t}`) is not read. No static check is planned; review by
    hand.
  - **Allow-listed, not fixed** (guard holes closed 2026-12-10): 79
    `leading-*` overrides of a role in 46 files (`leading-override`; the
    24 that only restated the role's own line height went 2026-12-10, so
    each left is a real override), the dashboard greeting's inline `gap` /
    `fontWeight`, and `index.css`'s selection colours, subtle-scrollbar
    timing and radius (its thumb is on `--scrollbar-thumb` / `-hover`
    since 2026-12-12, owner), ghost / slide / stagger timings and phone touch sizes (`css`). Each
    entry says why; clear them as their surfaces are touched.
  - **Landing motion** is settled (2026-12-12, marketing pass): its UI
    motion is on tokens, and what stays allow-listed (`LandingPage`,
    `HeroAnimation`, the caret blink in `index.css`) is illustration timing
    by owner pick — §9 "Landing illustration timings". The rest of the
    motion outside `ui/` is
    on named tokens since 2026-12-10 (Tokens → Motion).
  - **The composer's voice waveform is art, like the landing's audio
    bars** (`composer/VoiceInput.jsx`, 2026-12-12): its per-bar heights,
    durations and delays stay in the `style` object (they are computed
    per bar, so the guard's literal scan doesn't see them). Not a
    pattern for UI motion.
  - **Px breakpoints sort before Tailwind's rem ones.** `nav-tablet` /
    `nav-desktop` are declared in px (834 / 1104), Tailwind's `sm` … `2xl`
    in rem, and Tailwind v4 emits the px media queries first. So on the
    same property a later `sm:` / `md:` / `lg:` beats `nav-desktop:` even
    above 1104px (`nav-desktop:px-8 lg:px-4` stays `px-4`). Rule: a
    property a `nav-*:` variant sets takes only `nav-*:` variants (plus
    the unprefixed base); never mix them with `sm:` … `2xl:` on it. The
    other fix, declaring the two in rem (52.125rem / 69rem), is open.
  - **Portalled `Menu.Sub` limits** (no product caller yet): it sits at
    z-50 on `body`, so inside a deliberately nested modal (z-60+) it would
    sit under that modal (Popover's `portal` mode has the same limit); and
    Tab from inside it closes the whole menu back to the trigger rather
    than stepping to the parent's next row.
- **Deferred review items** (small, not blockers; each is self-contained):
  - Chat inline `<code>` (`MarkdownRenderer`) keeps its own classes, not
    `INLINE_CODE`; fix with the AI rework.
  - Allow-list entries are keyed by file + value, so a move within a file
    is invisible (count-exact limits the risk).
  - The type-role codemod's collapse regex is generic; one-off, don't reuse.
  - `Select`: no `aria-labelledby`, typeahead, scroll-into-view of the
    active option or portal (no product caller yet).
  - Handler spread order in `Select` / `Checkbox` / `Switch`; `Checkbox` /
    `Switch` are controlled-only (undocumented); `Textarea autoGrow` does
    not re-measure on a width change.
  - Menus (T6b): no submenu safe-triangle; focus loss on hover-close;
    double Escape; `SUBMENU_HOVER_MS` has no sync list; untested paths.
  - `ScrollToLatest`'s outline-only ring picks up the fallback halo; the overlay fades use
    `ease-out` / `ease-in` keywords in index.css, not `--ease-*`.
  - `useScrollEdges` does not re-measure when the scroller's children grow.
  - Shake on an asynchronously cleared error (T8a #3); skeleton pop
    0 → 1 (T8a #4); Android pull-to-refresh is off
    (`overscroll-behavior-y: none`).
  - Checkbox-menu labels moved 4px in Task 8a without an owner sheet.
  - Some intermediate branch commits are not test-green (bisect with care;
    say so in the merge commit).
  - Legal h1 1.1 → 1.2 and hero caption 1.05 → 1.08 line heights changed
    with the type roles (owner told).
  - `Switch` hover does not reach its label text (`group` on the label).
  - `CodeBlock`: empty language header; a `mt-px` icon offset.
  - `/sandbox/system`: its theme toggle persists the theme; tests hard-code
    `toHaveLength(10)`, check Block presence only, and keep identity class
    maps.
  - `scripts/visual.mjs`: SIGINT / SIGTERM can orphan its vite; it trusts a
    foreign server on 5184; stdout is not drained; stale `-actual` /
    `-diff` PNGs stay; a diff under budget is still written; the theme is
    clicked before the freeze stylesheet. The full-page capture repeats
    the catalog's top below its real end (the baseline is 12,979px for
    about 8,190px of page), so that band is compared twice.
  - Top-level menus have no type-ahead.
  - `Popover`'s `keyboardOpen` is also set by Enter / Space bubbling from a
    portalled `Menu.Sub`, so a mouse-opened menu can take keyboard focus.
  - framer-motion transitions behind a conditional or a variable are not
    read by `motion-js` (see "Guards read literals only").
  - Surface-named motion tokens in `ui/` (`--dur-modal-*`,
    `--dur-editor-in`, `--dur-greeting-in`, `--dur-skeleton-*`) should be
    renamed to kinds when next touched.
  - `npm run og` must run from the main checkout: in a worktree the font
    requests 403 and the script (correctly) stops.
  - **Final review of `feat/design-debt` (2026-12-10), triaged as debt:**
    - Sidebar sort / show `FilterPill` (`Sidebar.jsx`): choosing "Sort by"
      / "Show" from the keyboard unmounts the focused row, so focus falls
      to `<body>` and ↑ ↓ stop until the pill is reopened. Fix:
      `focusFirstRow` after the pane switch. Predates the branch, but menus
      now promise arrow keys.
    - ↓ on the trigger of an already-open (mouse-opened) menu does nothing
      (`Popover.jsx` `onAnchorKeyDown`); APG says it focuses the first row.
    - The custom breakpoints emit inert `.container` steps;
      `breakpoints.test.js` misses `@media (width >= …)` literals (so they
      escape the breakpoint ban); `redundantLeading.test.js` hard-codes
      `--spacing` as 4px.
    - Three classes Task 4 removed as dead were author intent: the phone
      header's 32px buttons, the filter panels' 160px width and the
      assignee picker's 224px width. Offer them to the owner as picks.
    - `tailwind-merge` was copied into the parent checkout's
      `node_modules` by hand; run `npm ci` there after the merge.

### Closed by the design-system foundation (2026-12-09 → 12-10)

Each is now enforced by a guard, so it cannot come back unnoticed:

- Raw text sizes and Tailwind's default scale → type roles (`typeRoles.test.js`).
- Free-form corners → the radius scale (`radiusScale.test.js`).
- Free-form `h/min-h/size-[…]`, `leading-[…]`, `p/m/gap-[…]`, off-scale
  fractional steps, `font-[N]` outside the weight set, raw durations and
  easings, raw colours, inline `lineHeight` / colour, native textarea /
  select / checkbox (`designSystemGuards.test.js`; the leftovers are
  counted in `designSystemAllowList.js`, each with a reason). Since the
  2026-12-10 design-debt pass also: `leading-*` overrides of a role,
  literal spacing / weight / timing in style objects, framer-motion
  timings and `src/**/*.css` outside the token blocks (same allow-list).
- `cn()`'s scale lists drifting from `@theme` (a new `--text-*` role or
  `--radius-*` step cn doesn't know breaks every primitive's className
  merge) → `cnThemeSync.test.js` pins them, both directions, across every
  `@theme` block.
- Hand-rolled form controls, rows, tiles, tabs, meters, breadcrumbs, code
  blocks → the `ui/` primitives (Task 6 / 6b).
- Scattered backdrops → `--overlay-backdrop`; scattered widths → `--sidebar-w`
  and `--mk-nav-h`; skeleton flashes → one shared wait clock.
- "Compare by eye" → `/sandbox/system` and `npm run visual` (screenshot diff
  of both themes).

### Parity audit 2026-12-09

The whole-app comparison against claude.ai (`docs/design-sheets/parity/`,
pick sheets `pick-1.png` / `pick-2.png`). Of the ten visible differences:

- **Changed:** default `Input` (28px filled), secondary loses its sand edge,
  solid-button hover steps the fill, keyboard focus is the flush 1px ring +
  halo, tooltip (13px, shadow, no arrow, `shortcut` slot), segmented inset
  track (28px faint, ringed thumb), default `Button` 28px.
- **Kept, owner's call — don't re-propose:** grey menu highlight (not
  claude.ai's blue); the ⌘K search dialog's elevation and filled key caps;
  empty states keep their heading and primary button.
- **Follow-up sweep:** marketing `size="md"` buttons moved to
  `size="marketing"` (they had shrunk to 28px); the marketing nav's primary
  takes the fill hover; template tiles and the workspace header icon take
  the flush focus ring. The board card keeps its inset ring (scroll clip).
- **Filled field re-confirmed** after a whole-app comparison against the old
  36px white bordered field (`fields-compare.png`): in-app fields stay
  filled; only the pre-sign-in pages are bordered.
