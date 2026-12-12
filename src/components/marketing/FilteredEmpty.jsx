import { FunnelSimple } from '@phosphor-icons/react'
import EmptyState from '../ui/EmptyState'
import Button from '../ui/Button'

// A marketing list's filter came back empty (Blog, Changelog): the app's
// EmptyState, no Klay, with a way back to everything.
export default function FilteredEmpty({ title, onShowAll }) {
  return (
    <EmptyState
      icon={FunnelSimple}
      title={title}
      action={
        <Button variant="secondary" size="md" onClick={onShowAll}>
          Show all
        </Button>
      }
    />
  )
}
