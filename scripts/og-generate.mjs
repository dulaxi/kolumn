// Generates one Open Graph share image per marketing page and writes it to
// public/og/<slug>.png. Run via `npm run og`.
//
// Why this exists rather than a build-time renderer: Railway builds this
// app, and shipping headless Chrome into that build would make it slow and
// fragile. Instead this is a local, one-off step — generate the PNGs here,
// commit them, and the production build never touches a browser (see
// scripts/prerender.mjs, which is a pure Node/JSDOM-free HTML serializer).
//
// How it works:
//   1. Boots a throwaway Vite dev server on its own port.
//   2. For each entry in src/content/marketing-routes.js, works out which
//      of the three approved OG layouts it uses (src/lib/ogMeta.js) and
//      opens /sandbox/asset-preview on the dev server with that layout's
//      copy as query params (see src/pages/AssetPreviewSandbox.jsx's
//      single-card render mode).
//   3. Screenshots the exact 1200×630 card and writes public/og/<slug>.png.
//
// MARKETING_ROUTES itself has extensionless relative imports (fine for
// Vite, not resolvable by plain Node ESM) — rather than reimplement Vite's
// resolver, the route list is read out of the *browser*, via the dev
// server's own module graph, exactly like any other ESM import during dev.
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { mkdirSync, readdirSync, unlinkSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ogLayoutForPath, ogSectionForPath, ogSlugForPath, ogHeadlineForRoute, ogCardForPath } from '../src/lib/ogMeta.js'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const OUT_DIR = join(ROOT, 'public', 'og')
const PORT = 5183
const BASE_URL = `http://127.0.0.1:${PORT}`

// Faces the OG layouts paint with: Inter (body), JetBrains Mono (eyebrows),
// Clash Grotesk (headlines) and the Phosphor icon font (layout B's card
// icon). A card shot with a fallback face is wrong and gets committed, so
// any font that 4xxs or fails to load stops the run (as scripts/visual.mjs).
const REQUIRED_FONTS = ['Inter Variable', 'JetBrains Mono', 'Clash Grotesk', 'Phosphor']
const isFontUrl = (url) => /\.(woff2?|ttf|otf)(\?|$)/.test(url)

// Loads every declared face, then throws unless each required family has a
// loaded face, no face errored and no font request failed.
async function assertFontsLoaded(page, fontFailures, where) {
  const faces = await page.evaluate(async () => {
    await Promise.allSettled([...document.fonts].map((f) => f.load()))
    await document.fonts.ready
    return [...document.fonts].map((f) => ({ family: f.family.replace(/^["']|["']$/g, ''), weight: f.weight, status: f.status }))
  })
  const failed = faces.filter((f) => f.status !== 'loaded').map((f) => `${f.family} ${f.weight} (${f.status})`)
  const missing = REQUIRED_FONTS.filter((fam) => !faces.some((f) => f.family === fam && f.status === 'loaded'))
  if (failed.length || missing.length || fontFailures.length) {
    throw new Error(
      `[og] fonts did not load on ${where} — refusing to write images with fallback fonts.\n` +
        `  required but not loaded: ${missing.join(', ') || 'none'}\n` +
        `  faces not loaded: ${failed.join(', ') || 'none'}\n` +
        `  font requests: ${fontFailures.join(', ') || 'none'}`,
    )
  }
}

function waitForServer(url, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs
  return new Promise((resolve, reject) => {
    const tick = async () => {
      try {
        const res = await fetch(url)
        if (res.ok || res.status === 404) return resolve()
      } catch {
        // not up yet
      }
      if (Date.now() > deadline) return reject(new Error(`dev server did not come up at ${url}`))
      setTimeout(tick, 300)
    }
    tick()
  })
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true })

  console.log(`[og] starting dev server on port ${PORT}…`)
  const vite = spawn(join(ROOT, 'node_modules', '.bin', 'vite'), ['--port', String(PORT), '--strictPort'], {
    cwd: ROOT,
    stdio: 'pipe',
  })
  let viteError = ''
  vite.stderr.on('data', (d) => { viteError += d.toString() })
  const killServer = () => { vite.kill('SIGTERM') }
  process.on('exit', killServer)

  let browser
  try {
    try {
      await waitForServer(`${BASE_URL}/sandbox/asset-preview`)
    } catch (err) {
      console.error(viteError)
      throw err
    }

    browser = await chromium.launch({ channel: 'chrome', headless: true })
    const ctx = await browser.newContext({ viewport: { width: 1300, height: 730 }, deviceScaleFactor: 1 })
    const page = await ctx.newPage()
    const fontFailures = []
    page.on('response', (r) => {
      if (isFontUrl(r.url()) && r.status() >= 400) fontFailures.push(`${r.status()} ${r.url()}`)
    })
    page.on('requestfailed', (r) => {
      if (isFontUrl(r.url())) fontFailures.push(`failed ${r.url()}`)
    })

    // Pull the route registry out of the dev server's own module graph — see
    // header comment for why this runs in-browser rather than in Node.
    await page.goto(`${BASE_URL}/sandbox/asset-preview`, { waitUntil: 'networkidle' })
    const routes = await page.evaluate(async () => {
      const mod = await import('/src/content/marketing-routes.js')
      return mod.MARKETING_ROUTES.map((r) => ({ path: r.path, title: r.title, description: r.description }))
    })
    console.log(`[og] ${routes.length} routes in the registry`)

    let count = 0
    for (const route of routes) {
      const layout = ogLayoutForPath(route.path)
      const eyebrow = ogSectionForPath(route.path)
      const title = ogHeadlineForRoute(route, eyebrow)
      const params = new URLSearchParams({ layout, title })
      if (layout === 'A' || layout === 'C') params.set('eyebrow', eyebrow)
      if (layout === 'B') {
        params.set('subhead', route.description)
        // each B page gets its own card, so shares of / and /pricing differ
        const c = ogCardForPath(route.path)
        params.set('card', c.title)
        params.set('cardIcon', c.icon)
        params.set('cardLabel', c.label)
        params.set('cardCheck', c.checklist.join('/'))
      }

      const url = `${BASE_URL}/sandbox/asset-preview?${params.toString()}`
      await page.goto(url, { waitUntil: 'networkidle' })
      await assertFontsLoaded(page, fontFailures, route.path)

      const slug = ogSlugForPath(route.path)
      const file = join(OUT_DIR, `${slug}.png`)
      await page.locator('[data-og-card]').screenshot({ path: file })
      count++
      console.log(`[og] ${route.path} (${layout}) → public/og/${slug}.png`)
    }

    // Remove stale images for routes that no longer exist.
    const expected = new Set(routes.map((r) => `${ogSlugForPath(r.path)}.png`))
    for (const file of readdirSync(OUT_DIR)) {
      if (file.endsWith('.png') && !expected.has(file)) {
        unlinkSync(join(OUT_DIR, file))
        console.log(`[og] removed stale public/og/${file}`)
      }
    }

    console.log(`[og] done — ${count} images written to public/og/`)
  } finally {
    // Always release the browser and the vite server, success or failure.
    await browser?.close().catch(() => {})
    killServer()
    process.off('exit', killServer)
  }
}

main().catch((err) => {
  console.error('[og] failed:', err)
  process.exit(1)
})
