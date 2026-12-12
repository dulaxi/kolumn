import { File, FilePdf, FileImage, X } from '@phosphor-icons/react'
import { CARD_TOKEN, PLAIN_TOKEN } from '../../../constants/composer'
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

/**
 * What the bar is asking about, before the text: picked and dropped cards
 * (mauve: you chose them) and attached files (neutral; a spinner while the
 * upload runs). The X removes the chip.
 */
export default function ComposerChips({ cards, files, onRemoveCard, onRemoveFile }) {
  if (!cards.length && !files.length) return null
  return (
    <div className="flex flex-wrap items-center gap-1 shrink-0 max-w-[55%] min-h-7 pl-1" data-composer-chips>
      {cards.map((c) => (
        <span key={c.id} className={CARD_TOKEN}>
          <span className="truncate max-w-[160px]">{c.title}</span>
          <Remove label={`Remove ${c.title}`} onClick={() => onRemoveCard(c.id)} />
        </span>
      ))}
      {files.map((f) => (
        <span key={f.key} className={PLAIN_TOKEN}>
          {f.uploading ? <Spinner size={16} /> : fileIcon(f)}
          <span className="truncate max-w-[160px]">{f.name}</span>
          <Remove label={`Remove ${f.name}`} onClick={() => onRemoveFile(f.key)} />
        </span>
      ))}
    </div>
  )
}
