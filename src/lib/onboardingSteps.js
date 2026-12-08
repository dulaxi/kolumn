// Pure step-flow rules for /onboarding. Kept out of the component so the
// guard logic is unit-testable without router/auth mocks.

export const STEPS = ['terms', 'details', 'plan', 'upsell', 'disclaimer', 'name', 'role']

// Steps before the account exists. They stay light (like the landing page and
// auth card they come from); from 'plan' on, onboarding follows the app theme.
const PRE_ACCOUNT_STEPS = new Set(['terms', 'details'])

// Is this onboarding step pinned light? Unknown/missing steps resolve to
// 'terms' (see OnboardingPage), so they are pre-account too.
export function isPreAccountStep(step) {
  return !STEPS.includes(step) || PRE_ACCOUNT_STEPS.has(step)
}

// Steps that only make sense with a signed-in user.
const AUTH_STEPS = new Set(['plan', 'upsell', 'disclaimer', 'name', 'role'])

// Where should this visitor actually be? null = current step is fine.
export function resolveStepRedirect(step, { user, profile }) {
  // Already-onboarded users re-entering /onboarding shouldn't be able to
  // land on the plan step and silently re-pick a tier (e.g. downgrading/
  // upgrading an existing Pro user by clicking Team). Bounce them out.
  if (user && profile?.onboarded_at) return 'done'
  if (!user) return AUTH_STEPS.has(step) ? 'terms' : null
  // Signed in: no account creation, and terms only if not yet accepted
  // (OAuth signups skip the pre-signup flow entirely).
  if (step === 'details') return 'plan'
  if (step === 'terms' && profile?.terms_accepted_at) return 'plan'
  return null
}

// Entry point for users bounced into the flow by AppLayout.
export function resumeStep(profile) {
  return profile?.terms_accepted_at ? 'plan' : 'terms'
}
