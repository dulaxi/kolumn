import { PageHeader } from '../components/layout/headerSlot'
import Breadcrumb from '../components/ui/Breadcrumb'
import ConnectAgentSetup, { CONNECT_INTRO } from '../components/agents/ConnectAgentSetup'

// /agents/connect — connecting another agent once the Agents page already
// lists some. The same setup the empty Agents page shows, with a way back.
export default function AgentConnectPage() {
  return (
    <div className="w-full py-6">
      <PageHeader align="narrow">
        <Breadcrumb items={[{ label: 'Agents', to: '/agents' }, { label: 'Connect an agent' }]} />
      </PageHeader>
      <div className="max-w-xl">
        <p className="mb-8 text-body text-[var(--text-secondary)]">{CONNECT_INTRO}</p>
        <ConnectAgentSetup
          footer={<p className="text-body text-[var(--text-secondary)]">When your agent starts, its session shows in Agents.</p>}
        />
      </div>
    </div>
  )
}
