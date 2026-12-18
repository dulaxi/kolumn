# Profile pictures — design

Date: 2026-12-17 · Branch: `feat/avatar-symbols` · Status: ready for owner approval

## Intent

Today a Kolumn user's avatar is a Phosphor icon on one of 12 strong colours,
picked from an icon list in Settings. The owner wants something with more
character and no icons: **generative, hand-drawn pictures** in Kolumn's soft
colours, which a person gets at random and can re-roll until one feels like
theirs. It is a small piece of delight that is personal — so it is **private**:
only you ever see your picture. Teammates stay the calm, readable initials they
are today.

Everything in this document was decided by the owner over a long run of
sandbox sheets (`/sandbox/avatars`, this branch) unless it is marked
**(builder's call)** or **(my call)**.

## Goals

- Every user has a profile picture drawn from a fixed inventory of **33 styles**,
  each style able to produce endless drawings from a number.
- A new user, and every existing user the first time they load the app after
  this ships, gets a **random picture straight away**.
- In Settings → General → Profile, a **Shuffle** button rolls a new picture, and
  a strip of **earlier rolls** lets you go back to one you passed.
- Your picture replaces your initials **wherever you appear to yourself**.
- Pictures look right in light and dark, at 16–40px.

## Non-goals

- Teammates seeing your picture, or you seeing theirs.
- Choosing a style, a drawing or a colour directly. You roll; colour comes with
  the roll ("you won't get a blue design in mauve").
- Uploading a photo.
- Changing teammates' initials (the owner looked at nine hand-lettered initials
  designs and kept today's: "it's getting messier").
- Replacing the Kolumn logo with this style (floated by the owner; separate,
  later).

## Anti-goals (would be a failure even if it works)

- **A picture that changes under you.** Your saved picture must draw the same
  forever. Editing a style's drawing code after launch silently redraws
  everyone who has that style. Treat the 33 drawings as frozen once shipped.
- **Your picture leaking to teammates**, including through the API — not just
  the UI.
- **Toast spam** while shuffling, or a Shuffle that feels slow.
- **Icons sneaking back in** (the old Phosphor avatar must be fully gone from
  every self-avatar spot).

## Settled by the owner

### The inventory — 33 styles

Numbers match the sandbox sheets. The drawing code for every one of them is in
`src/pages/sandbox/AvatarSymbolsSandbox.jsx` on this branch; that file is the
reference the port is made from (it is deleted at the end of this work).

- From ideas 1–8, by variation: **1d** Marks · Riso print, **2c** Scribbles · on
  a pebble, **2d** Scribbles · two lines, **3a** Pebbles, **4a** Cut paper,
  **5b** Dabs · two inks, **5c** Dabs · dashes, **5d** Dabs · one big dab and a
  dot, **7b** Critters · on a pebble, **7c** Critters · blushing, **8a** Sprigs.
- From ideas 9–56: **9** Constellations, **11** Stitches, **12** Contours,
  **15** Monogram, **16** Origami, **19** Linocut, **20** Waveform,
  **23** Kaleidoscope, **24** Cross-stitch, **25** Cairn, **28** Sticker,
  **29** Tally, **30** Bubbles, **32** Blocks, **34** Planets, **36** Watercolour,
  **38** Venn, **43** Honeycomb, **48** Long shadow, **49** Dice, **52** Nautilus,
  **54** Abacus.

Per-style rules that came out of review:

- **Every picture is a circle.** The pebble styles (2c, 3a, 7b), drawn "bare" in
  the sandbox, sit on a wash circle and draw at 80% (the sandbox's `inset`).
- **Two colours minimum** (the circle plus one colour; ink doesn't count).
  These use their two-colour version — the sandbox's `TWO_TONE` draw for the id:
  **5c** every other dash in colour, **8a** flower/leaf in colour and stem in
  ink, **9** line and big star in colour, **11** thread in colour, **19** block
  in colour with carved lines in ink, **32** top face always in colour.
  **23 and 49 stay as they were.**
- **Grey (Sand) shapes must show on the grey circle**: a shape "in the circle's
  colour" uses `--color-stone` at 40% for Sand (sandbox `toneFill` /
  `toneOpacity`), never the circle's own grey.
- **Ink is the original mix**: felt marker by default, pencil for thin lines,
  torn paper where an idea is made of paper, wet/blur where a style uses them.
  (The owner rejected a single-ink option.)
- **Monogram (15)** draws a letter. **(my call)** The letter comes from the
  seed alone (`seed % 26` → A–Z), so a picture never changes; when a roll
  lands on Monogram, the roll picks a seed whose letter is the first letter of
  your display name at that moment (any letter if the name is empty). A later
  rename does not redraw it; Shuffle again to get the new initial.
- **23 Kaleidoscope and 49 Dice are accepted exceptions** to the two-colour
  rule: the owner chose their original versions on the second-colour sheet,
  which showed that some of their draws are circle plus ink only.

### Colours — today's palette, unchanged

Seven colours, the circle being today's wash tokens:

| Colour | Circle | Colour on it ("tone") |
|---|---|---|
| Lime | `--color-lime-wash` | `--color-lime` |
| Mauve | `--color-mauve-wash` | `--color-mauve` |
| Copper | `--color-copper-wash` | `--color-copper` |
| Honey | `--color-honey-wash` | `--color-honey` |
| Mint | `--color-mint-wash` | `--color-olive` |
| Blue | `--label-blue-bg` | `--label-blue-text` |
| Sand | `--surface-hover` | `--color-stone` |

In dark mode these tokens already resolve to today's deep washes; the drawing
ink is `--text-primary` and "paper white" parts use `--surface-card`, so both
flip with the theme as in the sandbox. The owner saw soft-in-dark and
purpose-made dark palettes and **kept today's**. (Blue doubling as the
focus/link colour was raised and accepted.)

### Who sees what

- **You**: your picture wherever you appear — the user menu (both spots), cards
  assigned to you, the assignee picker, and every other place that shows an
  initials avatar for a person who is you.
- **Teammates**: unchanged — they see you as today's initials (`ui/Avatar`).
- **You looking at teammates**: unchanged initials.
- **Stored privately**: a table only its owner can read or write. `profiles` is
  readable by every signed-in user (`using (true)`), so the picture must not
  live there.

### The picker — "F · Roll history"

In Settings → General → Profile, replacing today's Avatar row (icon button +
`IconPicker`) **and** today's Colour row (12 swatches):

