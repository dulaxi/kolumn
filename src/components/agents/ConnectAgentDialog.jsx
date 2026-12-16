import { useEffect, useRef, useState } from 'react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import Input from '../ui/Input'
import CodeBlock from '../ui/CodeBlock'
import InlineNotice from '../ui/InlineNotice'
import { useAgentStore } from '../../store/agentStore'
import { env } from '../../lib/env'
import { mcpUrl, setupSnippets } from '../../lib/agentKeys'
import { DIALOG_PANEL, DIALOG_TITLE, DIALOG_ACTIONS } from '../../constants/dialogStyles'

const SECTION_LABEL = 'text-footnote font-[450] text-[var(--text-secondary)]'

// Connect an agent: name a key, create it, and show it once with the three
// setup snippets. The full key lives only in this component's state — never
// the store, never logged — and is dropped the moment the dialog closes.
export default function ConnectAgentDialog({ open = true, onClose }) {
  const [name, setName] = useState('My agent')
  const [key, setKey] = useState(null)
  const [busy, setBusy] = useState(false)
  const inputRef = useRef(null)
  const trimmed = name.trim()

  // Closed (by any route): forget the key and start the form over.
  useEffect(() => {
    if (open) return
    setKey(null)
    setName('My agent')
    setBusy(false)
  }, [open])

  // The key is cleared by the effect above once the dialog has closed, so
  // the panel doesn't swap to the name form mid exit-animation.
  const close = () => onClose()

  const create = async (e) => {
    e.preventDefault()
    if (!trimmed || busy) return
    setBusy(true)
    try {
      const made = await useAgentStore.getState().createKey(trimmed)
      if (made) setKey(made)
    } finally {
      setBusy(false)
    }
  }

  const snippets = key ? setupSnippets(mcpUrl(env.supabaseUrl), key) : null

  return (
    <Modal
      open={open}
      onClose={close}
      contentClassName="grid items-center justify-items-center overflow-y-auto md:p-10 p-4"
      initialFocusRef={inputRef}
    >
      {snippets ? (
        <div className={`${DIALOG_PANEL} flex flex-col text-left p-6 max-sm:p-5 w-[560px] max-w-[calc(100vw-2rem)]`}>
          <h2 className={`${DIALOG_TITLE} mb-4`}>Connect your agent</h2>
          <InlineNotice variant="warn">Copy this key now. You won&apos;t see it again.</InlineNotice>
          {/* The full key is in these snippets: keep it out of PostHog
              autocapture and any session replay (ph-no-capture), and masked
              if Sentry replay is ever switched on (sentry-mask). */}
          <div className="ph-no-capture sentry-mask mt-4 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <span className={SECTION_LABEL}>Claude Code</span>
              <CodeBlock language="shell" code={snippets.claudeCode} />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className={SECTION_LABEL}>Codex config (~/.codex/config.toml)</span>
              <CodeBlock language="toml" code={snippets.codex} />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className={SECTION_LABEL}>Codex shell profile</span>
              <CodeBlock language="shell" code={snippets.codexEnv} />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className={SECTION_LABEL}>Then tell your agent</span>
              <CodeBlock language="text" code={snippets.instruction} />
            </div>
          </div>
          <div className={`mt-6 ${DIALOG_ACTIONS}`}>
            <Button size="sm" onClick={close}>Done</Button>
          </div>
        </div>
      ) : (
        <form onSubmit={create} className={`${DIALOG_PANEL} flex flex-col text-left p-6 max-sm:p-5 w-[400px] max-w-[calc(100vw-2rem)]`}>
          <h2 className={`${DIALOG_TITLE} mb-1`}>Connect an agent</h2>
          <p className="mb-4 text-body text-[var(--text-secondary)]">Name the key so you can tell your agents apart.</p>
          <Input
            ref={inputRef}
            variant="large"
            aria-label="Key name"
            value={name}
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
          />
          <div className={`mt-6 ${DIALOG_ACTIONS}`}>
            <Button size="sm" variant="secondary" onClick={close}>Cancel</Button>
            <Button type="submit" size="sm" disabled={!trimmed} loading={busy}>Create key</Button>
          </div>
        </form>
      )}
    </Modal>
  )
}
