# Design debt — design

**Date:** 2026-12-10 · **Owner approval:** "Clear the design debt first" after
the four-group explanation (groups 1–3 built quietly, group 4 as a pick sheet).

## Why

The design-system foundation (merged 7c14e6e) made the rules and guards. Its
final review left a Known-debt list (DESIGN.md §11): holes where a new feature
can still drift, leftovers that break the rules today, under-the-hood bugs,
and taste calls only the owner can make. The owner wants these cleared before
the design ships to master.

## Goals

1. Close the guard holes so the "no drift" promise is true.
2. Remove the allow-listed leftovers that have a clear right answer.
3. Fix the under-the-hood bugs the review found.
4. Put every taste call in front of the owner as a pick sheet and build the picks.

## Non-goals / anti-goals

- **No visible change in groups 1–3.** `npm run visual` stays at 0 px; any
  screen a task touches gets a before/after the owner can see. Values move
  onto tokens holding their current value; unifying values (e.g. 75 → 60ms)
  is a group-4 pick, not a quiet change.
- No AI-file work beyond renames (chat inline code waits for the AI rework).
- Landing art colours are a pick, not a quiet fix.

## Approaches

- **A. One branch, task-by-task with review (chosen).** Same method as the
  foundation: each group a reviewed task, pick sheet in parallel. Slower, but
  every change is reviewed and photographed.
- B. One big sweep, one review. Cheaper, but a 40-file diff hides mistakes.
- C. Fix only the guards, leave the leftovers allow-listed. Cheapest, but the
  owner asked for the debt cleared.

## Decided

- **Guards (group 1):** scan `src/**/*.css` outside token blocks; inline style
  keys for spacing, weight and motion; named `leading-*` overrides of a role
  (existing uses counted in the allow-list); framer-motion `transition`
  durations; fix the colour false positives (`href="#abc"`, `rgb(var(--x))`)
  and the three token-test gaps. Styles built by spread or function stay
  documented debt (no reliable static check).
- **Leftovers (group 2):** 45px bar token + `Badge` for the hand-rolled count
  pills; motion outside `ui/` onto `--dur-*` tokens at today's values; nav
  breakpoints 1104/834 as named breakpoints with one JS/CSS mirror pinned by
  test; Switch thumb honours reduced motion; scroll-fade no longer hides the
  edge card's focus ring; the 32px greeting can't overflow a phone.
- **Under the hood (group 3):** one shared conflict-aware `cn()` built on
  `tailwind-merge`, configured for Kolumn's custom scales, replacing the 23
  `mergeClassNames` copies; `Menu.Item` gets `role="menuitem"` and `Menu.Sub`
  renders in a portal; `lib/env.js` leaves the SSR graph; Tailwind
  `@source not` for `docs/` and `.superpowers/`.
- **Picks (group 4):** Sentient serif keep/drop; logo font beyond the wordmark;
  QuickAdd scrim 10% vs 40%; landing art colours (owner's "later" from 2026-12-10, re-offered now);
  row hover 75 → 60ms; OG share images regenerated. Each shown current |
  proposed in light (+ dark for app surfaces).

## Left to the builder

File layout inside each fix, test names, which `tailwind-merge` class groups
need extending (derive from `@theme`).
