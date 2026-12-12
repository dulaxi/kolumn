import { describe, it, expect } from 'vitest'
import { TOOL_GROUPS, findTools, buildPrompt } from '../lib/composerTools'

const byCmd = (cmd) => TOOL_GROUPS.flatMap((g) => g.items).find((t) => t.cmd === cmd)

describe('TOOL_GROUPS', () => {
  it('has the three groups in order with the sandbox commands', () => {
    expect(TOOL_GROUPS.map((g) => g.group)).toEqual(['Organize', 'Plan', 'Report'])
    expect(TOOL_GROUPS.flatMap((g) => g.items.map((t) => t.cmd))).toEqual([
      '/sort', '/group', '/tidy', '/week', '/breakdown', '/triage', '/standup', '/today',
    ])
  })

  it('declares the blanks the menu renders', () => {
    expect(byCmd('/sort').blanks).toEqual([
      { key: 'column', kind: 'column' },
      { key: 'field', kind: 'choice', options: ['Due date', 'Priority', 'Assignee', 'Title'], default: 'Due date' },
    ])
    expect(byCmd('/group').blanks).toEqual([{ key: 'by', kind: 'choice', options: ['Label', 'Assignee', 'Priority'] }])
    expect(byCmd('/breakdown').blanks).toEqual([{ key: 'card', kind: 'card' }])
    expect(byCmd('/tidy').blanks).toEqual([])
  })

  it('names icons as strings so the lib stays React-free', () => {
    for (const t of TOOL_GROUPS.flatMap((g) => g.items)) expect(typeof t.icon).toBe('string')
  })
})

describe('findTools', () => {
  const mine = { cmd: '/kickoff', label: 'Monday kickoff', hint: '', icon: 'ChatCircleText', blanks: [], prompt: 'Kick off.' }

  it('matches on command prefix first', () => {
    expect(findTools('/so', [])[0].cmd).toBe('/sort')
  })

  it('lists prefix matches before label matches', () => {
    // "tidy" label contains no "st"; "Stand-up summary" prefix /standup and "Sort cards" /sort
    const cmds = findTools('/st', []).map((t) => t.cmd)
    expect(cmds[0]).toBe('/standup')
    expect(findTools('cards', []).map((t) => t.cmd)).toEqual(['/sort', '/group'])
  })

  it('puts user tools first', () => {
    expect(findTools('/', [mine])[0].cmd).toBe('/kickoff')
    expect(findTools('/kick', [mine]).map((t) => t.cmd)).toEqual(['/kickoff'])
  })

  it('returns every tool for an empty query', () => {
    expect(findTools('', [mine])).toHaveLength(9)
  })

  it('matches label words', () => {
    expect(findTools('overdue', []).map((t) => t.cmd)).toEqual(['/triage'])
  })
})

