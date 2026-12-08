# claude.com landing page — measured design sheet

Measured 2026-12-07 from the live, logged-out `https://claude.com/` in the
built-in browser. Every value comes from the page's own stylesheets (CSS
custom properties, `@media` rules, `:hover`/`:focus` rules, `@keyframes`) or
from `getComputedStyle` on rendered elements. Screenshots were used only to
check layout by eye.

> **This is reference, not rules.** Kolumn's rules live in
> [DESIGN.md](../../DESIGN.md). This sheet records what claude.com does so we
> can decide what to adopt. Their colours, serif, sans and logo are theirs:
> per DESIGN.md §0 we translate *structure* into Kolumn tokens and keep our
> own palette and typefaces.
>
> **Different system from claude.ai.** DESIGN.md §0's numbers were measured
> from the claude.ai *app* (`cds` tokens). claude.com is the *marketing site*
> (CSS-module components plus `--sp-*`, `--br-*`, `--theme-*` tokens). They
> share a palette and radius instinct but not every value: for example, a
> 40px button is 10px radius in the app and 8px here.

Page sections, top to bottom: **nav → hero (sign-in card) → plans → FAQ → footer**.
Document height at 1440px wide: 4182px.

---

## 1. Tokens

### 1.1 Neutral ramp (warm grey)

21 steps; every surface, text and border colour resolves to one of these.

| Step | Hex | Step | Hex | Step | Hex |
|---|---|---|---|---|---|
| 000 | `#ffffff` | 350 | `#c2c0b6` | 700 | `#3d3d3a` |
| 050 | `#faf9f5` | 400 | `#b0aea5` | 750 | `#30302e` |
| 100 | `#f5f4ed` | 450 | `#9c9a92` | 800 | `#262624` |
| 150 | `#f0eee6` | 500 | `#87867f` | 850 | `#1f1e1d` |
| 200 | `#e8e6dc` | 550 | `#73726c` | 900 | `#1a1918` |
| 250 | `#dedcd1` | 600 | `#5e5d59` | 950 | `#141413` |
| 300 | `#d1cfc5` | 650 | `#4d4c48` | 1000 | `#000000` |

Brand and accents: clay `#d97757`, clay-dark `#c46849` (also the **focus
colour**), clay-hover `#c6613f` (brand button fill), error `#bf4d43`, switch-on
`#2c84db`, plus illustration tints: cactus `#bcd1ca`, mineral `#629987`, peach
`#ebc9b7`, heather `#cbcadb`, plum `#827dbd`, sky `#6a9bcc`.

### 1.2 Section themes

Colour comes from **section-level themes**, not from a global light/dark
switch. Each section carries a class (`theme-main`, `theme-accent`,
`theme-neutral`, `theme-dark`) that sets about 50 semantic `--theme-*`
variables. A `prefers-color-scheme: dark` block then redefines main, accent
and neutral. The footer is always `theme-dark`, so it stays dark in light mode.

Semantic roles for `theme-main` (page sections), light → dark:

| Role | Light | Dark |
|---|---|---|
| background-primary (page) | 050 | 950 |
| background-secondary | 100 | 900 |
| background-tertiary (hover fills) | 150 | 800 |
| background-overlay (menus) | 000 | 900 |
| foreground-primary | 950 | 050 |
| foreground-secondary | 750 | 400 |
| foreground-tertiary | 600 | 500 |
| border-primary | 400 | 600 |
| border-secondary | 300 | 700 |
| border-tertiary | 200 | 750 |
| button-primary bg / fg | 950 / 050 | 050 / 950 |
| button-secondary bg / fg | 200 / 650 | 750 / 050 |
| button-tertiary bg / fg | 200 / 600 | 800 / 050 |
| input bg / placeholder | 000 / 600 | 800 / 500 |
| tab track / selected | 150 / 000 | 850 / page |

`whiteSurface` (plan cards): light bg 000, border 150. Dark bg 850, border 750,
secondary text 350, tertiary text 450.
`theme-accent` (mobile menu sheet): light bg 000. Dark bg 850.

**Pattern:** text uses three emphasis steps (primary, secondary, tertiary) and
borders three strengths. Hover fills one step darker (light) or lighter
(dark), always via background-tertiary.

