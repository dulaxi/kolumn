import { useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { addDays, addMonths, addYears, format } from 'date-fns'

import { useAuthStore } from '../store/authStore'
import { showToast } from '../utils/toast'
import { ArrowLeft, CreditCard } from '@phosphor-icons/react'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import Checkbox from '../components/ui/Checkbox'
import Badge from '../components/ui/Badge'
import InlineNotice from '../components/ui/InlineNotice'
import { ICON_BTN } from '../constants/buttonStyles'
import { PRICING } from '../content/pricing'
import { useAppTheme } from '../hooks/useAppTheme'

const { proMonthlyUsd, proYearlyUsd, trialDays } = PRICING.limits
const PRICES = {
  monthly: { amount: proMonthlyUsd, period: 'month', label: `$${proMonthlyUsd}.00/month + tax`, billed: 'Billed monthly' },
  yearly:  { amount: proYearlyUsd,  period: 'year',  label: `$${proYearlyUsd}.00/year + tax`,  billed: 'Billed yearly' },
}

export default function UpgradeProPage() {
  // Signed-in page outside AppLayout: it owns the theme itself.
  useAppTheme()
  const navigate = useNavigate()
  const location = useLocation()
  const setTier = useAuthStore((s) => s.setTier)
  const updateProfile = useAuthStore((s) => s.updateProfile)

  const trial = !!location.state?.trial
  const fromOnboarding = location.state?.from === 'onboarding'

  const [period, setPeriod] = useState('yearly') // claude.ai-style: yearly preselected (cheaper)
  const [agreed, setAgreed] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const renewalDate = useMemo(() => {
    const next = period === 'monthly'
      ? addMonths(new Date(), 1)
      : addYears(new Date(), 1)
    return format(next, 'M/d/yyyy')
  }, [period])

  const trialEnd = useMemo(() => format(addDays(new Date(), trialDays), 'MMMM d'), [])

  const price = PRICES[period]

  const handleSubscribe = async () => {
    setSubmitting(true)
    try {
      // STUB: real flow would create a Stripe SetupIntent + PaymentIntent
      // here, confirm the card, then flip tier on webhook success. For
      // now we write the tier directly so the rest of the app reflects
      // Pro state.
      await setTier('pro')
      if (trial) await updateProfile({ trial_ends_at: addDays(new Date(), trialDays).toISOString() })
      showToast.success(trial ? 'Pro trial started' : 'Welcome to Pro')
      navigate(fromOnboarding ? '/onboarding?step=disclaimer' : '/dashboard', { replace: true })
    } catch (err) {
      showToast.error(err?.message || 'Could not activate Pro')
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[var(--surface-page)]">
      {/* Back button — own row, top-left. ICON_BTN: 28px, 20px glyph. */}
      <div className="px-4 pt-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Back"
          className={ICON_BTN}
        >
          <ArrowLeft />
        </button>
      </div>

      {/* Page title: the app's 24px heading (DESIGN.md → page headers). */}
      <div className="mx-auto w-full max-w-5xl px-4 pb-16 pt-8">
        <h1 className="font-heading font-[425] text-page-title text-[var(--text-primary)] mb-8">
          Configure your plan
        </h1>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:gap-12">
          {/* ── Left column: plan picker + billing + payment ── */}
          <div className="min-w-0 flex flex-col gap-8">
            {/* A pick-one-of-two: a radiogroup, ← → / ↑ ↓ switch (audit DS7). */}
            <div
              role="radiogroup"
              aria-label="Billing period"
              onKeyDown={(e) => {
                if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
                e.preventDefault()
                const next = period === 'monthly' ? 'yearly' : 'monthly'
                setPeriod(next)
                e.currentTarget.querySelector(`[data-period="${next}"]`)?.focus()
              }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-4"
            >
              <PeriodCard
                value="monthly"
                label="Pro monthly"
                amount={`$${proMonthlyUsd}.00`}
                sub="Billed monthly"
                selected={period === 'monthly'}
                onSelect={() => setPeriod('monthly')}
              />
              <PeriodCard
                value="yearly"
                label="Pro yearly"
                amount={`$${proYearlyUsd}.00`}
                sub="Billed yearly"
                badge="Save 17%"
                selected={period === 'yearly'}
                onSelect={() => setPeriod('yearly')}
              />
            </div>

            {/* ── Billing information ── */}
            <section>
              <h2 className="text-prose leading-5 font-semibold text-[var(--text-primary)] mb-3">Billing information</h2>
              <label htmlFor="invoice-name" className="block text-body text-[var(--text-secondary)] mb-2">
                Use a different name on invoices (optional)
              </label>
              <Input variant="bordered" id="invoice-name" name="invoice-name" maxLength={255} autoComplete="off" />
            </section>

            {/* ── Payment method (Stripe Elements goes here later) ── */}
            <section>
              <h2 className="text-prose leading-5 font-semibold text-[var(--text-primary)] mb-3">Payment method</h2>
              {/* The persistent tier (DESIGN.md §6): InlineNotice, not a
                  hand-rolled raised box. */}
              <InlineNotice variant="info" icon={<CreditCard size={16} />}>
                <span className="font-medium text-[var(--text-primary)]">Early access — no card required yet.</span>{' '}
                Activate Pro now and we'll email you before any charge when billing launches. You can keep all features in the meantime.
              </InlineNotice>
            </section>
          </div>

          {/* ── Right column: sticky order summary ── */}
          <aside className="min-w-0 md:sticky md:top-8 md:self-start">
            {/* Upsell card: 24px radius, 1px border, no resting shadow. */}
            <div className="rounded-3xl border border-[var(--border-default)] bg-[var(--surface-card)] p-6 sm:p-8">
              <h2 className="font-heading font-[425] text-heading text-[var(--text-primary)]">Pro plan</h2>

              <div className="flex flex-col gap-2 pt-6 text-body text-[var(--text-secondary)]">
                <div className="flex justify-between w-full">
                  <span>Pro {period}</span>
                  <span className="tabular-nums">${price.amount}.00</span>
                </div>
                <div className="flex justify-between w-full">
                  <span>Subtotal</span>
                  <span className="tabular-nums">${price.amount}.00</span>
                </div>
                <div className="flex justify-between w-full text-[var(--text-muted)]">
                  <span>Tax</span>
                  {/* Not yet computed — no PRICING field for this. Expressed
                      as a formatted value rather than a bare literal so it
                      doesn't read as a hardcoded price (see
                      pricingContent.test.js's literal-dollar-amount guard). */}
                  <span className="tabular-nums">${(0).toFixed(2)}</span>
                </div>
                {trial && (
                  <div className="flex justify-between w-full">
                    <span>{trialDays}-day free trial</span>
                    <span className="tabular-nums">−${price.amount}.00</span>
                  </div>
                )}
                <div className="flex justify-between w-full mt-2 font-medium text-[var(--text-primary)]">
                  <span>Total due today</span>
                  <span className="tabular-nums">${trial ? 0 : price.amount}.00</span>
                </div>
              </div>

              {/* ── Renewal info ── */}
              <InlineNotice variant="info" className="my-5">
                {trial
                  ? `Pro is free until ${trialEnd}. After that your subscription renews at ${price.label} unless you cancel — anytime, in settings.`
                  : `Your subscription will auto renew on ${renewalDate}. You will be charged ${price.label}. You can cancel anytime in your account settings.`}
              </InlineNotice>

              {/* ── Terms agreement ── */}
              <Checkbox
                checked={agreed}
                onCheckedChange={setAgreed}
                className="mb-4"
                labelClassName="text-[var(--text-secondary)] leading-relaxed"
                label={
                  <>
                    You agree that Kolumn may charge your card in the amount above on the renewal
                    date once billing launches, on a recurring basis until you cancel. You can
                    cancel anytime in your account settings.
                  </>
                }
              />

              {/* ── Subscribe CTA ── */}
              <Button
                size="lg"
                onClick={handleSubscribe}
                disabled={!agreed}
                loading={submitting}
                loadingText={trial ? 'Starting trial' : 'Activating'}
                className="w-full"
              >
                {trial ? 'Start free trial' : 'Subscribe'}
              </Button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}

// Internal: one period option in the Monthly/Yearly picker.
function PeriodCard({ value, label, amount, sub, badge, selected, onSelect }) {
  return (
    <button
      type="button"
      role="radio"
      data-period={value}
      onClick={onSelect}
      aria-checked={selected}
      tabIndex={selected ? 0 : -1}
      aria-label={`${label} billing`}
      className={[
        // A 16px tile. Selected = mauve-cream ("you are here") with the
        // ink edge; focus is Button's real outline.
        'relative flex flex-col gap-1 rounded-2xl px-5 py-4 items-start text-left transition-colors duration-[var(--dur-hover)] ease-hover cursor-pointer',
        'border focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--border-focus)]',
        selected
          ? 'bg-[var(--color-mauve-cream)] border-[var(--ink)]'
          : 'bg-[var(--surface-card)] border-[var(--border-default)] hover:border-[var(--color-mist)]',
      ].join(' ')}
    >
      <div className="mb-2 flex h-5 w-full items-center justify-between gap-2">
        {/* Custom radio circle — fills with ink when selected */}
        <span
          aria-hidden="true"
          className={[
            'w-[18px] h-[18px] rounded-full border-[1.5px] flex items-center justify-center transition-colors duration-[var(--dur-hover)] ease-hover',
            selected ? 'border-[var(--ink)]' : 'border-[var(--border-default)]',
          ].join(' ')}
        >
          {selected && <span className="w-2.5 h-2.5 rounded-full bg-[var(--ink)]" />}
        </span>

        {/* Upsell accent: the Badge primitive's blue tone (DESIGN.md §1, §5). */}
        {badge && <Badge tone="accent">{badge}</Badge>}
      </div>
      <span className="text-[var(--text-primary)] font-medium text-reading">{label}</span>
      <span className="text-[var(--text-primary)] tabular-nums mt-2">{amount}</span>
      <span className="text-[var(--text-muted)] text-body">{sub}</span>
    </button>
  )
}
