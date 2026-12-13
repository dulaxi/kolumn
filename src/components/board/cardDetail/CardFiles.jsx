import { X } from '@phosphor-icons/react'
import { showToast } from '../../../utils/toast'
import { TOUCH_SHOW } from '../../../constants/buttonStyles'
import { focusAfterRemove } from '../../../utils/focusAfterRemove'

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1048576).toFixed(1)} MB`
}

export default function CardFiles({ cardId, attachmentItems, getAttachmentUrl, deleteAttachment }) {
  if (!attachmentItems || attachmentItems.length === 0) return null

  const openFile = async (storage_path) => {
    try {
      const url = await getAttachmentUrl(storage_path)
      if (url) window.open(url, '_blank')
    } catch {
      showToast.error('Failed to open file')
    }
  }

  const handleDelete = async (e, fileId, storagePath) => {
    e.stopPropagation()
    // Focus goes to the next file's delete button, not <body> (A22).
    const btn = e.currentTarget
    focusAfterRemove(btn, { fallback: () => btn.closest('[role="dialog"]') })
    try {
      await deleteAttachment(cardId, fileId, storagePath)
    } catch {
      showToast.error('Failed to delete')
    }
  }

  return (
    <div className="w-full mt-6">
      {/* Section label — same 14px secondary label as Checklist; no rule. */}
      <div className="flex items-center h-7 mb-1">
        <h3 className="text-body font-normal text-[var(--text-secondary)]">Files</h3>
      </div>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-3 mt-1">
        {attachmentItems.map((file) => {
          const ext = (file.file_name || '').split('.').pop()?.toLowerCase() || 'file'
          return (
            <li key={file.id} data-row="" className="relative group/file">
              <button
                type="button"
                onClick={() => openFile(file.storage_path)}
                className="w-full rounded-lg text-left block cursor-pointer transition-colors duration-[var(--dur-hover)] ease-hover flex flex-col justify-between gap-2.5 overflow-hidden px-2.5 py-2 bg-[var(--fill-secondary)] hover:bg-[var(--fill-secondary-hover)] shadow-[var(--overlay-ring)]"
                style={{ height: 120, minWidth: '100%' }}
                aria-label={`${file.file_name}, ${ext}`}
              >
                <div className="flex flex-col gap-1 min-h-0">
                  <h3 className="text-caption break-words text-[var(--text-primary)] line-clamp-3">
                    {file.file_name}
                  </h3>
                  {file.file_size > 0 && (
                    <p className="text-caption line-clamp-1 break-words text-[var(--text-muted)]">
                      {formatFileSize(file.file_size)}
                    </p>
                  )}
                </div>
                <div>
                  <div className="relative flex flex-row items-center gap-1 justify-between">
                    <div className="flex flex-row gap-1 shrink min-w-0">
                      <div className="min-w-0 h-[18px] flex flex-row items-center justify-center gap-0.5 px-1 rounded-md bg-[var(--surface-card)] font-medium">
                        <p className="uppercase truncate text-[var(--text-secondary)] text-micro">{ext}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </button>
              <button
                type="button"
                data-row-remove=""
                onClick={(e) => handleDelete(e, file.id, file.storage_path)}
                aria-label={`Delete ${file.file_name}`}
                className={`absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[var(--surface-card)] shadow-[var(--overlay-ring),var(--shadow-raised)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-danger)] hover:bg-[var(--surface-raised)] opacity-0 group-hover/file:opacity-100 focus-visible:opacity-100 ${TOUCH_SHOW} transition-[color,background-color,opacity] duration-[var(--dur-hover)] ease-hover`}
              >
                <X className="w-4 h-4" />
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