### 1.3 Type

Three families: a sans (body/UI), a serif (display and headings) and a mono
(declared, not used on this page). **Base body size is 15px.**

Every heading size is fluid:
`clamp(min, min + Δ·(100vw − 20rem)/1120, max)`, which interpolates linearly
from 320px to 1440px wide.

| Token | Min → max (px) | Line height | Used for |
|---|---|---|---|
| display-1 | 42 → 72 | 1.1 | hero h1 (serif, w400, measured 56) |
| display-2 | 36 → 64 | 1.1 | — |
| headline-1 | 34 → 52 | 1.2 | section h2 (serif w500) |
| headline-2 | 30 → 44 | 1.2 | — |
| headline-3 | 28 → 36 | 1.3 | — |
| headline-4 | 23 → 32 | 1.1 | plan names (serif w500) |
| headline-5 | 20 → 25 | 1.2 | — |
| headline-6 | 16 → 19 | 1.2 | FAQ questions (serif w500) |
| body-large-1 | 22 → 24 | 1.6 | price "$0" (sans w600) |
| body-large-2 | 20 → 23 | 1.5 | — |
| body-1 | 19 → 20 | 1.6 | — |
| body-2 | 17 | 1.6 | sign-in buttons, plan subtitle, FAQ answers, mobile menu sections |
| body-3 | 15 | 1.6 | nav links, menu items, feature lists, buttons md |
| caption | 12, +0.1px tracking | 1.6 | eyebrows, footer links, tabs, small buttons |
| micro | 10 | 1.6 | — |

- Line-height tokens: tight 1, tighter 1.1, snug 1.2, normal 1.3, relaxed 1.5,
  loose 1.6, looser 1.7.
- Weights: 300, 400, 500, 600, 700, plus **480** for some button labels.
- Headings use `text-wrap: balance`.
- Measure tokens (`ch` widths): narrow 20, headline 30, title 45, body 60,
  wide 70, prose 80.

### 1.4 Spacing

Named in px: `--sp-2 4 6 8 12 16 20 24 32 40 48 56 64 80 96 128 200`.
Gaps: xs 16, sm 24, md 32, lg 48. Section spacing: sm 32, md 64, main 96,
lg 128, page-top 192.

Steps actually seen on components: 4, 6, 8, 12, 16, 20, 24, 28 (sign-in card,
off-scale), 32, 48, 64, 96, 104, 128.

### 1.5 Radius

Tokens: `--br-2 4 6 8 12 16 24 32 48 64`.

| px | Where |
|---|---|
| 4 | "New" chip, dropdown feature image |
| 8 | **every button** (small 28, medium 36, large 40), dropdown links, icon button |
| 9.6 (0.6rem) | sign-in card buttons (44 tall), a one-off |
| 12 | dropdown panel, tab pill, text input wrapper, locale picker |
| 16 | tab track, hero video |
| 24 | plan cards (desktop) |
| 32 | sign-in card |

Card radius **scales down with the viewport**: plan cards are 24 → 21 → 19.2
→ 16.5 from desktop to phone.

### 1.6 Borders, shadows, focus

- Border widths: xs **0.5px**, sm 1px, md 1.5px, lg 2px.
- **0.5px** borders on the sign-in card, its buttons and FAQ rows (hairline on
  2× screens). Everything else is 1px.
- Shadows are very faint:
  - sm `0 2px 8px #0000000a`, md `0 4px 20px #0000000a`, lg `0 4px 16px #0000001a`
  - menu panel `0 4px 24px rgba(0,0,0,.05)`
  - sign-in card: four stacked layers, each 1–1.6% black
  - featured plan card: `0 4px 20px rgba(98,158,218,.16)` (blue glow) plus a sky/20% border
- Tertiary and medium buttons draw their 1px border with `box-shadow: 0 0 0 1px`,
  not `border`, so hover can grow the ring without shifting layout.
- **Focus:** `outline: 2px solid clay-dark; outline-offset: 4px` on buttons
  (2px offset on sign-in buttons). FAQ triggers use a foreground-primary
  outline. Inputs: border to border-primary; on keyboard focus also a 1px
  clay outline at offset 2.

### 1.7 Motion

