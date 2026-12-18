import { needsYouAt } from './agentSessionFacts'

// A needs-you row's second line (needsYouLine's text): what it asked or why
// it failed, then when. When the row is too narrow (a phone), the question
// is cut and the time is kept.
export default function NeedsYouLine({ card, rows, now }) {
  const what = card.agent_failed || card.agent_needs_you
  const when = needsYouAt(card, rows, now)
  return (
    <span className="flex min-w-0">
      {what && <span className="truncate">{what}</span>}
      {when && <span className="shrink-0 whitespace-pre">{what ? ` · ${when}` : when}</span>}
    </span>
  )
}
