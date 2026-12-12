import { Link } from 'react-router-dom'
import Button from '../ui/Button'

// One call to action from content data — `{ label, to }` (a route, or an
// in-page `#anchor`) or `{ label, href }` (mailto:, an outside page) — drawn
// as the marketing CTA button (`Button size="cta"`, DESIGN.md §9).
export default function MarketingAction({ action, variant = 'primary', size = 'cta', className }) {
  const { label, to, href } = action
  const target = to ?? href
  const isRoute = typeof target === 'string' && target.startsWith('/') && !target.startsWith('//')
  return (
    <Button asChild variant={action.variant || variant} size={size} className={className}>
      {isRoute ? <Link to={target}>{label}</Link> : <a href={target}>{label}</a>}
    </Button>
  )
}

// A row of actions: the first is primary, the rest secondary, unless an
// action names its own `variant`.
export function MarketingActions({ actions, className }) {
  if (!actions?.length) return null
  return (
    <div className={className}>
      {actions.map((action, i) => (
        <MarketingAction key={action.label} action={action} variant={i === 0 ? 'primary' : 'secondary'} />
      ))}
    </div>
  )
}