Easings defined: out-expo `(.19,1,.22,1)`, out-quart `(.165,.84,.44,1)`,
out-cubic, out-power2 `(.25,1,.5,1)`, in-out-power3 `(.645,.045,.355,1)`,
in-out-expo, in-out-quart, in-quart.

| What | Duration | Easing |
|---|---|---|
| Nav link colour | .5s | out-expo |
| Nav caret rotate | .75s | out-expo |
| Button colour / bg / ring | .1s / .2s | ease-in-out |
| Dropdown open (fade + 8px drop) | .2s | default |
| Dropdown link hover bg | .25s | ease |
| Sign-in primary hover/press | .15s | `(.165,.85,.45,1)` |
| Tab indicator slide | .25s | `(.4,0,.2,1)` |
| FAQ expand (`grid-template-rows` 0fr→1fr + fade) | .4s | out-quart |
| FAQ plus to minus | .25s | out-quart |
| Mobile menu open (clip-path wipe down) / close | .8s / .4s | in-out-power3 |
| Mobile menu items | fade up 20px, staggered | — |
| Hero video reveal | .8s | out-power2 |

`prefers-reduced-motion: reduce` disables the menu animations and the hover
transforms.

---

## 2. Layout

### 2.1 Container

- Max width **1440** (90rem).
- Side margin is fluid, `clamp(32px, …, 64px)`: 64 / 52 / 45 / 34 at
  1440 / 1024 / 768 / 390.
- Content widths: 1312 / 920 / 678 / 322.
- Width tokens: main 1440, medium 1192, small 960, narrow 660 (the FAQ column).

### 2.2 Breakpoints (from `@media`, em → px)

380 · 479 · 567 · 663 · 767 · **834** (menu becomes a side sheet) · 992 ·
1049 · **1104** (full desktop nav) · **1200** · 1359 · 1440 · 1600.
A `(hover: hover) and (pointer: fine)` query gates the hover-only effects.

The three that change this page's structure, each confirmed by measuring one
pixel either side:

| Width | Change |
|---|---|
| ≥ 1200 | Hero becomes two columns with the video (519 + 519 at 1201) |
| ≥ 1104 | Full desktop nav links appear; menu toggle goes |
| ≥ 834 | Nav CTAs ("Contact sales", "Try Claude") appear; mobile menu becomes a right side sheet |

### 2.3 Section rhythm

| Section | 1440 | 1024 | 768 | 390 |
|---|---|---|---|---|
| Hero padding-top | 104 | 92 | 92 | 92 |
| Plans padding | 128 / 64 | 112 / 48 | 96 / 32 | 96 / 32 |
| FAQ padding | 128 | 112 | 96 | 96 |
| Footer padding | 96 | 84 | 77 | 66 |

---

## 3. Components

### 3.1 Nav bar

- 84 tall on desktop, 72 at ≤1104. Transparent over the hero, `theme-main`.
- Layout: logo left (wordmark 120×26), right group with `gap 16`.
- **Dropdown triggers** (×5) and the Login link: 15/24 w400, padding
  `8 8 8 12`, `gap 4` to a 16px caret. Colour foreground-secondary; hover or
  open → foreground-primary. The caret turns 180° when open.
- **CTAs**, `gap 12`, both medium buttons (36 tall, padding 8 16, radius 8, 15/15 w500):
  - "Contact sales": tertiary, page fill with a 1px ring
  - "Try Claude": primary, solid ink
- **1104–834:** links hide, both CTAs stay, a menu toggle appears.
- **<834:** toggle only.

### 3.2 Dropdown panel (desktop)

- Panel: background-overlay, 1px border-tertiary, radius 12, shadow
  `0 4 24 /.05`. Sits 8px under the trigger (4 offset + 4 margin).
- Closed state: opacity 0, `translateY(-8px)`, hidden. Opens over .2s.
- 842 wide. Three columns of about 256 each: two link columns and a feature
  column.
- Column title: caption 12/19.2, foreground-tertiary, padding `10.5 12 8`.
- Link: 15/24, padding 8 12, radius 8, hover bg background-tertiary. When one
  link is hovered, its siblings dim to foreground-tertiary (`:has()`).
