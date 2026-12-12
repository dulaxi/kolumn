import { FilePdf, FileImage, FileText } from '@phosphor-icons/react'
import { HOVER_REVEAL } from '../../constants/buttonStyles'

// Shared by the context rows (Projects rail, project page, board panel) and
// the New project dialog, so the two can't drift apart again.

// A --border-subtle hairline under each row but the last (DESIGN.md §4
// "Settings rows": 12px above and below, a hairline between rows).
export const CONTEXT_HAIRLINE = 'shadow-[inset_0_-1px_0_var(--border-subtle)]'
export const CONTEXT_ROW = `py-3 ${CONTEXT_HAIRLINE} last:shadow-none`
// The row's head: 16px icon, label, then a 28px control at the right.
export const CONTEXT_ROW_HEAD = 'flex items-center gap-2 h-control'

// One file row (card detail's Files: 32px, 8px hover fill). Pair the remove
// button with SIDEBAR_ICON_BTN + FILE_REMOVE_REVEAL.
export const FILE_ROW =
  'group flex items-center gap-2 h-8 px-2 -mx-2 rounded-lg hover:bg-[var(--fill-ghost-hover)] ' +
  'transition-colors duration-[var(--dur-hover)] ease-hover'
export const FILE_REMOVE_REVEAL = HOVER_REVEAL

export const MAX_INSTRUCTIONS = 20000
export const CONTEXT_FILE_ACCEPT = 'application/pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.md,image/*'

// The glyph for a file's MIME type (a stored row's `mime`, a File's `type`).
export function fileIcon(mime) {
  if (mime === 'application/pdf') return FilePdf
  if (mime?.startsWith('image/')) return FileImage
  return FileText
}
