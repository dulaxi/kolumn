# Full app audit — 2026-12-12

Five read-only audits of `development` at 960cad1 (= master b8ccb35, live),
plus platform checks. Reports in this folder; IDs below point into them.

| Report | ID | What |
|---|---|---|
| [bugs.md](bugs.md) | B1–B30 | Functional bugs (stores, drag and drop, card editors, composer non-AI) |
| [a11y.md](a11y.md) | A1–A27 | Accessibility (keyboard, screen readers, contrast, motion) |
| [design-board.md](design-board.md) | DB1–DB40 | DESIGN.md compliance: board, composer, sidebar, layout |
| [design-screens.md](design-screens.md) | DS1–DS39 | DESIGN.md compliance: settings, projects, workspace, dashboard, auth, onboarding |
| [walk.md](walk.md) | W1–W5 | Live walk of every route at 1280 and 375 px, light and dark |
| [platform.md](platform.md) | S1–S5, D1, P1 | Supabase security/performance advisors, npm audit |

The live walk was clean: no console errors, no failed requests, no page overflow,
no invisible text on any route in either theme.

**Scope rule (owner, 2026-12-12): no AI fixes in this pass.** Out: S1 (chat quota
RPC), B29 (composer files as ask context), DS14 (chat list), anything in
`supabase/functions/chat`, `src/lib/{aiClient,pillAgentLoop,toolExecutor}.js`,
the composer's ask path, and the chat UI.

## Group 1 — fix, no design pick needed (branch `fix/audit-2026-12-12`)

- **Bugs:** B1–B28, B30.
- **Accessibility wiring:** A1, A2 (keyboard sensor only), A3, A4, A7–A13,
  A17–A19, A21, A22, A25–A27.
- **Code-only design:**
  - Board: DB3, DB4, DB5, DB23–DB25, DB31, DB33–DB35, DB39.
  - Other screens: DS5, DS10, DS16, DS17, DS20, DS23–DS25, DS29–DS31, DS34, DS35, DS37–DS39.
  - Walk: W1.
