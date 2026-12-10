// The one dialog surface (decided 2026-12-07, claude.ai's Rename dialog,
// measured 1440 dark): 16px radius, the raised card surface, no border — a
// faint inset ring plus the raised shadow draw the edge. 24px padding, 20px
// title, 28px buttons at the right with Cancel (secondary) before the action.
// Every Modal-hosted dialog uses these so they cannot drift apart again.
// 2026-12-10 (picks 22, 23): light dialogs take claude.ai's 8% ring and
// two-layer soft shadow (--shadow-dialog; dark keeps the heavy one), and
// titles drop to claude.ai's weight 520.
export const DIALOG_PANEL =
  'bg-[var(--surface-card)] rounded-2xl shadow-[var(--overlay-ring),var(--shadow-dialog)]'
export const DIALOG_TITLE = 'text-heading font-semibold leading-7 text-[var(--text-primary)]'
export const DIALOG_ACTIONS = 'flex items-center justify-end gap-2'
