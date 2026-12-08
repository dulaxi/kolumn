import { useState } from 'react'
import Button from '../ui/Button'
import SettingsSection from '../settings/SettingsSection'
import SettingsRow from '../settings/SettingsRow'

// Settings vocabulary (DESIGN.md §4, round 2): a settings row with 28px
// buttons, like Settings → Account → Danger zone. Deleting is red; leaving
// stays secondary until it is confirmed.
export default function WorkspaceDangerZone({ isOwner, onDelete, onLeave }) {
  const [confirm, setConfirm] = useState(false)

  const action = isOwner ? onDelete : onLeave
  const title = isOwner ? 'Delete workspace' : 'Leave workspace'
  const description = isOwner
    ? 'This permanently removes the workspace and unlinks its boards. This cannot be undone.'
    : "You'll lose access to all boards in this workspace."
  const confirmLabel = isOwner ? 'Confirm delete' : 'Confirm leave'

  return (
    <SettingsSection title="Danger zone" as="h2">
      <SettingsRow title={title} description={description}>
        {confirm ? (
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => setConfirm(false)}>Cancel</Button>
            <Button variant="destructive" size="sm" onClick={action}>{confirmLabel}</Button>
          </div>
        ) : (
          <Button variant={isOwner ? 'destructive' : 'secondary'} size="sm" onClick={() => setConfirm(true)}>
            {title}
          </Button>
        )}
      </SettingsRow>
    </SettingsSection>
  )
}
