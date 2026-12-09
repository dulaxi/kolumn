# Claude palette, Kolumn warmth — design

Date: 2026-12-08 · Branch: off `development` · Owner decisions in **bold**.

## Why

Icons and text across the app read "greyed out" and inconsistent. The owner
wants Kolumn to match claude.ai's colour system. Measured live on
2026-12-08 (signed in, `cds` system), claude.ai:

- has dropped warm cream and is pure neutral;
- keeps surfaces **opaque** and makes text, borders and hovers
  **translucent** ink (black/white at fixed alphas);
- has one secondary grey (its `text-muted` equals `text-secondary`) and a
  35% disabled tone;
- draws icons at 20px with a 1.25px stroke in the **primary** text colour.

Kolumn today has three solid greys (secondary, muted, faint) chosen per
component; most row icons use `--text-muted` (#73716C), which is what reads
greyed out.

The comparison page is `docs/design-mockups/claude-palette-compare.html`
(served by the dev server at `/docs/design-mockups/…`). Accent alternatives
were shown in `accent-alternatives.html`; **the owner kept blue**.

## Goals

- Kolumn's colour roles follow Claude's structure: opaque surfaces,
  translucent text, borders and fills, one secondary grey, a disabled tone.
- **Flavour: Claude structure, Kolumn warmth.** Translucent layers are built
  from Kolumn's warm ink (`27 27 24` light, `240 237 232` dark), on a
  barely-warm page.
- **Selected stays mauve-cream** (`--color-mauve-cream`); everything else in
  fills and controls follows Claude.
- **Accent stays blue** for links and the focus ring.
- Then one icon language: weight, sizes and colours as below.

## Non-goals and anti-goals

- No change to brand accents: lime (success/logo), copper (failure), honey
  (warning), mauve (Klay, selected). Klay art is frozen.
- No change to label colours (`--label-*`), toast fills, avatar colours.
- Not touching the parked AI/chat surfaces (`src/components/chat/`,
  `ChatPage`, `ChatListPage`, `QuickAddBar.jsx`, `src/lib/{aiClient,
  pillAgentLoop,toolExecutor}.js`) beyond what a token value change does
  to them automatically.
- Anti-goal: content showing through a surface. Opaque roles stay opaque.
- Anti-goal: a focused element that looks selected. Focus is blue,
  selected is mauve-cream; they must never converge.

## Approaches considered

- **A. Change values only** in `index.css`. Fastest; breaks wherever
  `--surface-raised` / `--surface-hover` are used as opaque surfaces if they
  turn translucent.
- **B. Adopt Claude's token names** and migrate ~1,000 uses. Cleanest;
  biggest churn and review.
- **C. Hybrid — chosen by the owner.** Change values where a Kolumn token
  already does Claude's job; keep `--surface-raised`/`--surface-hover`
  opaque (warm-blended equivalents); add Claude's translucent fill tokens
  and move only hover / field / secondary-button / placeholder call sites
  onto them.

## The palette (exact values)

Translucent values use the warm ink base. "Blend" = the alpha flattened onto
that theme's page, for roles that must stay opaque.

| Role | Token | Light | Dark |
|---|---|---|---|
| Page | `--surface-page`, `--surface-board` | `#FCFBF9` | `#1C1B19` |
| Sidebar | `--surface-sidebar` | `#F7F5F2` | `#22211F` |
| Panel / card | `--surface-card` | `#FFFFFF` | `#22211F` |
| Popover (new) | `--surface-popover` | `#FFFFFF` | `#33322F` |
| Raised tile (opaque) | `--surface-raised` | `#F1F0EE` (5% blend) | `#292825` (6% blend) |
| Hover (opaque, legacy) | `--surface-hover` | `#EBEAE8` (7.5% blend) | `#2C2B28` (7.5% blend) |
| Text primary | `--text-primary` | `rgba(27,27,24,.92)` | `rgba(240,237,232,.93)` |
| Text secondary | `--text-secondary` | `rgba(27,27,24,.62)` | `rgba(240,237,232,.60)` |
| Text muted | `--text-muted` | = secondary | = secondary |
| Placeholder / faint | `--text-faint` | `rgba(27,27,24,.54)` | `rgba(240,237,232,.455)` |
| Disabled (new) | `--text-disabled` | `rgba(27,27,24,.35)` | `rgba(240,237,232,.35)` |
| Hairline | `--border-subtle` | `rgba(27,27,24,.08)` | `rgba(240,237,232,.06)` |
| Line | `--border-default`, `--color-sand` | `rgba(27,27,24,.12)` | `rgba(240,237,232,.12)` |
| Strong | `--color-mist` | `rgba(27,27,24,.20)` | `rgba(240,237,232,.20)` |
| Ghost hover (new) | `--fill-ghost-hover` | `rgba(27,27,24,.05)` | `rgba(240,237,232,.075)` |
| Field (new) | `--fill-field` | `rgba(27,27,24,.05)` | `rgba(240,237,232,.05)` |
| Secondary btn (new) | `--fill-secondary` / `-hover` | `.06` / `.085` | `.12` / `.18` |
| Selected | `--color-mauve-cream` | `#F0E8EB` (unchanged) | `#2E2832` (unchanged) |
| Primary button | `--btn-primary-bg` / `-text` | `#1B1B18` / `#FFFFFF` | `#EDEAE5` / `#1C1B19` |
| Tooltip | `--tooltip-bg` / `-fg` (new) | `#1B1B18` / `#FFFFFF` | `#33322F` / text-primary |
| Accent text (new) | `--text-accent` | `#1757AC` | `#6AABF1` |
| Accent fill / focus (new) | `--fill-accent` | `#257DE0` | `#257DE0` |
| Focus ring | `--border-focus` | `#257DE0` | `#257DE0` |
| Danger text / fill | `--text-danger` (new) / `--color-red` | `#A42528` / `#C83839` | `#F49090` / `#DC3C3D` |
| Warning text (new) | `--text-warning` | `#895902` | `#E49C06` |

`--label-blue-text` stays as a label colour; the upsell accent moves to
`--text-accent`. Focus ring = 2px `--fill-accent` plus a soft halo
(`0 0 6px 1px` accent at 12%), as claude.ai does.

## How (approach C)

1. Change token values above in `src/index.css` (both theme blocks). Add the
   new tokens. Keep every existing token name so nothing breaks.
2. Move call sites onto the new fills where the role is a hover, field,
   secondary-button or placeholder (≈100 places: `hover:bg-[var(--surface-
   hover)]`, filled inputs, secondary buttons, placeholders).
   `Button`/`Input`/`Menu` primitives first; most call sites inherit.
3. Upsell/link blue moves from `--label-blue-text` to `--text-accent`.
4. Danger text/fills move to `--text-danger` / new red values.
5. Icon pass (below).
6. DESIGN.md: rewrite §1 Color and §4 Borders to this system; record the
   decisions (Claude structure + Kolumn warmth, mauve-cream selected, blue
   accent and focus). Update the "Kolumn keeps its own palette" rule: brand
   accents stay Kolumn's; neutrals now follow Claude.

## Icon rules

- **Weight:** `regular` everywhere in product UI. `fill` only for an
  active/selected state that already toggles (pin, filter on, current nav)
  and for brand marks (workspace `Cube`, sparkle). Remove `bold`,
  `duotone`, `light` from product UI. Marketing illustrations may keep
  theirs.
- **Sizes:** 20 (buttons, sidebar rows, header), 16 (in-row affordances,
  menu items, chips), `1em` beside text. Display icons (empty states, plan
  cards) 32 or 48. No 11/12/13/14/18/22/24/28.
- **Colours:** default `--text-primary`; `--text-secondary` for meta and
  row-trailing icons; `--text-disabled` only when disabled; meaning colours
  only for meaning (accent, danger, warning, lime success). Never
  `--text-muted`/`--text-faint` as an icon colour.
- Set an `IconContext` default (`weight="regular"`, `size={20}`) so new
  icons start right.

## Constraints

- Tokens only, no hex in components. Every token defined in both themes.
- Marketing pages (always light) inherit the new light neutrals; check them.
- Contrast: body text ≥ 4.5:1 on its surface; icons/UI ≥ 3:1 (translucent
  values above meet this on every opaque surface in the table).
- Toasts must stay pixel-identical (they use their own `--toast-*`).

## Verification

- `npm run lint`, `npm run test`, `npm run build`.
- Before/after screenshots of every main surface, light and dark, paired
  side by side (the owner reviews before merge): dashboard, board (phone,
  tablet, laptop), card detail, settings, workspace, plans, onboarding,
  search, notifications, menus/popovers, landing, pricing.

## Settled after the builder check

- **Focus is blue everywhere** (owner: "rest is claude"): every primitive's
  focus state (Input border, Modal, icon-button outlines, `:focus-visible`)
  moves from ink to `--fill-accent`. Ink stays "affirmative" for primary
  buttons only; DESIGN.md is updated to say so.
- *(builder's call)* Text tokens used as **fills, borders, dots or
  backgrounds** (about 20 places) move onto a new opaque `--ink` /
  `--ink-soft` pair (light `#1B1B18`/`#5C5C57`, dark `#E8E5E0`/`#B0ADA7`),
  so translucency never stacks or shows through colour.
- *(builder's call)* `--color-sand`/`--color-mist` uses as **borders** take
  the translucent values; uses as **fills** move to `--surface-raised`.
- Toasts are already decoupled: `--toast-*` are their own hex values, so
  changing `--color-red` can't touch them. Labels and avatars are separate
  too.
- *(builder's call)* If a dark placeholder/faint value fails its contrast
  check, raise the alpha until it passes and note the value; no stop needed.
  Placeholder text is held to 3:1, body text to 4.5:1.
- **Marketing pages move to the new neutrals** (owner, after seeing the
  landing page before/after): `--color-cream`/`--color-cream-dark` take the
  `--surface-raised`/`--surface-hover` values (`#F1F0EE`/`#EBEAE8`); no
  separate marketing palette.
- **Before/after screenshots are in scope**: capture a baseline from
  `development` before the first change, then the same shots after, paired.

## Left to the builder

- Which `--text-faint` uses are really "disabled" (→ `--text-disabled`)
  versus hints (stay faint).
- The exact list of hover/field/secondary call sites.
- Whether `--surface-lifted` needs a new value or retires.
