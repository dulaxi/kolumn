import { useCallback, useEffect, useState } from 'react'
import { DotsThree } from '@phosphor-icons/react'
import { format } from 'date-fns'
import { useAgentStore } from '../../store/agentStore'
import { HOVER_REVEAL } from '../../constants/buttonStyles'
import Button from '../ui/Button'
import Menu from '../ui/Menu'
import Skeleton from '../ui/Skeleton'
import InlineNotice from '../ui/InlineNotice'

const DATE_FMT = 'MMM d, yyyy, h:mm a'

// The personal agent keys in the Account pane, built like SessionsList:
// name, prefix, last used, and a ⋯ menu to revoke. A revoked row drops out
// only once the server has confirmed (the store rolls back and toasts if not).
export default function AgentKeysList() {
  const keys = useAgentStore((s) => s.keys)
  const [openMenuId, setOpenMenuId] = useState(null)
  const [revoking, setRevoking] = useState(null)

  // 'loading' | 'ready' | 'error' — as SessionsList: a Skeleton while
  // loading, an error notice with Retry, the empty line only after a load.
  const [status, setStatus] = useState('loading')
  const load = useCallback(async () => {
    setStatus('loading')
    setStatus((await useAgentStore.getState().fetchKeys()) ? 'ready' : 'error')
  }, [])
  useEffect(() => { load() }, [load])

  const rows = Object.values(keys)
    .filter((k) => !k.revoked_at || k.id === revoking)
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))

  const revoke = async (id) => {
    setOpenMenuId(null)
    setRevoking(id)
    await useAgentStore.getState().revokeKey(id)
    setRevoking(null)
  }

  if (status === 'error') {
    return (
      <InlineNotice variant="error" action={<Button variant="secondary" size="sm" onClick={load}>Retry</Button>}>
        Couldn't load your agent keys.
      </InlineNotice>
    )
  }

  if (status === 'loading') {
    return (
      <div className="flex flex-col gap-2 py-2">
        <Skeleton variant="line" width="100%" />
        <Skeleton variant="line" width="80%" />
      </div>
    )
  }

  if (rows.length === 0) {
    return <p className="py-2 text-body text-[var(--text-secondary)]">No agent keys yet. Connect an agent from the Agents page.</p>
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-body">
        <thead>
          <tr>
            {['Name', 'Key', 'Last used'].map((h) => (
              <th key={h} className="pb-2 pr-4 text-left text-caption font-medium text-[var(--text-muted)]">{h}</th>
            ))}
            <th className="pb-2"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((k) => (
            <tr key={k.id} className="group border-t border-[var(--border-subtle)]">
              <td className="max-w-56 truncate py-2 pr-4 text-[var(--text-primary)]">{k.name}</td>
              <td className="whitespace-nowrap py-2 pr-4 font-mono text-footnote text-[var(--text-secondary)]">{k.prefix}…</td>
              <td className="whitespace-nowrap py-2 pr-4 text-body text-[var(--text-secondary)]">
                {k.last_used_at ? format(new Date(k.last_used_at), DATE_FMT) : 'Never'}
              </td>
              <td className="py-1 text-right">
                <Menu
                  open={openMenuId === k.id}
                  onOpenChange={(open) => setOpenMenuId(open ? k.id : null)}
                  placement="bottom-end"
                  portal
                  panel={<Menu.Item destructive onSelect={() => revoke(k.id)}>Revoke</Menu.Item>}
                >
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    loading={revoking === k.id}
                    aria-label={`Key actions for ${k.name}`}
                    onClick={() => setOpenMenuId(openMenuId === k.id ? null : k.id)}
                    className={openMenuId === k.id || revoking === k.id ? '' : HOVER_REVEAL}
                  >
                    <DotsThree size={20} />
                  </Button>
                </Menu>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
