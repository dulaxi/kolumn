import { Link } from 'react-router-dom'
import { ArrowRight, Check } from '@phosphor-icons/react'
import LetterWave from './ui/LetterWave'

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
  // and 24 → 32, tokens in index.css), 40px CTA with 17px text. The in-app
  // picker keeps the product's 12px card.
  const wrapperClasses = [
    isPicker ? 'relative rounded-xl p-7 flex flex-col text-left' : 'relative rounded-(--plan-card-radius) p-(--plan-card-pad) flex flex-col text-left',
    plan.primaryCta ? 'border-2' : 'border',
    plan.ghost
      ? 'bg-[var(--surface-page)] border-[var(--color-sand)]'
      : plan.primaryCta
      ? 'bg-[var(--color-mauve-cream)] border-[var(--color-ink)]'
      : 'bg-[var(--surface-card)] border-[var(--color-sand)]',
    className,
  ].filter(Boolean).join(' ')

  // `mt-auto` pushes the CTA to the bottom of the flex column so all
  // three cards' buttons line up on the same baseline even when
  // bullet counts differ between tiers.
  const ctaBaseClasses = [
    'mt-auto inline-flex items-center justify-center gap-2 font-medium transition-[color,background-color,border-color,box-shadow]',
    isPicker ? 'h-11 rounded-[0.6rem] text-base' : 'h-10 px-6 rounded-lg text-[17px]',
    plan.primaryCta
      ? 'bg-[var(--text-primary)] text-white hover:shadow-[0_0_0_2px_var(--text-primary)]'
      : 'bg-[var(--surface-hover)] text-[var(--text-primary)] border border-[var(--color-sand)] hover:border-[var(--text-primary)]',
    'disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[var(--surface-hover)]',
  ].join(' ')

  return (
    <div className={wrapperClasses}>
      {plan.badge && (
        <span className="absolute top-4 right-4 font-mono text-[11px] uppercase tracking-[0.06em] px-2 py-1 rounded-md bg-[var(--accent-lime-wash)] text-[var(--accent-lime-text)]">
          {plan.badge}
        </span>
      )}
      {TopIcon && (
        <div className="mb-5">
          <TopIcon size={56} weight="duotone" className={plan.topIconClass} />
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
            <Check size={isPicker ? 14 : 16} weight="bold" className="mt-1 text-[var(--color-logo)] shrink-0" />
            <span>{bullet}</span>
          </li>
        ))}
      </ul>

      {isPicker ? (
        <button
          type="button"
          onClick={() => onSelect?.(plan.id)}
          disabled={disabled || loading || plan.comingSoon}
          aria-label={plan.comingSoon ? 'Coming soon' : plan.cta}
          aria-busy={loading || undefined}
          className={ctaBaseClasses}
          style={loading ? { opacity: 1 } : undefined}
        >
          {loading ? (
            <>
              <span className="sr-only">Setting up</span>
              <LetterWave text="Setting up" />
            </>
          ) : plan.comingSoon ? (
            'Coming soon'
          ) : (
            <>
              {plan.cta}
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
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