- One row, **Picture** — description "Only you see this." **(my call:** the
  copy says the privacy out loud**)**. Control: your picture at 40px and a
  secondary `Button` (`size="sm"`) "Shuffle" with the Phosphor `Shuffle` icon
  at 20px.
- Under the row, right-aligned: "Earlier" and up to **8 earlier rolls** at 24px,
  newest first, each a little fainter. Clicking one makes it your picture again.
- The history lives **only while Settings is open** (not stored).
- Mockup: `?view=picker` section A for the row and `?view=picker2` section F for
  the strip, in the sandbox.

### First time

On load, if you have no picture row, the app rolls one and saves it — for new
and existing users alike. The old icon is simply no longer shown.

## Approaches considered

1. **Draw live from three numbers (picked).** Port the 33 drawings into app code;
   a picture is `{ style, seed, colour }` and is drawn on the spot at any size.
   Endless variety, crisp at every size, tiny to store, both themes free. Cost:
   the largest port — 33 drawings plus their SVG ink filters become maintained,
   tested code.
2. **A fixed set of pre-made images.** Export a few thousand pictures once;
   a profile stores an image id. Simple at runtime, but capped variety, heavy
   assets, a second set for dark mode, and a re-export for any colour change.
3. **Render a PNG on Shuffle and upload it.** Slow, needs a server step, blurry
   at some sizes and fixed to one theme.

The owner chose 1.

## How it fits together

### Data

