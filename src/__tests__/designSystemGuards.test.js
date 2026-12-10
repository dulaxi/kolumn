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
  findHeights,
  findWeights,
  findFractionalSteps,
  findMotion,
  FONT_WEIGHTS,
  sourceFiles,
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
    rule: 'height',
    find: findHeights,
    allowed:
      'h-control h-control-xs size-control-lg min-h-0 h-8 size-4 h-[65vh] max-h-[85dvh] h-[100%] max-h-[224px] min-w-[22px] w-[18px] ' +
      'h-[var(--x)] min-h-[calc(100vh-2rem)] line-h-[3px]',
    rejected: 'h-[30px] !min-h-[1.5rem] size-[22px] sm:h-[42px] min-h-[.5em]',
    expected: ['h-[30px]', 'min-h-[1.5rem]', 'size-[22px]', 'h-[42px]', 'min-h-[.5em]'],
  },
  {
    rule: 'weight',
    find: findWeights,
    allowed: 'font-[425] font-[450] !font-[450] font-[520] font-[550] font-[300] font-medium font-semibold font-[var(--w)] font-heading',
    rejected: 'font-[460] !font-[400] hover:font-[600]',
    expected: ['font-[460]', 'font-[400]', 'font-[600]'],
  },
  {
    rule: 'fraction',
    find: findFractionalSteps,
    allowed: 'p-0.5 gap-1.5 px-2.5 -mx-3.5 py-3 leading-6 leading-none h-4.5 w-1.25 top-0.25',
    rejected: 'p-1.25 gap-0.75 !mt-4.5 -mx-1.25 space-y-2.25 leading-4.5 sm:leading-5.5',
    expected: ['p-1.25', 'gap-0.75', 'mt-4.5', '-mx-1.25', 'space-y-2.25', 'leading-4.5', 'leading-5.5'],
  },
  {
    rule: 'motion',
    find: findMotion,
    allowed:
      "duration-[var(--dur-hover)] duration-(--dur-drawer) ease-hover ease-enter ease-(--ease-drawer) transition-colors animate-shake " +
      "style={{ transition: 'none', transitionDuration: 'var(--dur-hover)' }} const easeIn = 1 animate-[spin_var(--dur-x)_linear]",
    rejected:
      "duration-100 !duration-75 delay-150 ease-out ease-in-out hover:ease-linear ease-[cubic-bezier(0.4,0,0.2,1)] duration-[250ms] " +
      "animate-[pill-bounce-out_175ms_ease-in_forwards] style={{ transition: 'opacity 200ms ease' }} " +
      "transition:\n  'max-width 320ms cubic-bezier(0.4, 0, 0.2, 1)' style={{ animationDuration: '1.2s' }}",
    expected: [
      'duration-100', 'duration-75', 'delay-150', 'ease-out', 'ease-in-out', 'ease-linear', 'ease-[cubic-bezier(0.4,0,0.2,1)]', 'duration-[250ms]',
      'animate-[pill-bounce-out_175ms_ease-in_forwards]', 'transition', 'transition', 'animation',
    ],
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

// The weight set lives in two places: FONT_WEIGHTS (the guard) and
// DESIGN.md Tokens → Font weights (what each is for). Keep them equal.
describe('font weights', () => {
  const design = readFileSync(resolve(SRC, '..', 'DESIGN.md'), 'utf8')
  const table = design.split('### Font weights')[1].split('\n### ')[0]
  it('DESIGN.md documents exactly the guarded set', () => {
    expect([...table.matchAll(/^\| `font-\[(\d+)\]`/gm)].map((m) => m[1])).toEqual(FONT_WEIGHTS)
  })
  it('every documented weight is still in use', () => {
    const all = sourceFiles().map((f) => f.src).join('\n')
    for (const w of FONT_WEIGHTS) expect(all, `font-[${w}]`).toContain(`font-[${w}]`)
  })
})

// One hover feel (DESIGN.md Tokens → Motion): every transition in a ui/
// primitive names its duration token in the same class string, so none
// falls back to Tailwind's 150ms default.
describe('ui/ transitions name a --dur-* token', () => {
  const ui = files.filter(({ rel }) => rel.startsWith('components/ui/'))
  const QUOTE = /['"`]/
  const bareTransitions = (src) =>
    [...src.matchAll(/(?<![\w-])transition-(?!none\b)[\w[\],-]+/g)].filter((m) => {
      let a = m.index
      while (a > 0 && !QUOTE.test(src[a - 1])) a--
      let b = m.index
      while (b < src.length && !QUOTE.test(src[b])) b++
      return !/duration-(?:\[var\(|\()--dur-/.test(src.slice(a, b))
    })
  it('accepts a token and rejects the default', () => {
    expect(bareTransitions("'transition-colors duration-[var(--dur-hover)] ease-hover' `transition-transform duration-(--dur-toggle) ${x}` 'transition-none'")).toHaveLength(0)
    expect(bareTransitions("'transition-colors cursor-pointer' 'transition-[left,width] duration-150'")).toHaveLength(2)
  })
  it('in src/components/ui/', () => {
    const out = ui.flatMap(({ rel, src }) => bareTransitions(src.replace(/^\s*\/\/.*$/gm, '')).map((m) => `src/${rel} ${m[0]}`))
    expect(out).toEqual([])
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
