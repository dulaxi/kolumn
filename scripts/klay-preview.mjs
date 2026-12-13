#!/usr/bin/env node
// Klay preview: renders scenes for owner review rounds.
//   node scripts/klay-preview.mjs <name...> [--out <dir>] [--px N] [--group <label>]
// Writes <name>.svg (animated SMIL loop, each frame's own ms) per name and one
// <group>-sheet.png (one block per animation, every frame left to right,
// wrapping onto more rows past ~3800px; the app's light and dark pages side
// by side, colours read from the theme tokens in src/index.css). Output
// defaults to $TMPDIR/klay-preview and is refused inside the repo (checked
// on real paths, so a symlink can't smuggle it in).
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = fs.realpathSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'))

// realpath for a path that may not exist yet: resolve its nearest existing
// ancestor, then re-append the rest.
function realish(p) {
  let cur = path.resolve(p)
  const rest = []
  while (!fs.existsSync(cur)) { rest.unshift(path.basename(cur)); cur = path.dirname(cur) }
  return path.join(fs.realpathSync(cur), ...rest)
}

const args = process.argv.slice(2)
const names = []
let out = path.join(os.tmpdir(), 'klay-preview')
let px = 4
let group = null
for (let i = 0; i < args.length; i++) {
  const a = args[i]
  if (a === '--out') out = path.resolve(args[++i])
  else if (a === '--px') px = Number(args[++i])
  else if (a === '--group') group = args[++i]
  else if (a.startsWith('--')) { console.error(`unknown flag ${a}`); process.exit(1) }
  else names.push(a)
}
if (!names.length) { console.error('usage: klay-preview.mjs <name...> [--out dir] [--px N] [--group label]'); process.exit(1) }
if (!(px > 0)) { console.error('--px must be a positive number'); process.exit(1) }
out = realish(out)
const rel = path.relative(root, out)
if (rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel))) {
  console.error(`refusing --out inside the repo: ${out}`); process.exit(1)
}
fs.mkdirSync(out, { recursive: true })

// The scene modules use extensionless imports (Vite style), so bundle them.
const bundle = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'klay-bundle-')), 'klay.mjs')
await build({
  stdin: {
    contents: "export { ANIMATIONS } from './scenes/index.js'; export { composeFrame, PALETTE } from './engine.js'",
    resolveDir: path.join(root, 'src/components/klay'),
  },
  bundle: true, format: 'esm', platform: 'node', outfile: bundle, logLevel: 'silent',
})
const { ANIMATIONS, composeFrame, PALETTE } = await import(pathToFileURL(bundle).href)

for (const n of names) if (!ANIMATIONS[n]) { console.error(`unknown animation "${n}"`); process.exit(1) }

// Merge runs of same-colour pixels per row into rects.
function rects(rows, ox = 0, oy = 0) {
  let s = ''
  rows.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const c = row[x]
      if (c === '.' || !PALETTE[c]) { x++; continue }
      let e = x
      while (e < row.length && row[e] === c) e++
      s += `<rect x="${ox + x}" y="${oy + y}" width="${e - x}" height="1" fill="${PALETTE[c]}"/>`
      x = e
    }
  })
  return s
}

const frameRows = (anim) => anim.frames.map((f) => composeFrame(anim, f))