A new table (name **(builder's call)**, e.g. `profile_pictures`):

- `user_id uuid primary key references auth.users(id) on delete cascade`
- `style text not null` — one of the 33 ids above (`'1d'`, `'8a'`, `'52'`, …);
  a check constraint lists them
- `seed integer not null` — the drawing number (non-negative; range is the
  builder's call, the sandbox used small integers)
- `colour text not null` — one of the 7 names; check constraint
- `updated_at timestamptz not null default now()`

RLS: select / insert / update / delete only where `user_id = auth.uid()`.
Migration in `supabase/migrations/` and the same in `supabase/schema.sql`.
Account deletion must remove the row (the cascade does it; check the `account`
edge function's delete path doesn't need a change).

### Drawing

- A pure renderer — `{ style, seed, colour, size }` → an SVG in a circle — with
  no store access, so it can live under `src/components/ui/` and pass the
  `uiImportGraph` test. Where the 33 drawings live is the **builder's call**
  (one module per style is suggested, so a style's code can be frozen and its
  test pinned).
- The SVG ink filters (`ink-felt`, `ink-dry`, `ink-pencil`, `ink-wet`,
  `ink-blur`, `ink-paper`) are referenced by id, so they must exist **once** in
  the document — mount one defs element near the app root. Their filter
  regions are `userSpaceOnUse` (x −6, y −6, 36×36); drawings that shift their
  content must bake the offset into the points rather than transform the
  filtered group (the Blocks lesson in the sandbox).
- Deterministic: the same three values always give the same markup. The
  sandbox's `rng` / `useId` patterns carry over (ids sanitised for `url(#…)`).
- Sizes in use: 16 (cards), 20, 24 (history strip, menus), 32, 40 (Settings).

### Shuffle

A roll picks a style (uniformly across the 33), a seed and a colour.
**(my call)** A roll never repeats the current style, so Shuffle always looks
like a change. Each roll is saved at once (optimistic, like other settings
rows), with **no success toast**; a failed save shows the error toast and puts
the previous picture back.

### Self vs teammate

The places that already detect "this person is me" (`CardVisual`,
`AssigneePicker`, `UserMenu`) switch from `profile.icon` to the picture. The
name-only lists (`AssigneeFilter`, `MentionPanel`, `MemberAvatars`) need to
recognise you too; matching by profile id where the data has one and by
display name otherwise, as `isMeRef` does today, is the **builder's call**.

`ui/Avatar` keeps drawing initials for everyone else.

### What teammates receive today, and what changes

- Board presence (`BoardsPage` → `joinBoard`) sends your `color` and `icon`;
  the card "last move" record (`cardsSlice`, persisted in `last_move`) stores
  them too. Teammates are shown only the **colour** (presence dots,
  "last moved by" in `CardDetailPanel`); the icon is sent but never shown.
- Change: stop sending `icon` in both. Never send the picture.
- `profiles.icon` and `profiles.color` stay in the database. `profiles.color`
  keeps feeding the teammate-facing dots, and is no longer editable (its
  Settings row is retired). **Owner: random once.** At the same moment a user
  gets their first picture, if their `profiles.color` is still the schema
  default (`'bg-[#7EB8DA]'`, which is not one of the 12) or empty, it is set to
  a random one of the 12 `PROFILE_COLORS`. Anyone who picked a colour keeps
  it. It is chosen independently of the picture's colour, so it reveals
  nothing about the picture. Whether new sign-ups get it from the same
  first-load step or a changed column default is the builder's call; the
  result must be a random one of the 12, not a fixed one.

### Retired

- `ProfileSection`'s Avatar row and Colour row, and its `IconPicker` /
  `ColorSwatches` / `resolveProfileColor` use there. `IconPicker` itself stays
  (boards use it).
- The support article line "Assigning yourself shows your own profile icon…"
  (`src/content/articles/support/anatomy-of-a-card.md`) — rewrite for the
  picture.
- The sandbox page and its `/sandbox/avatars` route, once the port is done; and
  the `avatar-symbols` entry in the main checkout's `.claude/launch.json`.

## DESIGN.md

Record before the work is called done: DESIGN.md §1 "Avatars" gains the
profile picture — what it is, the 33 styles, the two-colour and circle rules,
the colour table above, that it is private (self only) while teammates keep
`ui/Avatar` initials, and the picker. The `design-review` skill runs before
merge.

## Testing

- Every style × every colour renders without throwing, at 16 and 40px.
- Determinism: a fixed `{ style, seed, colour }` per style is snapshot-pinned, so
  an accidental change to a drawing fails a test (the anti-goal above).
- The two-colour rule: for non-Sand colours, each style except 23 and 49 uses
  at least one fill/stroke from the colour, checked over a sample of seeds (as
  measured in the sandbox).
- Monogram: a roll for a user named "Sam" lands on an S; a later rename does
  not change it.
- The private table's RLS: another user can't read or write your row.
- First load with no row creates exactly one (two tabs at once don't make two
  or flip between pictures).
- Settings: Shuffle changes the picture and saves; the earlier strip fills,
  newest first, max 8; clicking one restores it; a failed save rolls back.
- Self vs teammate: you see your picture, a teammate with the same first letter
  still sees initials.
- Checked in the running app in both themes (cards, user menu, assignee picker,
  Settings).

## Left to the builder

File and module layout; table and column names; seed range; how the picture is
loaded alongside the profile (one store or part of `authStore`); how two tabs
race on first creation (upsert on conflict, then re-read, is the obvious way);
how self is matched in the name-only lists; render performance on a board with
many cards assigned to you (each picture is an SVG with filters — measure, and
memoise if needed).

## Builder check (2026-12-17)

A fresh reviewer read this as the builder. Its three questions and how each
was settled:

1. *The colour teammates see once the Colour row is gone* — the owner chose
   **random once** (above).
2. *23 and 49 break the two-colour rule* — already the owner's pick; written
   in as accepted exceptions.
3. *Monogram's letter from the display name redraws on rename* — **(my call)**
   letter from the seed, picked to match your initial at roll time.

Also confirmed by it: account deletion needs no change (the `account`
function's `auth.admin.deleteUser` cascades to the new table), and
`BoardShareModal`, `WorkspaceMembers` and `ComposerChips` — other places that
draw a person's initials — are covered by "every other place".

## Calls made without the owner

Listed so the owner can check them while reading: Monogram's letter (above);
the Picture row's description "Only you see this."; a roll never repeats the
current style; no success toast on Shuffle (error toast + roll back on
failure).