- Link with a submenu: chevron at the right, `justify-content: space-between`.
- Feature card: padding 12, radius 8, `gap 12`. Image radius 4. Title 15/18
  w600, description caption in tertiary.
- Footer bar: 1px top border, padding 12 24, `space-between`. A text link on
  the left, two small tertiary buttons on the right (28 tall, padding 4 12,
  radius 8, 12/12 w500, `gap 8`).

### 3.3 Mobile menu (<1104)

- Toggle: 24px icon, 12px padding (48px hit area), two-line icon that morphs
  over .3s.
- Sheet:
  - full screen on phone
  - from 834px: a 480px (30rem) right sheet with a 1px left border and
    shadow `0 4 20 /.04`
  - `theme-accent` (white in light mode)
- Opens with a clip-path wipe from top to bottom (.8s); items fade up with a
  stagger. The scroll area has a fade mask at top and bottom and a hidden
  scrollbar.
- Section rows: 17/27.2, padding-bottom 24, a 16px +/− icon drawn with 1px
  lines. Rows are separated by 1px border-tertiary with padding-top 24.
- Inside a section:
  - group title: caption, mb 8
  - items: 15/24, padding 8 0
  - full-width tertiary buttons: 36 tall, stacked with gap 8
- Pinned footer: "Contact sales" and "Try Claude" in two equal columns, 40 tall.

### 3.4 Hero

- Desktop grid: two columns of 632, `gap 48`, vertically centred. Text
  column on the left; video on the right (632×765, radius 16).
- **≤1200:** single centred column, video dropped.
- **Phone:** the "Download desktop app" row is hidden.
- Text column: flex column, `gap 32`, centred.
- h1: display-1 serif, w400, balanced. 56/64.4 on desktop, 51.2/58.8 on phone.
- Subhead: serif 18/24.7 (16/22 on phone), `margin-top: -16`, which pulls it
  closer to the h1 than the 32px column gap.

### 3.5 Sign-in card

- 448 wide (fills the column on phone, 322), padding 28, **radius 32**.
- 0.5px border-secondary, page-coloured fill, four-layer barely-there shadow.
- Inner `gap 8`; the method buttons stack with `gap 12`.
- Buttons: 44 tall, full width, padding 8 20, radius 9.6, body-2 17/25.5.
  - Secondary (Google, ×3): page fill, 0.5px border, w400. Hover → background-secondary.
  - Primary (email): ink fill, w500. Hover → `scaleY(1.015) scaleX(1.005)`
    plus a radial white glow (`::after`) that rises 8px into place. Press →
    `scale(.985)`.
- "OR" divider: 12/18 uppercase, foreground-tertiary.
- Legal line: 12/18 tertiary. Link underlines at 40% opacity, full on hover.

### 3.6 Buttons (shared component)

| Size | Height | Padding | Type | Radius |
|---|---|---|---|---|
| small | 28 | 4 12 | 12/12 w500 | 8 |
| medium | 36 | 8 16 | 15/15 w500 | 8 |
| large | 40 | 8 24 | 17/17 w500 | 8 |
| icon (small) | 28×28 | 4 | — | 8 |

| Variant | Rest | Hover |
|---|---|---|
| primary | ink fill | ring `0 0 0 2px` in its own fill colour (appears to grow) |
| secondary | grey-200 fill | text darkens, 1px gap + 2px border-secondary ring |
| tertiary | page fill + 1px ring | text darkens, ring becomes 1px gap + 2px |
| brand | clay fill | 2px clay ring |

Disabled: opacity .5. Focus: 2px clay outline, offset 4.
The label has `line-height` equal to font size, so height comes from padding alone.

### 3.7 Segmented tabs (Individual / Team & Enterprise)

- Track: 48 tall, padding 4, radius 16, tab-track fill.
- Sliding indicator: radius 12, white (light) or page colour (dark). Moves
  with `translateX` and width over .25s.
- Tab: 40 tall, padding 8 16, radius 12, caption 12/12.
  - Selected: grey-950 text.
  - Unselected: foreground-tertiary; on hover gets a page-colour fill and the
    indicator fades.
- Full width (322) on phone.

### 3.8 Plan card

