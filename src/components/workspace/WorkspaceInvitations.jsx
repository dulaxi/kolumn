import { useState } from 'react'
import { Envelope, X } from '@phosphor-icons/react'
import Button from '../ui/Button'
import Input from '../ui/Input'
import FieldError from '../ui/FieldError'
import { isValidEmail, EMAIL_INVALID_MESSAGE } from '../../utils/validation'
import { ROW_ICON_BTN } from '../../constants/buttonStyles'
import SettingsSection from '../settings/SettingsSection'
import Tooltip from '../ui/Tooltip'

const ROW = 'flex items-center gap-3 py-3 border-t border-[var(--border-subtle)] first:border-t-0'

export default function WorkspaceInvitations({ sentInvitations, onInvite, onCancelInvitation }) {
  const [email, setEmail] = useState('')
  const [inviting, setInviting] = useState(false)
  const [emailError, setEmailError] = useState('')

  // The await used to sit bare: a rejection escaped as an unhandled promise,
  // setInviting(false) never ran, and the button stayed on "Sending" with the
  // address still in the box and no way to try again. There was also no format
  // check, so a typo produced the browser's native tooltip rather than ours.
  const handleInvite = async (e) => {
    e.preventDefault()
    const trimmed = email.trim().toLowerCase()
    if (!trimmed) return
    if (!isValidEmail(trimmed)) {
      setEmailError(EMAIL_INVALID_MESSAGE)
      return
    }
    setEmailError('')
    setInviting(true)
    try {
      await onInvite(trimmed)
      setEmail('')
    } catch {
      setEmailError("Couldn't send that invite. Try again.")
    } finally {
      setInviting(false)
    }
  }

  return (
    <SettingsSection
      as="h2"
      title="Invite members"
      description="Enter an email. They'll join the workspace next time they sign in."
    >
      {/* noValidate: type="email" + the browser's own constraint check would
          block submit and show a native tooltip before our validation runs.
          Settings controls: a 28px filled field beside a 28px button. */}
      <form onSubmit={handleInvite} noValidate className="mt-2 flex items-center gap-2">
        <Input
          variant="filled"
          type="email"
          value={email}
          onChange={(e) => { setEmail(e.target.value); if (emailError) setEmailError('') }}
          placeholder="teammate@example.com"
          aria-label="Invite by email"
          leadingIcon={<Envelope size={16} />}
          wrapperClassName="flex-1"
          error={!!emailError}
          aria-invalid={!!emailError}
        />
        <Button
          type="submit"
          size="sm"
          disabled={!email.trim() || inviting}
          loading={inviting}
          loadingText="Sending"
          className="whitespace-nowrap"
        >
          Send invite
        </Button>
      </form>
      <FieldError>{emailError}</FieldError>

      {sentInvitations.length > 0 && (
        <div className="mt-4">
          {/* Group label: 12px muted, sentence case (the notifications' and
              search's section labels). */}
          <div className="pb-1 text-caption text-[var(--text-muted)]">Pending invitations</div>
          <ul>
            {sentInvitations.map((inv) => (
              <li key={inv.id} className={ROW}>
                <div data-icon-exempt="placeholder" className="h-8 w-8 rounded-full flex items-center justify-center shrink-0 bg-[var(--surface-hover)] text-[var(--text-muted)]">
                  <Envelope size={16} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-body text-[var(--text-primary)] truncate">{inv.invited_email}</div>
                  <div className="text-body text-[var(--text-muted)]">Pending</div>
                </div>
                <Tooltip content="Cancel invitation">
                  <button
                    type="button"
                    onClick={() => onCancelInvitation(inv.id)}
                    aria-label="Cancel invitation"
                    className={ROW_ICON_BTN}
                  >
                    <X />
                  </button>
                </Tooltip>
              </li>
            ))}
          </ul>
        </div>
      )}
    </SettingsSection>
  )
}
