import { DIALOG_PANEL, DIALOG_ACTIONS } from '../../../constants/dialogStyles'
import Modal from '../../ui/Modal'
import Button from '../../ui/Button'

/** What a connector item says today: it isn't built yet. */
export default function ConnectorDialog({ name, onClose }) {
  return (
    <Modal
      open={Boolean(name)}
      onClose={onClose}
      contentClassName="grid items-center justify-items-center overflow-y-auto md:p-10 p-4"
    >
      <div className={`${DIALOG_PANEL} flex flex-col gap-3 text-left p-6 max-sm:p-5 w-full max-w-md`}>
        <h2 className="text-heading font-semibold text-[var(--text-primary)]">{name} isn’t connected yet</h2>
        <p className="text-prose text-[var(--text-secondary)]">
          Connectors are coming. When they land, you’ll pick emails, files or events here and they’ll join this request.
        </p>
        <div className={DIALOG_ACTIONS}>
          <Button size="sm" onClick={onClose}>Got it</Button>
        </div>
      </div>
    </Modal>
  )
}