function animatedSvg(anim) {
  const total = anim.frames.reduce((t, f) => t + f.ms, 0)
  const rows = frameRows(anim)
  let t = 0
  const groups = rows.map((r, i) => {
    const t0 = t / total
    t += anim.frames[i].ms
    const t1 = t / total
    // discrete visibility: shown only between t0 and t1 of the loop
    // (1 is always last: it is inserted last, or equals t1, the last frame's end)
    const kt = [...new Set([0, t0, t1, 1])]
    const values = kt.map((k) => (k >= t0 && k < t1 ? 'visible' : 'hidden'))
    return `<g visibility="hidden"><animate attributeName="visibility" dur="${total}ms" repeatCount="indefinite" calcMode="discrete" keyTimes="${kt.join(';')}" values="${values.join(';')}"/>${rects(r)}</g>`
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${anim.w} ${anim.h}" width="${anim.w * px}" height="${anim.h * px}" shape-rendering="crispEdges">${groups.join('')}</svg>`
}

for (const n of names) fs.writeFileSync(path.join(out, `${n}.svg`), animatedSvg(ANIMATIONS[n]))

// ---- contact sheet ---------------------------------------------------------
const GAP = 12
function sheetRows() {
  return names.map((n) => {
    const anim = ANIMATIONS[n]
    const rows = frameRows(anim)
    const cells = rows.map((r, i) => {
      const f = anim.frames[i]
      return `<div class="cell"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${anim.w} ${anim.h}" width="${anim.w * px}" height="${anim.h * px}" shape-rendering="crispEdges">${rects(r)}</svg><div class="cap">${f.ms}ms ${f.beat}</div></div>`
    })
    return `<div class="name">${n}</div><div class="row">${cells.join('')}</div>`
  }).join('')
}
const body = sheetRows()

// Page and caption colours: the app's own theme tokens, so the sheet shows
// Klay on the real light and dark pages.
const css = fs.readFileSync(path.join(root, 'src/index.css'), 'utf8')
const token = (selector, name) => {
  const block = css.slice(css.indexOf(selector))
  const m = block.slice(0, block.indexOf('}')).match(new RegExp(`${name}:\\s*(#[0-9A-Fa-f]{3,8}|rgba?\\([^)]*\\))`))
  if (!m) { console.error(`token ${name} not found under ${selector}`); process.exit(1) }
  return m[1]
}
const LIGHT = { page: token(':root, [data-theme="light"]', '--surface-page'), text: token(':root, [data-theme="light"]', '--text-secondary') }
const DARK = { page: token('[data-theme="dark"]', '--surface-page'), text: token('[data-theme="dark"]', '--text-secondary') }
// Wide sheets wrap: a row of frames breaks past MAX_ROW px, so a long or
// large-px animation stays well inside Chrome's ~16k screenshot limit.
const MAX_ROW = 3800
const html = `<!doctype html><meta charset="utf-8"><style>
body{margin:0;background:${LIGHT.page};display:inline-flex;font:11px 'JetBrains Mono',ui-monospace,monospace}
.page{padding:${GAP}px;box-sizing:border-box;flex:none;max-width:${MAX_ROW + 2 * GAP}px}
.light{background:${LIGHT.page};color:${LIGHT.text}}.dark{background:${DARK.page};color:${DARK.text}}
.name{font-weight:700;margin:${GAP}px 0 6px}.row{display:flex;flex-wrap:wrap;gap:${GAP}px}
.cell{display:flex;flex-direction:column;align-items:center}.cap{margin-top:4px;white-space:nowrap}
svg{display:block}
</style><div class="page light" id="a">${body}</div><div class="page dark" id="b">${body}</div>`

const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ deviceScaleFactor: 1 })
await page.setContent(html)
const sheet = path.join(out, `${group ?? names[0]}-sheet.png`)
// Size the viewport to the whole sheet first: a clip is bounded by the
// viewport, so a sheet wider/taller than the default 1280×720 got cut off.
const measure = () => page.evaluate(() => {
  const a = document.getElementById('a').getBoundingClientRect()
  const b = document.getElementById('b').getBoundingClientRect()
  return { width: Math.ceil(b.right), height: Math.ceil(Math.max(a.bottom, b.bottom)) }
})
await page.setViewportSize(await measure())
const box = await measure()
await page.screenshot({ path: sheet, clip: { x: 0, y: 0, ...box } })
await browser.close()
fs.rmSync(path.dirname(bundle), { recursive: true, force: true })

console.log(`wrote ${names.map((n) => `${n}.svg`).join(', ')} and ${path.basename(sheet)} in ${out}`)