describe('buildPrompt', () => {
  const base = { entities: [], scope: 'board', mode: 'auto', selectedTitles: [], files: [] }

  it('fills /sort', () => {
    expect(buildPrompt({ ...base, tool: byCmd('/sort'), values: { column: 'To do', field: 'Due date' }, text: '/sort' }))
      .toBe('Sort the cards in "To do" by due date, soonest first.')
  })

  it('varies the sort ordering by field', () => {
    const p = (field) => buildPrompt({ ...base, tool: byCmd('/sort'), values: { column: 'Done', field }, text: '' })
    expect(p('Priority')).toBe('Sort the cards in "Done" by priority, highest first.')
    expect(p('Title')).toBe('Sort the cards in "Done" by title, A to Z.')
    expect(p('Assignee')).toBe('Sort the cards in "Done" by assignee, grouped by person.')
  })

  it('fills the other templates exactly', () => {
    const t = (cmd, values) => buildPrompt({ ...base, tool: byCmd(cmd), values, text: '' })
    expect(t('/group', { by: 'Label' })).toBe('Group the cards on this board by label.')
    expect(t('/tidy')).toBe('Tidy this board: merge duplicate cards and fix stray labels.')
    expect(t('/week')).toBe('Plan my week: spread the open cards across the next 5 days by setting due dates.')
    expect(t('/breakdown', { card: 'Try labels' })).toBe('Break down card "Try labels" into a checklist.')
    expect(t('/triage')).toBe('Triage overdue cards: reschedule, reassign or suggest dropping them.')
    expect(t('/standup')).toBe('Write a stand-up summary of what moved on this board since yesterday.')
    expect(t('/today')).toBe('List what changed on this board today.')
  })

  it('appends free text typed after the command, without the command', () => {
    const out = buildPrompt({
      ...base, tool: byCmd('/tidy'), text: '/tidy keep the Done column',
      entities: [{ start: 0, end: 5, kind: 'command', id: '/tidy', label: '/tidy' }],
    })
    expect(out).toBe('Tidy this board: merge duplicate cards and fix stray labels. keep the Done column')
  })

  it('renders mentions inline', () => {
    const out = buildPrompt({
      ...base, text: 'Move Try labels to Done for Ana',
      entities: [
        { start: 5, end: 15, kind: 'card', id: 'c1', label: 'Try labels' },
        { start: 19, end: 23, kind: 'section', id: 's1', label: 'Done' },
        { start: 28, end: 31, kind: 'person', id: 'p1', label: 'Ana' },
      ],
    })
    expect(out).toBe('Move card "Try labels" to section "Done" for @Ana')
  })

  it('escapes double quotes inside titles so they cannot end the quote', () => {
    const out = buildPrompt({
      ...base, text: 'Move The "big" one to To "do"',
      entities: [
        { start: 5, end: 18, kind: 'card', id: 'c1', label: 'The "big" one' },
        { start: 22, end: 29, kind: 'section', id: 's1', label: 'To "do"' },
      ],
      contextCards: ['Say "hi"'],
      scope: 'selected',
      selectedTitles: ['A "b"'],
    })
    expect(out).toBe(
      'Move card "The \\"big\\" one" to section "To \\"do\\"" About these cards: "Say \\"hi\\"". Only change the selected cards: "A \\"b\\"".',
    )
    expect(buildPrompt({ ...base, tool: byCmd('/sort'), values: { column: 'The "now" list', field: 'Title' } }))
      .toBe('Sort the cards in "The \\"now\\" list" by title, A to Z.')
  })

  it('adds the scope sentence', () => {
    expect(buildPrompt({ ...base, text: 'Do it', scope: 'selected', selectedTitles: ['A', 'B'] }))
      .toBe('Do it Only change the selected cards: "A", "B".')
    expect(buildPrompt({ ...base, text: 'Do it', scope: 'all' }))
      .toBe('Do it You may change cards on any of my boards.')
  })

  it('adds the files sentence last, and nothing for ask mode or board scope', () => {
    expect(buildPrompt({ ...base, text: 'Do it', mode: 'ask', files: ['a.pdf', 'b.png'] }))
      .toBe('Do it Attached files: a.pdf, b.png.')
    expect(buildPrompt({ ...base, text: 'Do it', scope: 'selected', selectedTitles: ['A'], files: ['a.pdf'] }))
      .toBe('Do it Only change the selected cards: "A". Attached files: a.pdf.')
  })

  it('names context cards before the scope sentence, and not at all when there are none', () => {
    expect(buildPrompt({ ...base, text: 'Which is late?', contextCards: ['A', 'B'] }))
      .toBe('Which is late? About these cards: "A", "B".')
    expect(buildPrompt({ ...base, text: 'Do it', contextCards: ['A'], scope: 'selected', selectedTitles: ['A'], files: ['a.pdf'] }))
      .toBe('Do it About these cards: "A". Only change the selected cards: "A". Attached files: a.pdf.')
    expect(buildPrompt({ ...base, text: 'Do it', contextCards: [] })).toBe('Do it')
  })
})
