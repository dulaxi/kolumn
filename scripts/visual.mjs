// Screenshot diff of the design-system catalog (/sandbox/system), so any
// change to a token or a ui/ primitive shows up as a pixel diff.
//
//   npm run visual          compare against the committed baselines
//   npm run visual:update   rewrite the baselines (review them, then commit)
//
// Baselines live in src/__tests__/__visual__/{light,dark}.png. On a failed
// comparison `<theme>-actual.png` and `<theme>-diff.png` are written beside
// them (gitignored — never commit those).
//
// Threshold: pixelmatch's per-pixel colour tolerance is 0.02 (library default
// 0.1), plus a 0.1% differing-pixel budget. Kolumn's palette is mostly
// near-neutrals, and at 0.1 a #FFFFFF -> #F0F0F0 surface change produced zero
// diff; 0.02 catches that while identical renders still compare at 0 pixels.
//
// Server: if VISUAL_BASE_URL is set, that dev server is used as-is;
// otherwise a throwaway Vite dev server is started (as og-generate.mjs does).
//
// Determinism: fresh browser context, 1280px wide at DPR 1, OS and in-app
// reduced motion, animations/transitions/carets killed by an injected
// stylesheet, and the run waits for document.fonts.ready. It FAILS LOUDLY
// if any font did not load — a baseline taken with fallback fonts is a
// baseline that lies.
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const DIR = join(ROOT, 'src', '__tests__', '__visual__')
const PORT = 5184
const THEMES = ['light', 'dark']
const THRESHOLD = 0.02 // pixelmatch per-pixel colour tolerance (see header)
const MAX_DIFF_RATIO = 0.001 // fail above 0.1% differing pixels
const UPDATE = process.argv.includes('--update')

const FREEZE_CSS = `
  *, *::before, *::after {
    animation: none !important;
    transition: none !important;
    caret-color: transparent !important;
    scroll-behavior: auto !important;
  }
`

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

function fail(msg) {
  console.error(`[visual] FAIL: ${msg}`)
  process.exitCode = 1
}

async function shoot(browser, baseUrl, theme) {
  // A fresh context per theme = a clean profile; nothing persisted by the
  // catalog's theme toggle can leak between runs or into the user's browser.
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    colorScheme: theme,
    locale: 'en-US',
    timezoneId: 'UTC',
  })
  await ctx.addInitScript((t) => {
    localStorage.setItem('kolumn-settings', JSON.stringify({ state: { theme: t, motion: 'reduced' }, version: 2 }))
  }, theme)
  const page = await ctx.newPage()
  const fontFailures = []
  page.on('response', (r) => {
    if (/\.(woff2?|ttf|otf)(\?|$)/.test(r.url()) && r.status() >= 400) fontFailures.push(`${r.status()} ${r.url()}`)
  })
  page.on('requestfailed', (r) => {
    if (/\.(woff2?|ttf|otf)(\?|$)/.test(r.url())) fontFailures.push(`failed ${r.url()}`)
  })

  await page.goto(`${baseUrl}/sandbox/system`, { waitUntil: 'networkidle' })
  await page.waitForSelector('h1')
  // /sandbox/system is not an app-themed route, so the page itself decides
  // the theme: drive the catalog's own toggle (persists only inside this
  // throwaway context).
  await page.getByRole('radio', { name: theme === 'dark' ? 'Dark' : 'Light' }).click()
  await page.addStyleTag({ content: FREEZE_CSS })
  // Fonts are lazy: load every declared face before checking, so an unused
  // face that 403s is still caught and a used one is certainly painted.
  const fontState = await page.evaluate(async () => {
    await Promise.allSettled([...document.fonts].map((f) => f.load()))
    await document.fonts.ready
    return [...document.fonts].map((f) => `${f.family}|${f.weight}|${f.status}`)
  })
  const bad = fontState.filter((s) => !s.endsWith('|loaded'))
  if (bad.length || fontFailures.length || fontState.length === 0) {
    await ctx.close()
    throw new Error(
      `fonts did not load (a baseline with fallback fonts is worthless).\n` +
        `  not loaded: ${bad.join(', ') || 'none'}\n  font requests: ${fontFailures.join(', ') || 'none'}\n` +
        `  faces seen: ${fontState.length}`,
    )
  }
  const attr = await page.evaluate(() => document.documentElement.getAttribute('data-theme'))
  if (attr !== theme) {
    await ctx.close()
    throw new Error(`expected data-theme="${theme}", page has "${attr}"`)
  }
  await page.mouse.move(0, 0)
  await page.evaluate(() => { window.scrollTo(0, 0); document.activeElement?.blur?.() })
  await page.waitForTimeout(200)
  const buf = await page.screenshot({ fullPage: true, animations: 'disabled', caret: 'hide' })
  await ctx.close()
  return buf
}

async function main() {
  mkdirSync(DIR, { recursive: true })
  let vite = null
  let baseUrl = process.env.VISUAL_BASE_URL
  if (!baseUrl) {
    baseUrl = `http://127.0.0.1:${PORT}`
    console.log(`[visual] starting dev server on port ${PORT}…`)
    vite = spawn(join(ROOT, 'node_modules', '.bin', 'vite'), ['--port', String(PORT), '--strictPort'], {
      cwd: ROOT,
      stdio: 'pipe',
    })
    let viteError = ''
    vite.stderr.on('data', (d) => { viteError += d.toString() })
    process.on('exit', () => vite.kill('SIGTERM'))
    try {
      await waitForServer(`${baseUrl}/sandbox/system`)
    } catch (err) {
      console.error(viteError)
      throw err
    }
  }

  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    for (const theme of THEMES) {
      const shot = await shoot(browser, baseUrl, theme)
      const basePath = join(DIR, `${theme}.png`)
      if (UPDATE) {
        writeFileSync(basePath, shot)
        console.log(`[visual] wrote ${theme}.png`)
        continue
      }
      if (!existsSync(basePath)) {
        fail(`no baseline for ${theme} — run npm run visual:update`)
        continue
      }
      const expected = PNG.sync.read(readFileSync(basePath))
      const actual = PNG.sync.read(shot)
      if (expected.width !== actual.width || expected.height !== actual.height) {
        writeFileSync(join(DIR, `${theme}-actual.png`), shot)
        fail(`${theme}: size ${actual.width}x${actual.height} != baseline ${expected.width}x${expected.height} (see ${theme}-actual.png)`)
        continue
      }
      const diff = new PNG({ width: expected.width, height: expected.height })
      const n = pixelmatch(expected.data, actual.data, diff.data, expected.width, expected.height, { threshold: THRESHOLD })
      const ratio = n / (expected.width * expected.height)
      console.log(`[visual] ${theme}: ${n} differing pixels (${(ratio * 100).toFixed(3)}%)`)
      if (n > 0) {
        writeFileSync(join(DIR, `${theme}-actual.png`), shot)
        writeFileSync(join(DIR, `${theme}-diff.png`), PNG.sync.write(diff))
      }
      if (ratio > MAX_DIFF_RATIO) fail(`${theme}: over ${MAX_DIFF_RATIO * 100}% differ (see ${theme}-diff.png)`)
    }
  } finally {
    await browser.close()
    if (vite) vite.kill('SIGTERM')
  }
}

main().catch((err) => {
  console.error(`[visual] FAIL: ${err.message}`)
  process.exit(1)
})
