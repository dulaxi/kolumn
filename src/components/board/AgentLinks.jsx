import { ArrowSquareOut, GitCommit, GitPullRequest } from '@phosphor-icons/react'

import ListRow from '../ui/ListRow'

// Only a web address opens; the agent writes these, so anything else
// (javascript:, a bare path) is shown but not followed.
const webUrl = (url) => (typeof url === 'string' && /^https?:\/\//i.test(url) ? url : null)
const openTab = (url) => window.open(url, '_blank', 'noopener,noreferrer')

// An agent's pull request and latest commit (owner's pick 2026-12-17): one
// row shape in the card dialog and the session panel — "#42 · open",
// "a1b2c3d · 12:24". A link with a web address is a row that opens it in a
// new tab, marked by ArrowSquareOut; one without stays a plain row.
// `commitTime` is the caller's reading of the commit's time, if any.
export default function AgentLinks({ pr, commit, commitTime }) {
  const prUrl = webUrl(pr?.url)
  const commitUrl = webUrl(commit?.url)
  const sha = commit ? String(commit.sha).slice(0, 7) : ''
  return (
    <>
      {pr && (
        <ListRow
          icon={<GitPullRequest size={16} />}
          title={<><span className="font-mono">#{pr.number}</span>{pr.state && ` · ${pr.state}`}</>}
          {...(prUrl && {
            onClick: () => openTab(prUrl),
            trailing: <ArrowSquareOut size={16} aria-hidden="true" />,
            'aria-label': `Pull request #${pr.number}${pr.state ? `, ${pr.state}` : ''}, opens in a new tab`,
          })}
        />
      )}
      {commit && (
        <ListRow
          icon={<GitCommit size={16} />}
          title={<><span className="font-mono">{sha}</span>{commitTime && ` · ${commitTime}`}</>}
          {...(commitUrl && {
            onClick: () => openTab(commitUrl),
            trailing: <ArrowSquareOut size={16} aria-hidden="true" />,
            'aria-label': `Commit ${sha}${commitTime ? `, ${commitTime}` : ''}, opens in a new tab`,
          })}
        />
      )}
    </>
  )
}
