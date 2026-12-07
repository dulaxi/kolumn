# Kolumn design system

**This file is the single source of truth for how Kolumn looks.** CLAUDE.md,
the skills, `.design-sync/conventions.md` and code comments point here — if
any of them disagree with this file, this file wins and the other one is the
bug. Token *values* live in `src/index.css`; this file says what they mean and
when to use them.

Last reconciled: 2026-12-07.

---

## 0. The reference: claude.ai

Kolumn follows **claude.ai's design system for structure** — radius, sizing,
spacing rhythm, component shapes, restraint — and keeps **its own identity**
for everything brand: palette, typefaces, mascot. Translate claude.ai into
Kolumn tokens; never copy its colors, serif or logo.

Workflow when matching a claude.ai surface:
1. Measure the real thing (computed styles in a browser, or pasted DOM/CSS).
2. Map each value onto the scales below. If it doesn't fit a scale, the
   scale needs a new step — add it here first, then use it.
3. Compare live in the app, both themes. Trust the eye over measurement math
   for sub-pixel alignment (screenshot and check the bitmap).

Measured from claude.ai (2026-12-06, its `cds` system): radius tokens
sm 8px / base 8px / lg 10px; 28–32px controls → 8px; 40px buttons and
inputs → 10px; plan cards → 24px; auth card → 32px.

Measured from claude.com, the marketing site (2026-12-07): full sheet in
[docs/design-reference/claude-com-landing.md](docs/design-reference/claude-com-landing.md).
It is a different system from the claude.ai app. Where the two disagree, a
decision below says which one Kolumn follows (buttons follow claude.com).

---

## 1. Color

**Rule: never write a hex code in a component. Always `var(--token)`.**
Every token has a light and a dark value in `src/index.css`.

### Surfaces, text, borders
| Token | Use |
|---|---|
| `--surface-page` | App background |
| `--surface-card` | Cards, panels, inputs' resting fill |
| `--surface-raised` | Chips, code, secondary fills |
| `--surface-lifted` | A step above page without a card's contrast |
| `--surface-hover` | Hover rows |
| `--surface-sidebar` | Sidebar |
| `--text-primary / secondary / muted / faint` | Four emphasis steps; all AA on page in both themes except `faint` (decorative only) |
| `--border-default` | Every 1px border |
| `--border-subtle` | Dividers inside a surface |
| `--border-focus` | Input focus (ink in light, near-white in dark) |

### Meaning colors — hue = meaning, never swap them
| Color | Token(s) | Means | Never |
|---|---|---|---|
| **Ink** | `--btn-primary-bg` | Every affirmative action: create, save, submit, retry | — |
| **Red** | `--color-red` | Destructive intent: delete, remove, leave (buttons, menu items, confirms, hover) | errors |
| **Copper** | `--color-copper`, `--notice-error-text` | Failure: something went wrong | destructive buttons |
| **Honey** | `--color-honey`, `--notice-warn-text` | Warning / time: overdue, offline | — |
| **Lime** | `--accent-lime*`, `--accent-lime-text` | Success and positive state: success toasts, badges, checkmarks | **any button or link fill** |
| **Mauve-cream** | `--color-mauve-cream` | Selected / current — "you are here": active nav row, open card, filter pills, segmented thumb, the "Current" session badge | — |
| **Mauve-wash** | `--color-mauve-wash` | Current value inside a dense grid (icon picker) | — |
| **Blue** | `--label-blue-text` | Upsell and completion accents | general links |

There is exactly one warning yellow (honey). There is no amber.

### Labels
Eight pairs: `--label-{red,orange,yellow,green,blue,purple,pink,gray}-{bg,text}`
(plus `-light` variants). Use the `LABEL_BG` / `LABEL_BG_QUIET` /
`PRIORITY_DOT` class strings in `src/utils/formatting.js` — don't hand-code.

### Avatars
`--profile-1…12` with matching `-fg`. Assigned by hash in `Avatar`.

---

## 2. Typography

