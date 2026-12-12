---
name: design-review
description: Use before committing, merging or calling done any change to Kolumn's UI (src/components, src/pages, src/index.css, a new screen, dialog, panel, tile, menu or row), and when the owner asks for a design audit, a DESIGN.md check, or a before/after of a feature against the design system.
---

# Design review

The guard tests (`npm run test`) check **values**: raw colours, off-scale
sizes, icon sizes. They cannot see **choices**: a hand-rolled dropdown where
`FilterPill` exists, a dashed tile, an outline where DESIGN.md wants a ring,
a search button with no active state. Every finding in the Projects audit
(42 of them, after all guards passed) was a choice. This review catches
choices. It is required before UI work merges into `development`.

**Core rule:** the feature is not done until every touched surface has been
checked against DESIGN.md **and against its nearest sibling surface**, and
every conflict is either fixed or recorded in DESIGN.md by the owner.

## The review — four parts, in order

### 1. Scope

```bash
git diff --stat <base>..HEAD -- src/components src/pages src/index.css src/constants
```

`<base>` is where the work forked (the merge base with `development`).
(Stores and `src/lib` are out of scope unless they change what renders.)
List every UI file. For each, name the **sibling**: the existing surface
that does the same job (a list page → `ChatListPage`; a tile grid → Home's
`TemplateCard` or Workspaces; a side panel → `BoardPanel`; a settings row →
the Settings panes; a dialog → `CreateBoardModal`). Read the sibling.
No sibling exists? Use the matching DESIGN.md §4 entry and, if it has none,
measure the claude.ai surface it mirrors (§0) and add the rule first.

### 2. Mechanical scan

Run the guards on the head of the work (your working tree); they must be
green except for files outside your change:

```bash
npx vitest run designSystem paletteUsage iconRules cnThemeSync
```

A touched file listed in `src/__tests__/designSystemAllowList.js` or in an
exemption list inside `iconRules.test.js` / `paletteUsage.test.js` is not
guarded: check its values by hand against Tokens.

Then grep the diff for the patterns the guards miss. The `+++` lines keep
the file names; each hit is a candidate, read it in context:

```bash
git diff <base>..HEAD -U0 -- src/components src/pages | grep -E \
 '^\+\+\+ |border-dashed|rounded-(2xl|xl)|border border-\[var\(--border|CaretDown|<[a-z][a-z0-9]* [^>]*title=|transition-|-m[tblr]-|gap-8|mb-8|h-8( |"|$)|size=\{1[0-9]\}|style=\{\{|group-hover:opacity'
```

| Hit | Check against |
|---|---|
| `border-dashed` | Dashed = ghost/empty slot only (§4); never a tile, field or upload area |
| `rounded-*` | Tokens → Radius table: is this surface in that row's "Use" list? |
| `border border-…` on a floating surface | §4: floating surfaces use `--overlay-ring`, no outline |
| `CaretDown` in a `Button` | A dropdown trigger is `FilterPill` |
| `title=` on an HTML element | `Tooltip` (a component's `title` prop is fine) |
| hover/transition without `duration-[var(--dur-…)]` | Tokens → Motion |
| negative margin, `gap-8`, `mb-8`, `h-8` | Spacing / control scale (`--gap-*`, `h-control*`) |
| icon `size={16}` inside a button or menu row | §5 Icons: 20 in buttons and menu rows |
| `group-hover:opacity` | A hover-only control needs a touch path (always visible on coarse pointers, or in a menu) |

### 3. Judgment pass — per surface

For each touched surface, answer each line with the DESIGN.md section that
settles it. "Looks fine" is not an answer.

- **Parts:** is every button, field, menu, dialog, row, tile, tab, badge,
  notice from `src/components/ui/` (Reference → Components)? Anything
  hand-rolled that a primitive covers is a finding.
- **Sibling match:** same header layout, same section-heading style, same
  row height, same empty state, same search behaviour as the sibling? Any
  difference must be justified by DESIGN.md, not by taste.
- **States:** hover, active/pressed (mauve-cream for a toggled icon
  button), keyboard focus (blue, inset where a parent clips), selected
  (mauve-cream), disabled, loading (`Skeleton`), empty (`EmptyState`; Klay
  only where the owner asked, §8), error (the three feedback tiers, §6).
- **Touch and phone:** every hover-revealed action reachable by touch;
  the surface checked at 375px wide.
- **Type:** role classes and weights from Tokens; new heading styles need
  a Tokens row first.
- **Both themes:** look at it in light **and** dark in the running app.
- **Spec vs DESIGN.md:** if a feature spec or an owner-approved mockup
  picked a look that DESIGN.md does not allow, that is an **owner call**,
  not a pass. A mockup approval is not recorded until it is in DESIGN.md.

### 4. Report, show, fix

Write the report to the scratchpad, one entry per finding:

```
**<n>. <one-line problem>.** VISIBLE | INVISIBLE | OWNER-CALL
- Now: <file:line> <what it does>
- DESIGN: <section> <the rule, quoted or paraphrased>
- Change: <the exact fix>
```

Verdicts:
- **INVISIBLE** — the fix changes code only, same pixels.
- **VISIBLE** — DESIGN.md already has the rule; the fix changes pixels.
- **OWNER-CALL** — DESIGN.md has no rule for this surface, or a spec /
  approved mockup contradicts a rule. Never decide these yourself.

Then:
- **INVISIBLE** findings: fix them.
- **VISIBLE** findings: build a temporary `/sandbox/*` page (or screenshot
  the running app) showing **now | proposed**, light and dark, send it to
  the owner, and wait for their pick before changing the real screen.
- **OWNER-CALL** findings: show now | rule-version the same way. Whatever
  the owner picks, record it in DESIGN.md in the same commit (a "decided"
  bullet or a row in the Radius / Tokens table).
- Delete the sandbox page after the pick. Re-run the guards, lint and
  build.

The review is finished when the report has no open item, DESIGN.md holds
every owner call, and the change has been seen in both themes.

## Red flags — stop and do the review

| Thought | Reality |
|---|---|
| "All the guard tests pass" | Guards see values, not choices. The Projects audit found 42 issues on a green suite. |
| "The owner approved this mockup" | Approved but unrecorded = conflict. Record it in DESIGN.md or move it onto the rule. |
| "It's close to the sibling" | Close is a finding. Match it or cite the DESIGN.md line that says why not. |
| "I'll review after merging" | The review gates the merge into `development`. |
| "It's a small UI change" | Small changes are where a hand-rolled control slips in. Scope is small too — run it. |
| "I'll just fix the visible ones" | Visible changes need the owner's pick first, shown as an image. |

## Quick reference

- Rulebook: `DESIGN.md` (Building a new feature → Tokens → §4 → §5 → §6).
- Primitives: `src/components/ui/`; catalog `/sandbox/system`; `npm run visual`.
- Owner taste rules: show before/after images first; mauve-cream is fixed;
  tokens only; record every decision in DESIGN.md.
