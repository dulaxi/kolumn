import { useState } from 'react'
import { CheckCircle } from '@phosphor-icons/react'
import Button from '../ui/Button'
import Input from '../ui/Input'
import Field from '../ui/Field'
import Tabs from '../ui/Tabs'
import CodeBlock from '../ui/CodeBlock'
import InlineNotice from '../ui/InlineNotice'
import SectionTitle from '../projects/SectionTitle'
import { useAgentStore } from '../../store/agentStore'
import { env } from '../../lib/env'
import { mcpUrl, setupSnippets } from '../../lib/agentKeys'

// The intro line both setup pages open with.
export const CONNECT_INTRO = 'Connect Claude Code or Codex, and watch it plan and work on a board here.'

const GROUP_LABEL = 'text-footnote font-medium text-[var(--text-primary)]'
const LATER = 'text-body text-[var(--text-secondary)]'
const TOOLS = [
  { value: 'claude', label: 'Claude Code' },
  { value: 'codex', label: 'Codex' },
]

function Step({ n, title, description, children }) {
  return (
    <section aria-label={title}>
      <SectionTitle description={description}>{`${n}. ${title}`}</SectionTitle>
      {children}
    </section>
  )
}

function Snippet({ label, language, code }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className={GROUP_LABEL}>{label}</span>
      <CodeBlock language={language} code={code} />
    </div>
  )
}

// Connect an agent, as a page section (the empty Agents page and
// /agents/connect): name a key, create it, then the chosen tool's setup and
// the sentence to tell the agent. The full key lives only in this
// component's state — never the store, never logged — and is gone once the
// page is left. `footer` closes the steps once the key is made.
export default function ConnectAgentSetup({ footer }) {
  const [name, setName] = useState('My agent')
  const [made, setMade] = useState(null) // { key, name }
  const [busy, setBusy] = useState(false)
  const [tool, setTool] = useState('claude')
  const trimmed = name.trim()

  const create = async (e) => {
    e.preventDefault()
    if (!trimmed || busy) return
    setBusy(true)
    try {
      const key = await useAgentStore.getState().createKey(trimmed)
      if (key) setMade({ key, name: trimmed })
    } finally {
      setBusy(false)
    }
  }

  const snippets = made ? setupSnippets(mcpUrl(env.supabaseUrl), made.key) : null

  return (
    <div className="flex flex-col gap-8">
      <Step n={1} title="Create a key" description={made ? null : 'Name it so you can tell your agents apart.'}>
        {made ? (
          <>
            <p className="flex items-center gap-2 text-body text-[var(--text-primary)]">
              <CheckCircle size={16} weight="fill" aria-hidden="true" className="shrink-0 text-[var(--accent-lime-text)]" />
              <span className="min-w-0 truncate">{`Key “${made.name}” created`}</span>
            </p>
            <InlineNotice variant="warn" className="mt-3">
              Copy it below now. You won’t see it again once you leave this page.
            </InlineNotice>
          </>
        ) : (
          <form onSubmit={create} className="flex items-end gap-2">
            <Field label="Name" htmlFor="agent-key-name" className="flex-1 min-w-0">
              <Input
                id="agent-key-name"
                variant="filled"
                value={name}
                maxLength={60}
                onChange={(e) => setName(e.target.value)}
              />
            </Field>
            <Button type="submit" size="sm" disabled={!trimmed} loading={busy}>Create key</Button>
          </form>
        )}
      </Step>

      {/* The full key is in these snippets: keep it out of PostHog
          autocapture and any session replay (ph-no-capture), and masked if
          Sentry replay is ever switched on (sentry-mask). */}
      <Step n={2} title="Add Kolumn to your agent">
        {snippets ? (
          <div className="ph-no-capture sentry-mask">
            <Tabs ariaLabel="Agent" value={tool} onValueChange={setTool} items={TOOLS} className="mb-3" />
            {tool === 'claude' ? (
              <Snippet label="Run in a terminal" language="shell" code={snippets.claudeCode} />
            ) : (
              <div className="flex flex-col gap-4">
                <Snippet label="Add to ~/.codex/config.toml" language="toml" code={snippets.codex} />
                <Snippet label="Add to your shell profile" language="shell" code={snippets.codexEnv} />
              </div>
            )}
          </div>
        ) : (
          <p className={LATER}>Claude Code or Codex — the setup shows here once you have a key.</p>
        )}
      </Step>

      <Step n={3} title="Tell your agent">
        {snippets ? (
          <CodeBlock language="text" code={snippets.instruction} />
        ) : (
          <p className={LATER}>One sentence asks it to track its work here.</p>
        )}
      </Step>

      {snippets && footer}
    </div>
  )
}