| Token | Face | Use |
|---|---|---|
| `--font-sans` | **Inter Variable** | All body and UI text |
| `--font-heading` | **Clash Grotesk 425** | Page titles; every h1/h2 on marketing pages |
| `--font-logo` | **Clash Grotesk 300** | The "Kolumn" wordmark, pre-auth display |
| `--font-mono` | **JetBrains Mono** (400/500/600) | Small system chrome: toasts, notices, badges, counters, IDs, code, eyebrows |

- JetBrains Mono is the **only** mono face. IBM Plex Mono was removed
  2026-12-06; SF Mono before that. Anything mono reads `var(--font-mono)` —
  never name the family inline.
- Readability beats character for body text. Personality lives in the
  headings, the mono chrome and the palette — not the body face. Test any
  typeface change at dense 13px UI first.
- Common UI sizes: 11px (micro / eyebrow), 12px (mono chrome, captions),
  13px (default UI), 14–15px (body, chat).
- Copy voice: sentence case, no exclamation marks, short declaratives.

---

## 3. Radius — the scale

Radius grows with the size of the thing (claude.ai's rule). Use the named
Tailwind class in the middle column.

| px | Class | Use |
|---|---|---|
| **6** | `rounded-md` | Chips, badges, tags, segmented-control thumb |
| **8** | `rounded-lg` | **Every `Button` size** (28 / 36 / 40px, icon buttons too); inputs, menu items |
| **10** | `rounded-[10px]` | Floating overlays: popover, dropdown, toast, inline notice |
| **12** | `rounded-xl` | Panels, modals, tiles, nav dropdown panel |
| **16** | `rounded-2xl` | Kanban card surfaces (`Card`, `AICardSkeleton`, `InlineCardEditor`, `CardDetailPanel`) — deliberate, don't "fix". Marketing: small tiles (connectors, comparison facts) and plan cards on a phone |
| **20** | `rounded-[20px]` | AI composers: chat input, expanded QuickAdd pill |
| **24** | `rounded-3xl` | Plan / upsell cards; every marketing content card (feature, story, post, tutorial, support) — matches claude.com |
| **32** | `rounded-[2rem]` | Marketing feature panels and closing CTA panels (from `md`), landing hero illustration frames |

Named exceptions (allowed, don't spread):
- Chat bubble: `rounded-[18px]` with a `rounded-br-[4px]` tail.
- Collapsed QuickAdd pill: `rounded-[14px]`.
- Landing hero illustration frames: 24px / 28px.
- Landing sign-in card: 44px fields and buttons at `rounded-[0.6rem]` inside
  the 32px card — mirrors claude.com's own auth card (§0).
- Checkboxes 4px; micro marks (audio bars, inline highlights) 1–3px.

Anything else is drift.

---

## 4. Borders, shadows, overlays

- **Borders:** always 1px, `--border-default`.
- **Shadows:** minimal. One default: `--shadow-raised`
  (`0 4px 24px rgba(27,27,24,0.10)`). Composers use `--chat-input-shadow*`.
- **Modals:** dimmed ink overlay `rgba(27,27,24,0.45)`, **no backdrop blur**.
- **Input focus:** 1px ink border. No lime ring, no glow. Hover bumps the
  border sand → mist.

---

## 5. Components — reuse, never hand-roll

`src/components/ui/`: `Button`, `Input`, `Modal`, `Popover`, `Menu`,
`Tooltip`, `Skeleton`, `SegmentedControl`, `Avatar`, `InlineNotice`,
`FieldError`, `EmptyState`, `NotFoundState`.

- **Buttons:** `primary` (ink) · `secondary` · `ghost` · `destructive` (red).
  No lime variant — it was removed and must not come back.
  Decided 2026-12-07 (claude.com structure, `/sandbox/buttons` comparison):
  - **Sizes:** sm 28 · md 36 · lg/xl 40px tall (xl = lg with 16px text);
    icon buttons the same squares. All 8px radius.
  - **Hover:** solid fills (primary, destructive) never change colour — they
    grow a 2px ring of their own colour (`box-shadow: 0 0 0 2px`).
    Secondary draws its border as a 1px `--color-sand` ring; on hover it
    steps out to a 1px page-colour gap + 1px `--color-mist`. Ghost keeps a
    `--color-cream` fill hover.
  - **Press:** `scale(0.985)`.
  - **Keyboard focus:** a real `outline`, 2px solid `--border-focus` (ink in
    light, near-white in dark), offset 4px. Never a lime ring; never a
    box-shadow ring (those vanish in forced-colors mode).
- **Tooltips** replace `title=` attributes.
- **Icons:** Phosphor only (`@phosphor-icons/react`; the `ph` icon font for
  DB-stored card icons). Prefer extending the vocabulary already in use.
- **Workspace icons:** `CubeFocus` = all workspaces · outline `Cube` =
  Personal · filled `Cube` in the workspace color = a real workspace.

---

## 6. Feedback — three tiers

| Tier | Component | When |
|---|---|---|
| Transient | `showToast.*` (`src/utils/toast.js`) | Something just happened. Top-center, 420px, 10px radius, 1px ink border, mono 12px. Pick the most specific intent (`delete` not `error`, `restore` not `success`). Never roll your own. |
| Persistent | `InlineNotice` | An error/warning that stays on screen. Wash fill, mono 12px, 10px radius. |
| Field | `FieldError` | One input's validation line. Mono 11px, no box. |

---

## 7. Motion

- Durations/easings only from `--dur-*` / `--ease-*` tokens; JS timers mirror
  them in `src/constants/motion.js` — keep the pair in sync.
- Animate only `transform` and `opacity`. One named exception: `Button`'s
  hover ring transitions `box-shadow` (200ms) — don't spread it.
- Reduced motion has two triggers (OS setting + Settings → Accessibility).
  Every new animation class goes in **both** selector lists in `index.css`;
  JS animation checks `useReducedMotion()`.

---

## 8. Klay

Pixel mascot. Full rules in `docs/klay-bible.md` (its source of truth).
Short version: 12×14 grid shown at 24×28, three-quarter view facing right,
black reserved for eyes, whole-pixel positions only, short reactions with
long pauses. Klay appears only in empty states that carry the product's
story, never on every list, and is never named in marketing copy.

---

## 9. Marketing pages

Same system, plus: one h1 per page, no heading-level skips, prose
`max-w-2xl`. Details in the `marketing-page` skill.

**Layout & type (decided 2026-12-07, matches claude.com).** Every section
uses `page-container` — the same box as the nav and footer: max 1440, side
margin `--page-margin` fluid 32 → 64. Sections are separated by
`--section-gap` (fluid 96 → 128, as bottom padding: `pb-(--section-gap)`);
the first section starts `pt-(--hero-top)`. Headings scale with the
viewport, no breakpoint jumps; section h2 is `text-section` (34 → 52). All
are `clamp()` tokens in `@theme`, interpolating between 320 and 1440 wide.
Full-bleed ink bands use `py-(--section-gap) px-(--page-margin)`.
Measurements: `docs/design-reference/claude-com-landing.md` (§6 for the
page types below).

**Everything else (decided 2026-12-07, all claude.com, picked on
`/sandbox/match`):**

- **h1 by page type.** `text-display` (42 → 72) on the landing and index
  pages (blog, customers, features, solutions, templates, tutorials,
  comparisons, support, connectors). `text-title` (38 → 64) on inner pages
  (pricing, a feature, a solution, a comparison, a template, a customer
  story, about, careers, security, status, changelog). `text-article`
  (35 → 52) on blog posts and tutorials. Help articles keep their fixed 36.
- **Space above the h1** on every page but the landing: `--hero-top`,
  120 → 156 below the nav. (The landing has its own hero.)
- **Landing page** (picked A/B on the live page): the hero keeps its own
  design (headline, sign-in card, animation) inside `max-w-6xl` with
  `px-(--page-margin)`, so its edge lines up with the logo on phones and
  tablets. Every section below it uses the same system as the inner pages:
  `page-container`, `--section-gap`, `text-section` h2s, `text-lead` intros.
  The demo and FAQ sections are `band`s.
- **Example boards** (landing use cases, solution pages) keep the app's
  290px column and wrap by the width the columns actually need — landing:
  stacked → 2 per row at 760 → 3 at 1096; solutions: 1 → 2 per row at
  690 → 4 at 1336. Work a new board's switch points out from columns ×
  290 + gaps + padding + `--page-margin`; a stock breakpoint overflowed
  both of these.
- **Running text.** Lead under a heading `text-lead` (20/32); section and
  card copy `text-copy` (17/27); 15/24 stays for small print. Column / card
  titles `text-[19px]` in the heading font.
- **Articles** (`src/components/marketing/articleStyles.js`, shared by
  `Prose` and the tutorial markdown map): body 20/32 (19 on a phone), h2 36
  (28 phone) with 54 above and 18 below, h3 24, list items 10 apart, link
  underline offset 3, 640 column.
- **Cards.** Content cards 24px corners, `p-6 sm:p-8`. Small tiles 16px,
  `p-4`. Feature and closing-CTA panels 32px from `md`, `p-8 md:p-16`. Plan
  cards scale like claude.com's: radius 16.5 → 24, padding 24 → 32
  (`--plan-card-radius` / `--plan-card-pad`), 32px titles. The in-app plan
  picker keeps the product's 12px card.
- **Card grids fill their row.** Columns are `1fr` — never a fixed-width
  card with empty space beside it — and the count per row steps with the
  width: plans 1 → 2 (660) → 3 (1024), with an odd last card centred at
  column width; content grids 1 → 2 (`sm`) → 3 or 4 (`lg`). A "related"
  grid takes its column classes from `relatedGridCols(count)` so a short
  list never leaves an empty column.
- **Calls to action:** `Button size="cta"` — 40px, 17px w500 text, 24px
  sides. Every hero, plan card and closing band uses it.
- **Pricing table:** cells 14px with 16px padding (12px, 16×8 on a phone);
  column headers 15px bold.
- **FAQ** (`FaqItem`): 32px row padding (28 phone), 19px heading-font
  question, 17px answer, 0.5px divider, plus ↔ minus. The list is a 640px
  column with no gap between rows.
- **Nav dropdown:** shadow `0 4px 24px rgba(27,27,24,0.05)`, a 12px muted
  group title, the other links dim while one is hovered (`.nav-menu-dim`),
  slides down 8px on open (`.nav-menu-panel`).
- **Nav breakpoints:** full bar from 1104. From 834 to 1104 the links hide,
  Sign in / Get started stay, and the menu is a 480px sheet from the right
  over a light ink scrim. Under 834 it is a full-width sheet: fold-open
  sections, buttons pinned at the bottom. Bar and sheet use
  `--page-margin`, so the logo lines up with the content. The sheet fades
  down and its rows rise in one after another; claude.com uses a clip-path
  wipe, which §7's transform/opacity rule rules out.
- **Tinted bands:** the `band` utility puts a section on `--surface-raised`,
  full-bleed, without a wrapper. Used for the FAQ on pages that end with
  one, and the landing's demo and FAQ sections, so long pages alternate.
  A band section pads both ends (`py-(--section-gap)`), and so does the
  section right after it.

---

## 10. How design decisions get made

- Show options live (a dev-only `/sandbox/*` page or an in-app toggle), in
  both themes, and pick by eye. Delete the comparison page once decided.
- A decision isn't done until it's recorded here.
- The rules that matter most get a test (e.g. the no-lime-button test in
  `PricingPage.test.jsx`). Prose-only rules drift.

---

## 11. Known debt (fix, don't copy)

- `src/utils/toast.js` hard-codes hex fills and the ink border instead of
  tokens.
- `docs/design-mockups/*.html` are archived decision records and still name
  IBM Plex Mono / SF Mono; they are history, not guidance.
