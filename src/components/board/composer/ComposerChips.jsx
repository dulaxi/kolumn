import { useState } from 'react'
import { File, FilePdf, FileImage, X } from '@phosphor-icons/react'
import { CARD_TOKEN, PLAIN_TOKEN } from '../../../constants/composer'
import { useIsMobile } from '../../../hooks/useMediaQuery'
import { cn } from '../../../utils/cn'
import Menu from '../../ui/Menu'
import { menuRows } from '../../ui/menuKeys'
import Spinner from '../../ui/Spinner'

const fileIcon = (f) =>
  f.mime === 'application/pdf' || /\.pdf$/i.test(f.name) ? <FilePdf size={16} />
    : /^image\//.test(f.mime || '') ? <FileImage size={16} /> : <File size={16} />

const Remove = ({ label, onClick }) => (
  <button
    type="button"
    aria-label={label}
    onClick={onClick}
    className="relative after:absolute after:-inset-1.5 inline-flex items-center justify-center size-4 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] focus-visible:outline focus-visible:outline-1 focus-visible:outline-[var(--fill-accent)] focus-visible:shadow-[var(--focus-halo)]"
  >
    <X size={16} />
  </button>
)

const FOCUS_RING = 'focus-visible:outline focus-visible:outline-1 focus-visible:outline-[var(--fill-accent)] focus-visible:shadow-[var(--focus-halo)]'

// "2 more cards", "1 more file", or "3 more items" when they are mixed.
const moreLabel = (rest) => {
  const kinds = new Set(rest.map((c) => c.kind))
  const noun = kinds.size > 1 ? 'item' : kinds.has('card') ? 'card' : 'file'
  return `${rest.length} more ${noun}${rest.length === 1 ? '' : 's'}`
}

/**
 * What the bar is asking about, before the text: picked and dropped cards
 * (mauve: you chose them) and attached files (neutral; a spinner while the
 * upload runs). The X removes the chip. Under 640px the chips stay on one
 * line: the first chip, then a "+N" chip whose menu (a sheet on a phone)
 * lists the rest, each row removing its card or file.
 */
export default function ComposerChips({ cards, files, onRemoveCard, onRemoveFile, onFocusField }) {
  const phone = useIsMobile()
  const [moreOpen, setMoreOpen] = useState(false)
  if (!cards.length && !files.length) return null

  const chips = [
    ...cards.map((c) => ({ key: `card:${c.id}`, kind: 'card', label: c.title, remove: () => onRemoveCard(c.id) })),
    ...files.map((f) => ({ key: `file:${f.key}`, kind: 'file', label: f.name, file: f, remove: () => onRemoveFile(f.key) })),
  ]
  const shown = phone ? chips.slice(0, 1) : chips
  const rest = phone ? chips.slice(1) : []

  const chip = (c) => (
    <span key={c.key} className={cn(c.kind === 'card' ? CARD_TOKEN : PLAIN_TOKEN, 'min-w-0')}>
      {c.file && (c.file.uploading ? <Spinner size={16} /> : fileIcon(c.file))}
      <span className={cn('truncate', phone ? 'max-w-[120px]' : 'max-w-[160px]')}>{c.label}</span>
      <Remove label={`Remove ${c.label}`} onClick={c.remove} />
    </span>
  )

  // Removing a row keeps the menu open for the next one; focus moves to the
  // row after it (or before it, at the end) so it isn't lost. Removing the
  // last one closes the menu and the +N chip with it: focus goes to the field.
  const removeRow = (c) => (e) => {
    if (rest.length === 1) {
      setMoreOpen(false)
      c.remove()
      onFocusField?.()
      return
    }
    const rows = menuRows(e.currentTarget.closest('[role="menu"]'))
    const i = rows.indexOf(e.currentTarget)
    ;(rows[i + 1] || rows[i - 1])?.focus()
    c.remove()
  }

  return (
    <div
      className={cn(
        'flex items-center gap-1 shrink-0 max-w-[55%] min-h-7 pl-1',
        phone ? 'flex-nowrap min-w-0' : 'flex-wrap',
      )}
      data-composer-chips
    >
      {shown.map(chip)}
      {rest.length > 0 && (
        <Menu
          open={moreOpen}
          onOpenChange={setMoreOpen}
          placement="top-start"
          className="shrink-0"
          panelClassName="w-[260px]"
          panel={rest.map((c) => (
            <Menu.Item key={c.key} icon={<X />} aria-label={`Remove ${c.label}`} onSelect={removeRow(c)}>
              {c.label}
            </Menu.Item>
          ))}
        >
          <button
            type="button"
            aria-label={moreLabel(rest)}
            aria-haspopup="menu"
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen((o) => !o)}
            className={cn(rest.every((c) => c.kind === 'card') ? CARD_TOKEN : PLAIN_TOKEN, 'px-1.5 shrink-0 cursor-pointer', FOCUS_RING)}
          >
            +{rest.length}
          </button>
        </Menu>
      )}
    </div>
  )
}
