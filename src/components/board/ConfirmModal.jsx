import { useRef } from 'react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import { DIALOG_PANEL, DIALOG_TITLE, DIALOG_ACTIONS } from '../../constants/dialogStyles'

export default function ConfirmModal({ open = true, title, message, confirmLabel = 'Delete', onConfirm, onCancel }) {
  const confirmRef = useRef(null)

  return (
    <Modal
      open={open}
      onClose={onCancel}
      role="alertdialog"
      ariaLabelledBy="confirm-title"
      ariaDescribedBy="confirm-message"
      initialFocusRef={confirmRef}
    >
      {/* The surface is the shared dialog (constants/dialogStyles.js), the
          same as every other modal in the app. It used to carry a
          full red border, a red title and a warning glyph, which made the
          panel shout before you had read what it was asking. Red is reserved
          for destructive *intent*, and that intent now lives in exactly one
          place: the confirm button. The title says what will happen and the
          button says what it does, so an icon repeating "careful" adds
          nothing. */}
      <div
        className={`${DIALOG_PANEL} w-[400px] max-w-[calc(100vw-2rem)] p-6`}
      >
        <h3 id="confirm-title" className={`${DIALOG_TITLE} mb-2`}>{title}</h3>
        <p id="confirm-message" className="text-body text-[var(--text-secondary)] mb-6">{message}</p>
        <div className={DIALOG_ACTIONS}>
          <Button size="sm" variant="secondary" onClick={onCancel}>Cancel</Button>
          <Button ref={confirmRef} size="sm" variant="destructive" onClick={onConfirm}>{confirmLabel}</Button>
        </div>
      </div>
    </Modal>
  )
}
