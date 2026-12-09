import { Link } from 'react-router-dom'
import { ArrowRight, Check } from '@phosphor-icons/react'
import Button from './ui/Button'

// Visual pricing card. Two modes share the same content (icon, name,
// tagline, price, inherits-from preamble, feature bullets) and the
// same per-tier styling (Pro's heavy border, Free's transparent bg,
// etc.) — they differ only in what the bottom CTA does:
//
//   mode="landing" (default)
//     - CTA is a <Link> to /onboarding with text from plan.cta
//
//   mode="picker"
//     - CTA is a <button> that calls onSelect(plan.id) so the parent
//       can commit the tier and navigate. CTA text is
//       "Continue with {plan.name}" so the choice is unambiguous.
//     - loading={true} spins the CTA on the actively-committing card.
//     - disabled={true} on every other card while one is committing,
//       so the user can't double-fire mid-flight.
export default function PlanCard({
  plan,
  mode = 'landing',
  onSelect,
  loading = false,
  disabled = false,
  className = '',
}) {
  const TopIcon = plan.topIcon
  const isPicker = mode === 'picker'
  // Landing runs the marketing type scale (16px details); the in-app picker
  // stays at the product's 14px body size.
  const detail = isPicker ? 'text-sm' : 'text-base'

  // Marketing cards follow claude.com's plan cards (DESIGN.md §9,
  // 2026-12-07): corners and padding scale with the viewport (16.5 → 24
  // and 24 → 32, tokens in index.css), 40px CTA with 17px text.
  //
  // The in-app picker (onboarding + /plans) follows claude.ai's measured
  // plan card (DESIGN.md §3, 2026-12-08): 24px radius, 1px border, 24 → 32
  // padding, a 40px Button. Every card is the same surface; Pro is set apart
  // by the blue upsell accent (icon + badge) and the ink CTA, not by a
  // heavier border or a mauve fill (mauve-cream means "selected").
  const wrapperClasses = isPicker
    ? [
        'relative rounded-3xl p-6 sm:p-8 flex flex-col text-left border border-[var(--border-default)]',
        plan.ghost ? 'bg-[var(--surface-page)]' : 'bg-[var(--surface-card)]',
        className,
      ].filter(Boolean).join(' ')
    : [
        'relative rounded-(--plan-card-radius) p-(--plan-card-pad) flex flex-col text-left',
        plan.primaryCta ? 'border-2' : 'border',
        plan.ghost
          ? 'bg-[var(--surface-page)] border-[var(--color-sand)]'
          : plan.primaryCta
          ? 'bg-[var(--color-mauve-cream)] border-[var(--ink)]'
          : 'bg-[var(--surface-card)] border-[var(--color-sand)]',
        className,
      ].filter(Boolean).join(' ')

  // `mt-auto` pushes the CTA to the bottom of the flex column so all
  // three cards' buttons line up on the same baseline even when
  // bullet counts differ between tiers. (Landing only — the picker uses
  // Button.)
  const ctaBaseClasses = [
    'mt-auto inline-flex items-center justify-center gap-2 font-medium transition-[color,background-color,border-color,box-shadow]',
    'h-10 px-6 rounded-lg text-[17px]',
    plan.primaryCta
      ? 'bg-[var(--ink)] text-white hover:shadow-[0_0_0_2px_var(--ink)]'
      : 'bg-[var(--surface-hover)] text-[var(--text-primary)] border border-[var(--color-sand)] hover:border-[var(--ink)]',
    'disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[var(--surface-hover)]',
  ].join(' ')

  // Picker: Pro's accent is the blue upsell hue (DESIGN.md §1); the other
  // tiers' icons stay ink.
  const pickerAccent = isPicker && plan.primaryCta
  const badgeClasses = pickerAccent
    ? 'bg-[var(--label-blue-bg)] text-[var(--text-accent)]'
    : 'bg-[var(--accent-lime-wash)] text-[var(--accent-lime-text)]'
  const topIconClass = isPicker
    ? (pickerAccent ? 'text-[var(--text-accent)]' : 'text-[var(--text-primary)]')
    : plan.topIconClass

  return (
    <div className={wrapperClasses}>
      {plan.badge && (
        // Sentence case in the body face (owner's pick, 2026-12-09); was 11px
        // mono capitals, which read as a code label.
        <span className={`absolute top-4 right-4 text-xs font-medium px-2 py-1 rounded-md ${badgeClasses}`}>
          {plan.badge}
        </span>
      )}
      {TopIcon && (
        <div className="mb-5">
          <TopIcon size={48} className={topIconClass} />
        </div>
      )}

      <h3 className={`${isPicker ? 'text-3xl' : 'text-[32px]'} font-normal tracking-tight text-[var(--text-primary)] font-logo`}>
        {plan.name}
      </h3>
      <p className={`${detail} text-[var(--text-secondary)] mb-6`}>{plan.tagline}</p>

      <div className="flex items-baseline gap-1.5 mb-2">
        <span className="text-4xl font-normal text-[var(--text-primary)] font-logo">
          {plan.price}
        </span>
        {plan.period && <span className={`${detail} text-[var(--text-muted)]`}>/ {plan.period}</span>}
      </div>
      {plan.caption ? (
        <p className="text-sm text-[var(--text-muted)] mb-6">{plan.caption}</p>
      ) : (
        <div className="mb-4" />
      )}

      {plan.inheritsFrom && (
        <p className={`${detail} font-semibold text-[var(--text-primary)] mb-2`}>
          Everything in {plan.inheritsFrom}, plus:
        </p>
      )}

      <ul className={`space-y-2.5 ${detail} text-[var(--text-secondary)] mb-8`}>
        {plan.bullets.map((bullet) => (
          <li key={bullet} className="flex items-start gap-2">
            <Check
              size={16}
              className={`mt-1 shrink-0 ${isPicker ? 'text-[var(--text-secondary)]' : 'text-[var(--color-logo)]'}`}
            />
            <span>{bullet}</span>
          </li>
        ))}
      </ul>

      {isPicker ? (
        <Button
          variant={plan.primaryCta ? 'primary' : 'secondary'}
          size="xl"
          onClick={() => onSelect?.(plan.id)}
          disabled={disabled || plan.comingSoon}
          loading={loading}
          loadingText="Setting up"
          aria-label={plan.comingSoon ? 'Coming soon' : plan.cta}
          className="mt-auto w-full"
        >
          {plan.comingSoon ? (
            'Coming soon'
          ) : (
            <>
              {plan.cta}
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </Button>
      ) : plan.ctaTo?.startsWith('mailto:') ? (
        <a href={plan.ctaTo} className={ctaBaseClasses}>
          {plan.cta}
          <ArrowRight className="w-4 h-4" />
        </a>
      ) : (
        <Link to={plan.ctaTo || '/onboarding'} className={ctaBaseClasses}>
          {plan.cta}
          <ArrowRight className="w-4 h-4" />
        </Link>
      )}
    </div>
  )
}
