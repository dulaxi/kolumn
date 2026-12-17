import { useState } from 'react'
import { useAuthStore } from '../../store/authStore'
import { showToast } from '../../utils/toast'
import Input from '../ui/Input'
import FieldError from '../ui/FieldError'
import SettingsSection from './SettingsSection'
import SettingsRow from './SettingsRow'
import PictureRow from './PictureRow'


export default function ProfileSection() {
  const profile = useAuthStore((s) => s.profile)
  const updateProfile = useAuthStore((s) => s.updateProfile)
  const [nameError, setNameError] = useState('')

  const update = async (updates) => {
    try {
      await updateProfile(updates)
      showToast.success('Profile updated')
    } catch {
      showToast.error("Couldn't update profile")
    }
  }

  // The name row reports through the field rather than the shared toast.
  // Clearing the field used to snap the old name back with no explanation —
  // the one moment a person most needs telling why — and a failed save floated
  // away in a toast, by which time your eye has left the box that caused it.
  // The other row (nickname) keeps the toast: they have no
  // single field to blame, and empty is valid for the nickname.
  const updateName = async (next) => {
    setNameError('')
    try {
      await updateProfile({ display_name: next })
      showToast.success('Profile updated')
    } catch {
      setNameError("Couldn't save that. Try again.")
    }
  }

  return (
    <SettingsSection title="Profile">
      <PictureRow />
      <SettingsRow title="Full name" htmlFor="settings-full-name">
        {/* SettingsRow lays its control area out as a horizontal flex row, so
            the input and the error have to be stacked inside a wrapper of
            their own — as direct children they sat side by side, with the
            message beside the field instead of beneath it.

            The wrapper is also what actually sets the width. Input only honours
            wrapperClassName when it renders a wrapper, which it does only for a
            leadingIcon; without one it returns a bare w-full input and the prop
            is silently dropped. Both rows below therefore size from a real
            wrapper, and they must stay the same width as each other. */}
        <div className="w-56">
          <Input
            id="settings-full-name"
            variant="filled"
            key={profile?.display_name || ''}
            defaultValue={profile?.display_name || ''}
            placeholder="Your name…"
            error={!!nameError}
            aria-invalid={!!nameError}
            onChange={() => { if (nameError) setNameError('') }}
            onBlur={(e) => {
              const next = e.target.value.trim()
              if (!next) {
                e.target.value = profile?.display_name || ''
                setNameError('Your name cannot be empty.')
                return
              }
              if (next !== profile?.display_name) updateName(next)
            }}
          />
          <FieldError>{nameError}</FieldError>
        </div>
      </SettingsRow>
      <SettingsRow
        title="Display name"
        description="What the dashboard greeting calls you."
        htmlFor="settings-nickname"
      >
        <div className="w-56">
        <Input
          id="settings-nickname"
          variant="filled"
          key={`nick-${profile?.nickname || ''}`}
          defaultValue={profile?.nickname || ''}
          placeholder="First name…"
          onBlur={(e) => {
            // Empty is valid here — clearing falls back to the first word
            // of the full name in the greeting.
            const next = e.target.value.trim()
            if (next !== (profile?.nickname || '')) update({ nickname: next })
          }}
        />
        </div>
      </SettingsRow>
    </SettingsSection>
  )
}