- **Dependencies:** D1 (`npm audit fix`).
- **Database (needs the owner's go-ahead, it changes the live DB):** S2, S3.

## Group 2 — visible, DESIGN.md already has the rule (before/after images first)

- **Board:** DB1, DB2, DB6, DB7, DB10–DB17, DB19, DB20, DB26–DB30, DB32,
  DB36–DB38.
- **Other screens:** DS1–DS4, DS6–DS9, DS18, DS19, DS21, DS26, DS27.
- **Accessibility:** A2's "Move to" menu item, A5, A6, A15, A16, A20, A23, A24.
- **Walk:** W2, W4.
- **Raised before the audit:**
  - The composer `/week` hint chip (`CMD_TOKEN`).
  - `.subtle-scrollbar`'s raw grey (move it to `--scrollbar-thumb`).

### Owner's picks from the before/after sheets (2026-12-12)

- **Approved:** DB1, DB2, DB6, DB7, DB17, DB19, DB26, DS1, DS26 (done,
  3e1c9f1); DB13, DB15, DB20, W2; DS2, DS3, DS4, DS6, DS18, DS19; the
  `/week` chip as option C (15px sans, 21px tall); `.subtle-scrollbar` on
  `--scrollbar-thumb`.
- **Keep current:** DB10 (phone column tabs stay mauve pills), DB11 (the
  column rename field and the red over-limit count stay as they are). Don't
  raise these again.
- **On hold:** W4 (the dark card dialog's stronger edge and backdrop): the
  proposed values aren't tokens yet.
- **Rest of Group 2, shown 2026-12-12 — approved and applied:** DB12, DB14,
  DB16, DB28, DB29, DB30, DB32, DB36, DB38, DS7, DS8, DS9, DS21, A2 (Move
  to), A5, A6 (card face only), A15.
- **Also approved and applied:** DB27 (the merge-label dialog gets the
  confirm-dialog shell).
- **Rest of Group 2 — with new Klay scenes (owner, 2026-12-12), applied:**
  DB37 (no board picked: `EmptyState` + `pick`) and DS27 (reset password,
  link sent: flat card, one "Back to sign in", `sent` in place of the
  envelope icon, a "Password updated" toast after a reset).
- **Not pictured:** A16 needs a field-border token (owner call); A20 and
  A23 are screen-reader only (not done yet); A24 was already fixed.

## Group 3 — owner calls (DESIGN.md has no rule yet)

DB8, DB9, DB18, DB21, DB22, DB40; DS11–DS13, DS15, DS22, DS28, DS32, DS33,
DS36; A14 (`--text-faint` was the owner's 54% pick); A17 and A9's ring half (a
focus ring on bare inline editors would also show on a mouse click, and
DESIGN.md says the caret is the cue); W3; S4 (Auth dashboard
toggle).

**Picked one by one and applied (owner, 2026-12-13), all recorded in
DESIGN.md:** DB8 B (switcher is `Menu`), DB9 B (`--fill-ghost-hover`), DB18
A (label squares kept), DB21 A (notification rows kept), DB22 C (grey check
+ "High" chip), DS11 B rows / A empty line, DS12 B (Settings' semibold
heading), DS13 B (New workspace with +), DS15 B (remove member asks
first), DS22 B (tile hovers darker), DS28 B (neutral discs), DS32 B with
its contents vertically centred, DS33 B (28px pills),
DS36 A (Klay stays on Billing), A14 C (real words to `--text-secondary`),
A17 / A9 A (no ring; caret), W3 B (goal optional). DB40: the dead
AppLayout title row is deleted (no route showed it). The Attach button
(below) is applied. S4 is still the owner's dashboard toggle.

## Found while fixing (not in the audit)

- The card dialog's "Attach files" is a `<label>` around a hidden input, so
  the keyboard can't reach it. *Fixed 2026-12-13: a real button (owner pick B).*

## Design review of the branch (2026-12-12)

17 findings. Fixed: the 4 code-only ones (cd88719) and the 8 slips in this
branch's own changes (abbd919, owner's go-ahead). Still open:

- **Sheet shown (owner, 2026-12-12), fixed:** an empty sign-up email gets
  our field error (red field + "Enter your email."), the form is
  `noValidate`, and a malformed email gets "Enter a valid email address.";
  the create-workspace "Color" label sits 4px above the dots, like Name's.
- **Sheet shown, kept as it is (owner, 2026-12-12):** a failed projects load
  still shows "No projects yet"; the project tile's "less than a minute ago"
  chip may wrap.
- **Owner call, decided (option C, 2026-12-12):** the command form's blank
  (`BLANK_TOKEN`) shares the command chip's 21px face, text 1px high.

## Still open after Group 3, shown one by one (owner, 2026-12-13)

- **A16 kept:** filled fields stay edge-less at rest (recorded in DESIGN.md
  as a known exception).
- **W4 kept:** the dark card dialog keeps its 5% ring and 40% dim.
- **W1 removed:** the dev-only onboarding step bar is gone; `?step=` still
  jumps to a step.
- **A20 + A23 fixed:** a card speaks "Assigned to …" and "Here now: …"
  instead of initials, and a picked or marked card says "selected" /
  the mark. The unread dot was already read by Chrome (the span's label
  is part of the button's name), so it was left as it is.

### Group 1 leftovers (checked against the code 2026-12-13)

Already fixed by earlier work: A10, A11, DB24, DB39. Of the 26 still open,
7 change nothing on screen and were fixed (owner's go-ahead, 2026-12-13),
checked pixel-identical in both themes on the board (filters shut and
open), workspace and Home pages:

- **B22:** a refetch on All boards keeps All boards and no longer loads the
  remembered board's cards for nothing.
- **DB23:** the card's icon tile and label chips are real buttons (the
  keyboard reaches them; screen readers name them).
- **DB31:** the ghost-card fade, the filter drawer's reveal and the
  workspace glyph box are classes, not inline literals.
- **DB35:** the static sidebar pin reads "Pinned to the top" to screen
  readers (no Tab stop; it isn't a control). The checklist's negative
  margin moves pixels, so it goes with the visible items.
- **DS10:** arrowing through search results scrolls the picked row into
  view.
- **DS20:** a workspace rename that throws, and a failed colour change,
  show an error toast; the rename field focuses on mount (no timer).
- **DS24:** a double click on a Home template makes one board.

Still to show the owner one by one (small visible changes): DB3, DB4,
DB5, DB25, DB33, DB34, DS5, DS16, DS17, DS23, DS25, DS29, DS30, DS31, DS34,
DS35, DS37, DS38, DS39.

Owner (2026-12-13): "for speed, just go what's best"; hover hints, "choose
what you think is the best, implementing from what Claude would do".
Focus rings, the shared-piece swaps and the three noticeable ones are
shown to the owner.

- **DB3 (decided by Claude):** 33 hand-built hovers move from the default
  150ms to the app's 60ms hover speed (claude.ai's). Marketing pages keep
  their own slower card hover (`--dur-hover-long`).
- **DS17 (decided by Claude):** hover hints on the row ×s, the workspace
  rename pencil, a new project's file ×, and "Close" on five dialogs.
  ⋯ menu buttons stay without one, like the board's own.
- **DB33 (decided by Claude):** the icon picker's home-made hover label is
  the shared Tooltip; the shared Tooltip moves above nested dialogs (z-90),
  which it needed to show inside the picker at all.
- **Focus rings (DB4, DB5, DS23, DS30, DS35):** checked in the app, every
  one already draws the standard ring through index.css's fallback; no
  visible choice. Code tidy-up left as is.
- **Kind 4 (owner "All"):** DS5, DS25, DS29, DS31, DS34, DS37, DS39 applied
  as shown; DS16 kept (member colour and icon).
- **Kind 5 (owner "Apply all three"):** DB34 (activity dialog fits its
  content up to 65vh), DS38 (Settings search hides non-matching
  sections), DB25 (section hint in secondary text at full strength).
  All 19 small visible items are now settled.
- **DB35 checklist margin:** the remove × no longer uses negative margins;
  the row pads 4px on the right instead. Checked pixel for pixel against
  the old version in both themes: identical, so no owner pick needed.

