import { useRef, useState } from 'react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import Input from '../ui/Input'
import { DIALOG_PANEL, DIALOG_TITLE, DIALOG_ACTIONS } from '../../constants/dialogStyles'

// Rename a chat from a list's ⋯ menu. Built like RenameCardDialog; mounted
// fresh for each rename, so the field starts from the current title.
export default function RenameChatDialog({ open = true, title: current, onSave, onClose }) {
  const [title, setTitle] = useState(current)
  const inputRef = useRef(null)
  const trimmed = title.trim()

  const submit = (e) => {
    e.preventDefault()
    if (!trimmed) return
    if (trimmed !== current) onSave(trimmed)
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      contentClassName="grid items-center justify-items-center overflow-y-auto md:p-10 p-4"
      initialFocusRef={inputRef}
    >
      <form onSubmit={submit} className={`${DIALOG_PANEL} flex flex-col text-left p-6 max-sm:p-5 w-[400px] max-w-[calc(100vw-2rem)]`}>
        <h2 className={`${DIALOG_TITLE} mb-4`}>Rename thread</h2>
        <Input
          ref={inputRef}
          variant="large"
          aria-label="Thread title"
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
