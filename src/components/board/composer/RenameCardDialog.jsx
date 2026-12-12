import { useEffect, useRef, useState } from 'react'
import Modal from '../../ui/Modal'
import Button from '../../ui/Button'
import Input from '../../ui/Input'
import { DIALOG_PANEL, DIALOG_ACTIONS } from '../../../constants/dialogStyles'
import { useBoardStore } from '../../../store/boardStore'

export default function RenameCardDialog({ cardId, open, onClose }) {
  const current = useBoardStore((s) => s.cards[cardId]?.title ?? '')
  const [title, setTitle] = useState(current)
  const inputRef = useRef(null)

  // CardContextMenu mounts this fresh for each rename, so the state above
  // already starts from the card's title; this re-syncs it if the dialog is
  // reopened, or pointed at another card, while still mounted.
  useEffect(() => {
    if (open) setTitle(current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, cardId])

  const trimmed = title.trim()

  const submit = (e) => {
    e.preventDefault()
    if (!trimmed) return
    if (trimmed !== current) useBoardStore.getState().updateCard(cardId, { title: trimmed })
    onClose?.()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      contentClassName="grid items-center justify-items-center overflow-y-auto md:p-10 p-4"
      initialFocusRef={inputRef}
    >
      <form onSubmit={submit} className={`${DIALOG_PANEL} flex flex-col text-left p-6 max-sm:p-5 w-full max-w-md`}>
        <h2 className="text-heading font-semibold text-[var(--text-primary)] mb-4">Rename card</h2>
        <Input
          ref={inputRef}
          variant="large"
          aria-label="Card title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <div className={`mt-6 ${DIALOG_ACTIONS}`}>
          <Button size="sm" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" size="sm" disabled={!trimmed}>Save</Button>
        </div>
      </form>
    </Modal>
  )
}