- Grid of four 310px columns, `gap 24`. Two columns at 1024 and 768. One
  column on phone, where each card **extends 17px past the text column on
  both sides** (356 wide in a 322 column).
- Card: whiteSurface, 1px border, padding 32 (24 on phone), radius 24 (16.5 on
  phone). Internal grid gaps 32 × 24.
- Featured card: border sky/20% plus a blue glow shadow.
- Content, top to bottom:
  - 64px icon
  - name: headline-4 serif w500, mb 16
  - subtitle: body-2 in secondary
  - price: 24/38.4 w600; note: caption in tertiary, `gap 16` above it
  - CTA: large button; a caption 12/16 sits 4px closer than its group gap of 12
  - divider: 1px border-tertiary, then padding-top 24
  - list title: 15/24 w600, mb 24
  - feature list: `gap 20`, items 15/24 in secondary with padding-left 32 for
    a 20px icon; bold lead-in w600
- "New" chip: padding 4 6, radius 4, 12/12 w500, 1px border, raised fill.
- Footnotes: 15/24 tertiary; links fade their colour and underline colour over .5s.

### 3.9 FAQ accordion

- Centred 660 column (narrow width), full width on phone.
- Row: 0.5px bottom border, border-secondary.
- Trigger: padding 32 0 (28 on phone), `space-between`, `gap 16`.
- Question: headline-6 serif w500, 19 → 16 from desktop to phone.
- Icon: 24px box holding two 12×2 bars in foreground-tertiary. The vertical
  bar rotates 90° and fades to make a minus.
- Answer: body-2 17/27.2 in tertiary. Expands via `grid-template-rows: 0fr → 1fr`
  with a fade over .4s (no height measuring in JS).

### 3.10 Footer (always dark)

- Padding 96 (66 on phone).
- Desktop grid: `1fr 2fr` with `gap 32`.
  - Left column: logo (mb 32), the "ask Claude" prompt bar, and the company
    mark plus © at the bottom (`space-between`).
  - Right: four link columns of 189 with `gap 32`.
- Prompt bar: max 280 wide.
  - Wrapper: grey-800 fill, 1px grey-700 border, radius 12, padding `8 8 8 12`.
  - Textarea: 12/16.8.
  - Send: brand icon button, 28×28, radius 8.
  - Focus: border → border-primary.
- Section title: caption in tertiary, mb 8.
- Links: caption in primary, padding 4 0; hover colour change over .2s.
- Bottom bar: 1px divider, padding-top 16, `space-between`.
  - Social icons: 16px, `gap 24`.
  - Locale picker: 1px border, radius 12, padding 12 16, caption. When open,
    its top corners go square and its top border goes transparent so the
    list joins it.
- ©: 11/16.5.
- ≤768: a single column; link groups become a stacked mobile list.

---

## 4. Against Kolumn today

Where claude.com differs from DESIGN.md and Kolumn's marketing code. These
are candidates to discuss, not decisions.

| Topic | claude.com | Kolumn now | Notes |
|---|---|---|---|
| Marketing container | max 1440, fluid side margin 32→64 | `max-w-6xl` (1152), `px-6 sm:px-10` | Biggest structural gap. A clamp margin removes the 640px jump. |
| Section spacing | 128 / 112 / 96 (fluid) | `py-20` (80) fixed | claude.com uses more air and scales it with the viewport. |
| Heading sizes | fluid `clamp()` scale, 9 named steps | Tailwind steps (`text-5xl sm:text-6xl`) | A clamp scale in `@theme` would replace breakpoint jumps. |
| Body base | 15px; captions 12 with +0.1px tracking | 13px UI, 14–15 body | Marketing pages could adopt 15 / 17. |
| Button sizes | 28 / 36 / 40, all radius 8 | 32 / 36 / 44, 8 → 10 at 40+ | DESIGN.md's 10px rule came from the claude.ai app; claude.com keeps 8 throughout. |
| Hover on solid buttons | outward 2px ring in the same colour | background darkens | A ring keeps the fill exact and reads as "lift". |
| Focus | 2px solid outline, offset 4, brand colour | known debt: lime ring on Button | Kolumn's equivalent would be ink, offset 4, which closes that debt item. |
| Border widths | 0.5px hairlines on auth card / FAQ | "always 1px" | 0.5px only renders on 2× screens; worth testing live. |
| Menus | radius 12, 1px border, `0 4 24 /.05` | radius 10, `--shadow-raised` (`0 4 24 /.10`) | Their shadow is half the strength. |
| Plan cards | radius 24 scaling to 16.5, padding 32 → 24 | radius 24 fixed | Matches; consider scaling on phone. |
| Auth card | radius 32, padding 28 | — | Matches DESIGN.md §0 ("auth card → 32"). |
| Accordion | `grid-template-rows` 0fr→1fr, .4s | check `FaqItem.jsx` | Pure-CSS height animation, no JS measuring. |
| Footer | always dark in both themes | ink footer (`--text-on-ink`) | Same idea already. |
| Mobile nav | 480 right sheet ≥834, full screen below, clip-path wipe | check `MarketingNav.jsx` | |
| Section themes | per-section `theme-*` classes swap semantic variables | one global theme | Worth adopting if marketing gets tinted bands. |

