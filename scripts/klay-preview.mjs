#!/usr/bin/env node
// Klay preview: renders scenes for owner review rounds.
//   node scripts/klay-preview.mjs <name...> [--out <dir>] [--px N] [--group <label>]
// Writes <name>.svg (animated SMIL loop, each frame's own ms) per name and one
// <group>-sheet.png (one row per animation, every frame left to right, light
// #FAF8F6 and dark #1B1B18 pages side by side). Output defaults to
// $TMPDIR/klay-preview and is refused inside the repo.
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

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
    const kt = [...new Set([0, t0, t1, 1])]
    const values = kt.map((k) => (k >= t0 && k < t1 ? 'visible' : 'hidden'))
    if (kt[kt.length - 1] !== 1) { kt.push(1); values.push('hidden') }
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
    return `<div class="name">${n}${anim.placeholder ? ' (placeholder)' : ''}</div><div class="row">${cells.join('')}</div>`
  }).join('')
}
const body = sheetRows()
const html = `<!doctype html><meta charset="utf-8"><style>
body{margin:0;background:#FAF8F6;display:inline-flex;font:11px 'JetBrains Mono',ui-monospace,monospace}
.page{padding:${GAP}px;box-sizing:border-box;flex:none}
.light{background:#FAF8F6;color:#33303B}.dark{background:#1B1B18;color:#E0DBD5}
.name{font-weight:700;margin:${GAP}px 0 6px}.row{display:flex;gap:${GAP}px}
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
