import { useState } from 'react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import Input from '../ui/Input'
import InlineNotice from '../ui/InlineNotice'
import { useAuthStore } from '../../store/authStore'
import { deleteAccount } from '../../lib/accountClient'
import { DIALOG_PANEL, DIALOG_TITLE, DIALOG_ACTIONS } from '../../constants/dialogStyles'

export default function DeleteAccountModal({ open, onClose, onDeleted }) {
  const profile = useAuthStore((s) => s.profile)
  const user = useAuthStore((s) => s.user)
  const email = profile?.email || user?.email || ''
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [blockers, setBlockers] = useState(null)
  const [error, setError] = useState(null)

  const reset = () => { setTyped(''); setBlockers(null); setError(null); setBusy(false) }

  // Locked while busy: the delete request is still in flight against the
  // server. If we let Escape/overlay-click/Cancel dismiss the modal here,
  // the pending promise still resolves afterward — either forcing a
  // sign-out + navigation the user never asked for (post-"cancel"), or
  // silently swallowing a failure by calling setError on an unmounted-look
  // hidden modal. So every dismissal path must no-op until busy clears.
  const handleClose = () => {
    if (busy) return
    reset()
    onClose()
  }

  const handleDelete = async () => {
    setBusy(true)
    setError(null)
    setBlockers(null)
    try {
      await deleteAccount()
      onDeleted()
    } catch (err) {
      if (err.blockers) setBlockers(err.blockers)
      else setError(err.message)
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      dismissOnEscape={!busy}
      dismissOnOutside={!busy}
      role="alertdialog"
      ariaLabel="Delete account"
      zIndex={60}
    >
      {/* Same surface as ConfirmModal and every other modal: red is carried by
          the confirm button alone, not by the panel or an icon. */}
      <div className={`${DIALOG_PANEL} w-[400px] max-w-[calc(100vw-2rem)] p-6`}>
        <h3 className={`${DIALOG_TITLE} mb-2`}>Delete account</h3>
        <p className="mb-4 text-body text-[var(--text-secondary)]">
          This permanently deletes your account, boards, cards, and workspaces.
          There is no undo.
        </p>

        {blockers && (
          <InlineNotice variant="danger">
            <strong className="block font-semibold text-[var(--text-primary)]">Transfer or delete these first</strong>
            <span className="text-[var(--text-secondary)]">
              You still own shared items other people are using:{' '}
              {blockers.map((b) => `${b.name} (${b.type})`).join(', ')}
            </span>
          </InlineNotice>
        )}
        {error && <InlineNotice variant="error">{error}</InlineNotice>}

        <label htmlFor="delete-confirm-email" className="mb-1 mt-3 block text-caption text-[var(--text-secondary)]">
          Type your email to confirm
        </label>
        <Input
          id="delete-confirm-email"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder={email}
          variant="filled"
        />
        <div className={`mt-6 ${DIALOG_ACTIONS}`}>
          <Button size="sm" variant="secondary" disabled={busy} onClick={handleClose}>Cancel</Button>
          <Button
            size="sm"
            variant="destructive"
            disabled={typed.trim().toLowerCase() !== email.trim().toLowerCase() || busy}
            loading={busy}
            onClick={handleDelete}
          >
            Delete my account
          </Button>
        </div>
      </div>
    </Modal>
  )
}