---

## 5. How this was measured (to repeat it)

1. Open the page in the built-in browser. Dump `:root` custom properties and
   every rule that sets `--theme-*`, including the ones inside
   `prefers-color-scheme` blocks.
2. Walk `header`, each `section` and `footer`. For every element that has
   text, a box (background, border, radius or shadow), a flex/grid layout or
   is interactive, record its computed font, colour, padding, margin,
   gap/columns, radius, border, shadow and transition. Collapse identical
   signatures and count them (`n`).
3. Read `:hover`, `:focus-visible`, `:active`, open-state and `@keyframes`
   rules straight from the stylesheets instead of hovering each element.
4. Repeat a compact layout probe at 1440, 1024, 768 and 390, and in both
   colour schemes. Scroll the whole page first so lazily revealed content
   has rendered.

---

## 6. Other page types (measured 2026-12-07, 1440 / 390)

The landing page alone didn't cover these. Same method as §5. Values are
desktop → phone where they scale.

| Page | Title | Section heading | Body | Other |
|---|---|---|---|---|
| Index pages (`/resources/articles`) | 72 serif w500 / 1.1 | — | 15/24; lead 20/32 | Card titles 32/1.1 |
| Pricing | **64** → 37.8 / 1.1 | 52 → 35.1 | 17/27.2 | Plan cards r24 p32 → r16.5 p24, 1px border; table td 14 p16 → 12 p16·8, th 15 w700 |
| Product (`/product/claude-code`) | 64 → 51.5 | 52 → 35.1 | 17/27.2; lead 23/34.5 → 20.2 | Cards r24 p32; small r16 p16; feature panel r32 p64 (p32 phone); h3 32 → 23.6 |
| Solution (`/solutions/nonprofits`) | eyebrow h1 17 sans + display 64 | 52 | 17/27.2 | FAQ rows p32·0, column 640 |
| Article (`/resources/articles/…`) | **52** → 35.1 / 1.2 | **36** → 28.5 / 1.3, mt 54 mb 18 | **20/32** → 19.1/30.5 | Column 640 centred; ul pl 24, li mb 10; figure m 48; image r12; links underlined, offset 3 |
| Customer story (`/customers/stripe`) | 64; eyebrow 12 w500, mb 32 | 36 w400, mt 64 mb 40 | 20/32 | Body column 640 on a raised band, 128 padding |
| Help article (support.claude.com) | 36 w600 / 1.12 | 22 w600; h3 17 | 15/23.25 | Column 812; breadcrumb 13; li mb 8 |

- **Section rhythm** holds on every page: `pb 128` per section (96–98 on
  phone), last section 200. Raised bands (`rgb(31,30,29)` in dark) alternate
  with the page colour.
- **Hero start:** the header is `position: fixed`; inner pages pad their
  first section 240 (192 on phone) from the top of the page, about 156 / 120
  below the nav bar. The landing page starts higher (§2.3).
- **Hero and plan-card CTAs:** 40 tall, 17px w500, padding 0 24, radius 8.
- **Kolumn already matches** help articles (36 / 22 / 15, 812 column) and
  the FAQ's `grid-template-rows` animation.

The open differences are previewed side by side at `/sandbox/match`
(dev only).
