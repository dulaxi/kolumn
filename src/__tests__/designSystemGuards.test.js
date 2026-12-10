// Guards from the 2026-12-09 design-system sweep (DESIGN.md §2, §6, §7).
// Each rule was brought to zero in product code; these keep it there.
// Parked AI/chat files, marketing/landing art and Klay are out of scope,
// as in iconRules.test.js.
import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import {
  scanRule,
  findColours,
  findLeadings,
  findSpacings,
  findInlineStyles,
  findNativeControls,
} from './designSystemScan'

const SRC = resolve(__dirname, '..')
const SKIP = [
  /^__tests__\//,
  /^components\/chat\//,
  /^pages\/Chat(List)?Page\.jsx$/,
  /QuickAddBar\.jsx$/,
  /^components\/(marketing|landing|klay)\//,
  /^pages\/(marketing\/|LandingPage\.jsx$|BlogPostPage\.jsx$)/,
]

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (/\.jsx?$/.test(name)) out.push(p)
  }
  return out
}

const files = walk(SRC)
  .map((p) => ({ rel: relative(SRC, p), src: readFileSync(p, 'utf8') }))
  .filter(({ rel }) => !SKIP.some((re) => re.test(rel)))

function hits(re, { except = [] } = {}) {
  const out = []
  for (const { rel, src } of files) {
    if (except.includes(rel)) continue
    src.split('\n').forEach((line, i) => {
      if (/^\s*(\/\/|\*|\/\*)/.test(line)) return // comments may name the rule
      if (re.test(line)) out.push(`src/${rel}:${i + 1}`)
    })
  }
  return out
}

