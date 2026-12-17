// One line of an agent's timeline (DV2), as a pure function of a
// `card_activity` row. Actions the timeline doesn't show return null.
// `text` is the whole line; `code`, when set, is the part of it shown as
// inline code. `currentUserId` turns the signed-in user's own dismiss into
// "You" — the row stores the real name, which every other viewer sees.

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
const baseName = (path) => String(path).split('/').filter(Boolean).pop() || String(path)
const textOf = (row) => row.meta?.text ?? row.detail ?? ''

const DISMISSED = { question: 'the question', review: 'the check', failed: 'the failure' }

function lineFor(row, currentUserId) {
  const meta = row.meta || {}
  switch (row.action) {
    case 'started':
      return { icon: 'Play', text: meta.steps > 0 ? `Started · planned ${plural(meta.steps, 'step')}` : 'Started' }
    case 'note':
      return { icon: 'ArrowRight', text: textOf(row) }
    case 'files': {
      const paths = Array.isArray(meta.new_paths) ? meta.new_paths : []
      if (!paths.length) return { icon: 'PencilSimple', text: 'Edited files' }
      const code = baseName(paths[0])
      const more = paths.length > 1 ? ` and ${paths.length - 1} more` : ''
      return { icon: 'PencilSimple', text: `Edited ${code}${more}`, code }
    }
    case 'tests': {
      const passed = meta.passed || 0
      const failed = meta.failed || 0
      if (failed > 0) {
        const names = Array.isArray(meta.failing) && meta.failing.length ? ` (${meta.failing.join(', ')})` : ''
        return { icon: 'TestTube', text: `Running tests — ${failed} failing${names}`, tone: 'danger' }
      }
      return { icon: 'TestTube', text: `Tests passed · ${passed}/${passed + failed}` }
    }
    case 'asked':
      return meta.kind === 'review'
        ? { icon: 'Eye', text: `Asked you to check “${textOf(row)}”`, tone: 'warning' }
        : { icon: 'Hand', text: `Asked “${textOf(row)}”`, tone: 'warning' }
    case 'dismissed': {
      const who = currentUserId && row.user_id === currentUserId ? 'You' : row.actor_name || 'Someone'
      return { icon: 'X', text: `${who} dismissed ${DISMISSED[meta.kind] || DISMISSED.question}` }
    }
    case 'failed':
      return { icon: 'XCircle', text: `Stopped: ${meta.reason ?? textOf(row)}`, tone: 'danger' }
    case 'moved': {
      // The agent writes the target column's title; the app writes "From → To".
      const to = String(row.detail || '').split(' → ').pop()
      return { icon: 'Kanban', text: to ? `Moved to ${to}` : 'Moved' }
    }
    case 'outcome':
      return { icon: 'CheckCircle', text: `Done · ${textOf(row)}`, tone: 'success' }
    default:
      return null
  }
}

export function timelineLine(row, { cardTitle, currentUserId } = {}) {
  if (!row) return null
  const line = lineFor(row, currentUserId)
  if (!line) return null
  return cardTitle ? { ...line, text: `${line.text} · ${cardTitle}` } : line
}
