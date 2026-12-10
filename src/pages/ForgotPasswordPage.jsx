import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { usePublicTheme } from '../hooks/usePublicTheme'
import { ArrowLeft, Envelope } from '@phosphor-icons/react'
import KolumnLockup from '../components/layout/KolumnLockup'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import InlineNotice from '../components/ui/InlineNotice'
import FieldError from '../components/ui/FieldError'
import { isValidEmail, EMAIL_INVALID_MESSAGE } from '../utils/validation'

export default function ForgotPasswordPage() {
  // Public auth page: pinned light, applied on mount (see usePublicTheme).
  usePublicTheme()
  const [email, setEmail] = useState('')
  // Field-scoped: a malformed address is about the input. `error` stays for
  // form-scoped failures — rate limiting, network, anything the API returns
  // that isn't the address being wrong.
  const [emailError, setEmailError] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const resetPassword = useAuthStore((s) => s.resetPassword)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setEmailError('')
    if (!isValidEmail(email)) {
      setEmailError(EMAIL_INVALID_MESSAGE)
      return
    }
    setLoading(true)
    try {
      await resetPassword(email)
      setSent(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[var(--surface-raised)] flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-3"><KolumnLockup text={20} /></div>
          <h1 className="text-page-title font-light tracking-tight text-[var(--text-primary)] font-logo">Reset password</h1>
          <p className="text-body text-[var(--text-secondary)] mt-1">
            {sent ? 'Check your email for a reset link' : 'Enter your email to receive a reset link'}
          </p>
        </div>

        {sent ? (
          <div className="bg-[var(--surface-card)] border border-[var(--border-default)] rounded-xl p-6 shadow-sm text-center">
            <div className="w-12 h-12 rounded-full bg-[var(--accent-lime-wash)] flex items-center justify-center mx-auto mb-3">
              <Envelope className="w-8 h-8 text-[var(--color-lime-dark)]" />
            </div>
            <p className="text-body text-[var(--text-secondary)] mb-4">
              We sent a password reset link to <span className="font-medium text-[var(--text-primary)]">{email}</span>. Click the link in the email to set a new password.
            </p>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-body font-medium text-[var(--color-lime-dark)] hover:text-[var(--color-lime-dark)]"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to sign in
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="bg-[var(--surface-card)] border border-[var(--border-default)] rounded-xl p-6 shadow-sm space-y-4">
            {/* noValidate on the form above: type="email" + required makes
                the browser block submit and show its native tooltip, so our
                check never runs and FieldError never renders. */}
            {error && (
              <InlineNotice variant="error">{error}</InlineNotice>
            )}

            <div>
              <label className="text-caption font-medium text-[var(--text-secondary)] mb-1 block">Email</label>
              <Input variant="bordered"
                type="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); if (emailError) setEmailError('') }}
                required
                autoFocus
                error={!!emailError}
                aria-invalid={!!emailError}
                placeholder="you@example.com"
              />
              <FieldError>{emailError}</FieldError>
            </div>

            <Button
              type="submit"
              size="lg"
              loading={loading}
              loadingText="Sending"
              className="w-full"
            >
              <Envelope className="w-4 h-4" />
              Send reset link
            </Button>
          </form>
        )}

        <p className="text-center text-body text-[var(--text-secondary)] mt-4">
          <Link to="/" className="text-[var(--color-lime-dark)] hover:text-[var(--color-lime-dark)] font-medium">
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