describe('design-system guards', () => {
  it('no transition-all — name the properties that change (§7)', () => {
    expect(hits(/\btransition-all\b/)).toEqual([])
  })
  it('no font family named inline — use var(--font-*) (§2)', () => {
    expect(hits(/(fontFamily|font-family|font-\[)\s*[:=(]?\s*['"`]?[^;}]*(JetBrains Mono|IBM Plex|SF Mono|Menlo|Consolas|Courier|Helvetica|Arial|Clash Grotesk)/)).toEqual([])
  })
  it('no text under 11px outside avatar initials and marketing art (§3)', () => {
    // Avatar initials in 20–26px circles follow claude.ai (9px in a 20px
    // avatar). The share dialog's 28px circle and BoardPreview's labels
    // left this list in the 2026-12-09 drift sweep (now 11px).
    const AVATARS = [
      'components/ui/Avatar.jsx',
      'components/board/CardVisual.jsx',
      'components/board/cardDetail/AssigneePicker.jsx',
      'components/board/PresenceBar.jsx',
    ]
    expect(hits(/text-\[(?:[0-9]|10)(?:\.\d+)?px\]/, { except: AVATARS })).toEqual([])
  })
  it('toasts only through utils/toast.js (§6)', () => {
    expect(hits(/from ['"]react-hot-toast['"]/, { except: ['utils/toast.js', 'App.jsx'] })).toEqual([])
  })
})

// ---- values outside the design system (plan 2026-12-09 Task 5) -----------
// Every guard proves its matcher on an allowed and a rejected fixture, then
// scans src/ (comments blanked, __tests__ and pages/sandbox skipped). What
// stays is in designSystemAllowList.js by file + value + reason; an entry
// no longer needed fails the stale check. Raw text sizes and free-form
// corners (and inline fontSize / borderRadius) are guarded by
// typeRoles.test.js and radiusScale.test.js.

const values = (find, s) => find(s).map((h) => h.value)

const GUARDS = [
  {
    rule: 'colour',
    find: findColours,
    allowed:
      "text-[var(--text-primary)] bg-[var(--surface-card)] href=\"#add-card\" &#039; color-mix(in srgb, var(--ink) 8%, transparent) const url = 'https://kolumn.app/#faq' " +
      "fill=\"currentColor\" currentColor() getColor(id) label(x) bg-[var(--color-red)] text-whitespace bg-whiteish auto-white text-[var(--label-gray-text)]",
    rejected:
      "text-[#1B1B18] fill=\"#fff\" shadow-[0_1px_2px_rgba(27,27,24,0.04)] color: 'rgb(0 0 0 / 10%)' hsl(40 20% 96%) #C2D64AFF " +
      'shadow-[0_0_0_1px_#fff] border-[1px_solid_#FFF] oklch(70% 0.1 120) color(display-p3 1 0 0) hwb(0 0% 0%) lab(50% 20 30) lch(50% 30 120) ' +
      'bg-white hover:text-gray-500 border-black/10 !ring-sky-400/50 border-t-slate-200',
    expected: [
      '#1B1B18', '#fff', 'rgba(27,27,24,0.04)', 'rgb(0 0 0 / 10%)', 'hsl(40 20% 96%)', '#C2D64AFF',
      '#fff', '#FFF', 'oklch(70% 0.1 120)', 'color(display-p3 1 0 0)', 'hwb(0 0% 0%)', 'lab(50% 20 30)', 'lch(50% 30 120)',
      'bg-white', 'text-gray-500', 'border-black/10', 'ring-sky-400/50', 'border-t-slate-200',
    ],
  },
  {
    rule: 'leading',
    find: findLeadings,
    allowed: 'leading-[inherit] leading-[var(--chat-leading)] leading-none leading-tight text-body',
    rejected: 'leading-[18px] sm:leading-[1.08] !leading-[.9]',
    expected: ['leading-[18px]', 'leading-[1.08]', 'leading-[.9]'],
  },
  {
    rule: 'spacing',
    find: findSpacings,
    allowed: 'p-[max(0.5rem,env(safe-area-inset-bottom))] pb-[calc(var(--pad-md)+2px)] px-2 gap-1.5 top-[3px] w-[287px] space-y-2',
    rejected: 'px-[5px] !pl-[34px] -mb-[2px] gap-x-[18px] space-y-[3px] md:mt-[1.375rem] p-[.5rem]',
    expected: ['px-[5px]', 'pl-[34px]', '-mb-[2px]', 'gap-x-[18px]', 'space-y-[3px]', 'mt-[1.375rem]', 'p-[.5rem]'],
  },
  {
    rule: 'inline-style',
    find: findInlineStyles,
    allowed:
      "style={{ lineHeight: 'var(--lh)', color: 'var(--text-primary)', background: 'linear-gradient(to bottom, var(--surface-card), transparent)', height: `${px}px`, lineHeight: `${size}px` }} " +
      "const LABELS = { color: 'red' } const boxStyle = { color: 'var(--ink)' } <div style={boxStyle} />",
    rejected:
      "style={{ gap: '0.3em', lineHeight: 1.2 }} style={{\n  color: 'white',\n  backgroundColor: 'black' }} " +
      "style={ { lineHeight: 1.5 } } style={{ color: 'White' }} const cardStyle = { lineHeight: '18px' } " +
      "const s = { fill: 'Black' }\n<div style={s} />",
    expected: ['lineHeight', 'color', 'backgroundColor', 'lineHeight', 'color', 'lineHeight', 'fill'],
  },
  {
    rule: 'native-control',
    find: findNativeControls,
    allowed: "<Textarea rows={3} /> <Checkbox checked /> <Select options={o} /> const textareaRef = useRef() 'textarea:not([disabled])' type=\"text\"",
    rejected: '<textarea rows={3} /> <input type="checkbox" /> <input type={\'checkbox\'} /> <input type = "checkbox" /> <select value={v}>',
    expected: ['<textarea', 'type="checkbox"', 'type="checkbox"', 'type="checkbox"', '<select'],
    skip: (rel) => rel.startsWith('components/ui/'),
  },
]

describe.each(GUARDS)('guard: $rule', ({ rule, find, allowed, rejected, expected, skip }) => {
  it('accepts the allowed fixture', () => {
    expect(values(find, allowed)).toEqual([])
  })
  it('rejects the rejected fixture', () => {
    expect(values(find, rejected)).toEqual(expected)
  })
  const { out, stale } = scanRule(rule, find, { skip })
  it(`no ${rule} value outside the allow-list`, () => {
    expect(out).toEqual([])
  })
  it(`every ${rule} allow-list entry is still needed`, () => {
    expect(stale).toEqual([])
  })
})

describe('allow-list counts', () => {
  const files = [{ rel: 'a.jsx', src: 'px-[5px]\nmx-2 px-[5px]' }]
  const entry = (count) => [{ file: 'a.jsx', rule: 'spacing', value: 'px-[5px]', count, reason: 'test' }]
  const run = (count) => scanRule('spacing', findSpacings, { files, allowList: entry(count) })

  it('an exact count passes', () => {
    expect(run(2)).toEqual({ out: [], stale: [] })
  })
  it('more occurrences than allowed fail as a violation', () => {
    expect(run(1).out).toEqual(['src/a.jsx:1,2 px-[5px] (2 found, 1 allowed)'])
  })
  it('fewer occurrences than allowed fail as stale', () => {
    expect(run(3).stale).toEqual(['a.jsx px-[5px] (2 found, 3 allowed)'])
  })
  it('several entries for one value add up', () => {
    const allowList = [...entry(1), ...entry(1)]
    expect(scanRule('spacing', findSpacings, { files, allowList })).toEqual({ out: [], stale: [] })
  })
})
