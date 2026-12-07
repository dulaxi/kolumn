# Kolumn design system

**This file is the single source of truth for how Kolumn looks.** CLAUDE.md,
the skills, `.design-sync/conventions.md` and code comments point here — if
any of them disagree with this file, this file wins and the other one is the
bug. Token *values* live in `src/index.css`; this file says what they mean and
when to use them.

Last reconciled: 2026-12-06.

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
| **8** | `rounded-lg` | Controls under 40px tall: buttons sm/md, inputs, menu items |
| **10** | `rounded-[10px]` | Controls 40px+ tall (Button lg/xl/icon-lg); floating overlays: popover, dropdown, toast, inline notice |
| **12** | `rounded-xl` | Panels, modals, tiles, marketing cards |
| **16** | `rounded-2xl` | Kanban card surfaces only (`Card`, `AICardSkeleton`, `InlineCardEditor`, `CardDetailPanel`) — deliberate, don't "fix" |
| **20** | `rounded-[20px]` | AI composers: chat input, expanded QuickAdd pill |
| **24** | `rounded-3xl` | Plan / upsell cards (Upgrade to Pro, onboarding plan grid) — matches claude.ai's plan cards |

Named exceptions (allowed, don't spread):
- Chat bubble: `rounded-[18px]` with a `rounded-br-[4px]` tail.
- Collapsed QuickAdd pill: `rounded-[14px]`.
- Landing hero illustration frames: 24px / 28px.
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
- Animate only `transform` and `opacity`.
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

Same system, plus: one h1 per page, no heading-level skips, sections
`max-w-6xl px-6 sm:px-10 py-20`, prose `max-w-2xl`. Marketing cards are 12px
(the 16px kanban exception doesn't apply). Details in the `marketing-page`
skill.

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
- `Button`'s keyboard focus ring is lime-dark — conflicts with "no lime
  ring"; should become ink like inputs.
- `docs/design-mockups/*.html` are archived decision records and still name
  IBM Plex Mono / SF Mono; they are history, not guidance.
