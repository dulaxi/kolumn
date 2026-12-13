# Two Klay scenes: "pick a board" and "link sent" (2026-12-12)

**Why.** The audit's DB37 (Boards page, no board picked) and DS27 (reset
password, link sent) were approved with one change from the owner: these two
moments get a new Klay scene instead of an icon. Klay marks rare, meaningful
moments; both are moments where the user waits on something elsewhere.

**Approved stories (owner, 2026-12-12).**
- `pick` (DB37, BoardsPage `EmptyState`): Klay faces **left**, toward the
  sidebar where the boards are, looks over, leans toward it in a small hop,
  settles and waits. Says "your boards are over there."
- `sent` (DS27, ForgotPasswordPage sent state, replacing the envelope icon):
  a sealed cream envelope stands beside him; he bumps it with his body, it
  slides off the right edge, he watches it go, a small honey tick appears,
  he blinks and settles. Says "it's on its way."

**Approaches considered.** First picks above. Second picks, not taken:
Klay nudging one of three blank board tiles; Klay launching a paper plane.

**Constraints.** The bible (`docs/klay-bible.md`) and the klay skill's rules:
no arms (a lean or bump), mauve only on Klay, `k` eyes only, eyes off the
silhouette edge, honey for marks, cream props edged in mist/charcoal,
durations not frame rates, a long still with one or two blinks. Both are
medium empty-state loops at px 3, like `converse` / `blueprint` / `duo` /
`folder`, and get a band in `klayRules.test.js`. `sent` lives on a pre-sign-in
page, which is always light, so it must read on cream first; it is still
checked on the dark page.

**Process.** Author in `scenes/empty.js`, preview with
`scripts/klay-preview.mjs`, send the owner the frame sheet (light and dark)
before wiring either into a page; fingerprint in `klayFrozen.test.js` only
after sign-off.

**Left to the builder.** Exact frames, timings within the band, prop pixels.
