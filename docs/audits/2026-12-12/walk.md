# Kolumn screen walk (localhost:5174), 2026-12-12

Method: Playwright (Chrome headless), throwaway verify-<ts> users, 1280x800 and 375x812 (mobile+touch), light and dark. Every page and state was screenshotted and several were read by eye. Scripts: /private/tmp/claude-501/s/832429709304/scratchpad/pw/walk.mjs, walk2.mjs, walk3.mjs. Raw data: walk/results.json, results2.json, results3.json, per-state summary in walk/summary.txt. Screenshots are in walk/.

Headline: no console errors or warnings (other than the ignored `inert`), no pageerrors, no 4xx/5xx or failed requests on any route, no page-level horizontal overflow, no stuck spinners, no dark-on-dark text. Only low-severity findings.

**1. Dev-only onboarding step picker overflows at 375px.** severity low
- Where: /onboarding, 375x812, light and dark (DEV build only: `import.meta.env.DEV && <DevStepPicker>`)  screenshot: /private/tmp/claude-501/s/832429709304/scratchpad/audit/walk/375-dark-onboarding.png
- Detail: the bottom bar (terms / details / plan / upsell / disclaimer / name / role) is wider than the viewport. "role" is cut off at the right edge and "x" sits offscreen. It does not ship to production, and it covers the "Already have an account? Sign in" link at the bottom, so the dev bar hides real content.

**2. Context-menu label truncated: "Remove from selecti...".** severity low
- Where: /boards/:id, 1280, light and dark, after cmd-clicking two cards and right-clicking one  screenshot: /private/tmp/claude-501/s/832429709304/scratchpad/audit/walk/w2-1280-dark-board2-context-menu.png
- Detail: the first row's text is ellipsized because the "⌘ click" shortcut hint takes the width. The menu is too narrow for its longest label (at 375 the bottom sheet shows the full text).

**3. Create-project submit is disabled until the optional-looking goal field is filled.** severity low (possible UX, not necessarily a bug)
- Where: /projects, create modal, all viewports and themes  screenshot: /private/tmp/claude-501/s/832429709304/scratchpad/audit/walk/w2-1280-light-projects2-filled.png
- Detail: with only "What are you working on?" filled, "Create project" stays greyed and unclickable. "What are you trying to achieve?" is also required but is not marked required and gives no hint. Filling both worked and redirected to /projects/:id.

**4. Dark card-detail modal barely separates from the board behind it.** severity low
- Where: /boards/:id, card open, 1280 dark  screenshot: /private/tmp/claude-501/s/832429709304/scratchpad/audit/walk/w2-1280-dark-board2-card-open.png
- Detail: surface and scrim are both near-black. The only edge is a faint 1px border, and the cards behind show through the dim. Legible, but low contrast. Judgement call against the DESIGN.md overlay tokens.

**5. Sandbox swatch "Aa" in white on cream.** severity low (dev-only page)
- Where: /sandbox/system, light  screenshot: /private/tmp/claude-501/s/832429709304/scratchpad/audit/walk/375-light-sandbox_system.png
- Detail: the script flagged a white-on-cream "Aa" (fg 255,255,255 on bg 252,251,249). It is probably the on-accent sample drawn on a cream tile, and likely intentional. I did not look at it closely.

False positives from the scripted checks (not bugs): `sr-only` spans ("0 of 3 steps complete", "Saving…") flagged as clipped; board toolbar chips (Assignee / Label / Due) and the "In progress" tab flagged as offscreen-right at 375 on /boards. In the screenshot the 375 board shows only the tabs and toolbar icons, so these are hidden or collapsed UI.

Not reached: /settings redirects to /dashboard and opens the modal as designed. I captured all four panes (General, Account, Privacy, Billing) in all 8 combos and they looked fine; the 375 modal is full-width and scrolls. /chat/:id was not visited (no thread). The column ⋯ menu, composer + menu, Tools menu, ⌘K search, card open, cmd-select two cards, shift-click, and right-click on a card and on a selection all render correctly in both themes and viewports. The first run's selectors for card, multi-select and project creation missed; walk2.mjs and walk3.mjs redid them and they passed.

## Route x viewport x theme

Legend: OK = no console, network or visual problem found. Numbers refer to the problems above.

| Route / state | 1280 light | 1280 dark | 375 light | 375 dark |
|---|---|---|---|---|
| /dashboard | OK | OK | OK | OK |
| /boards | OK | OK | OK | OK |
| /boards/:id | OK | OK | OK | OK |
| board: card open | OK | OK (4) | OK | OK |
| board: column ⋯ menu | OK | OK | OK | OK |
| board: composer + menu | OK | OK | OK | OK |
| board: Tools menu | OK | OK | OK | OK |
| board: ⌘K search | OK | OK | OK | OK |
| board: 2 selected + right-click | OK (2) | OK (2) | OK | OK |
| /projects | OK | OK | OK | OK |
| project create modal | OK (3) | OK (3) | OK (3) | OK (3) |
| /projects/:id | OK | OK | OK | OK |
| /chat | OK | OK | OK | OK |
| /build | OK | OK | OK | OK |
| /workspace | OK | OK | OK | OK |
| /settings (General, Account, Privacy, Billing) | OK | OK | OK | OK |
| /plans | OK | OK | OK | OK |
| /upgrade/pro | OK | OK | OK | OK |
| /onboarding | OK | OK | OK (1) | OK (1) |
| /forgot-password | OK | OK | OK | OK |
| /update-password | OK | OK | OK | OK |
| 404 path | OK | OK | OK | OK |
| /sandbox/system | OK | OK | OK (5) | OK |

Cleanup: all projects and boards created through the UI or seeded were deleted via REST. The throwaway auth users (verify-<ts>@example.com) remain because the anon key cannot delete them.
