// Verifies the preview flow against a running production build.
// Usage: node preview-e2e.mjs [url]   (needs playwright-core and axe-core installed alongside)
// NOTE: generates real speech, so the sample text is sent to the Microsoft TTS service.
import { chromium } from 'playwright-core'
import { readFileSync, statSync } from 'node:fs'
const url = process.argv[2] ?? 'http://127.0.0.1:3000/'
const axeSrc = readFileSync(new URL('./node_modules/axe-core/axe.min.js', import.meta.url), 'utf8')
const b = await chromium.launch({ channel: 'chrome', headless: true })
const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1280, height: 800 } })
const p = await ctx.newPage()
let autoDownloads = 0
p.on('download', () => autoDownloads++)
await p.goto(url, { waitUntil: 'networkidle' })
console.log('preview before generating:', await p.locator('#preview-heading').count())
await p.locator('textarea').fill('This is a test.')
await p.getByRole('button', { name: 'Generate Speech' }).click()
await p.waitForSelector('audio[controls]', { timeout: 45000 })
await p.waitForTimeout(1500)
console.log('downloads triggered by generating:', autoDownloads, '(expected 0)')
const a = await p.evaluate(() => { const e = document.querySelector('audio'); return { src: e.src.slice(0, 5), autoplay: e.autoplay, paused: e.paused, duration: e.duration, label: e.getAttribute('aria-label'), readyState: e.readyState } })
console.log('audio:', JSON.stringify(a))
console.log('status:', await p.locator('[role=status]').textContent())
// keyboard order: Generate button -> audio -> Download link
await p.getByRole('button', { name: 'Generate Speech' }).focus()
const order = []
for (let i = 0; i < 3; i++) { await p.keyboard.press('Tab'); order.push(await p.evaluate(() => { const e = document.activeElement; return e.tagName + (e.getAttribute('aria-label') ? `[${e.getAttribute('aria-label')}]` : ':' + e.textContent.trim().slice(0, 20)) })) }
console.log('tab order after Generate:', JSON.stringify(order))
// axe with preview visible
await p.evaluate(axeSrc)
const r = await p.evaluate(() => axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } }))
console.log('axe (preview visible):', r.violations.length, 'violations,', r.incomplete.length, 'needs review')
for (const v of [...r.violations, ...r.incomplete]) console.log('  ', v.id, v.help, v.nodes.map(n => n.target.join(' ')).join(' | '))
// 320px reflow with preview
await p.setViewportSize({ width: 320, height: 800 })
console.log('320px horizontal overflow with preview:', await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth))
await p.setViewportSize({ width: 1280, height: 800 })
// explicit download
const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('link', { name: 'Download MP3' }).click()])
await dl.saveAs('/tmp/a11y-tools/preview.mp3')
console.log('explicit download:', dl.suggestedFilename(), statSync('/tmp/a11y-tools/preview.mp3').size, 'bytes')
// stale preview hidden when text changes
await p.locator('textarea').fill('This is a different test.')
await p.waitForTimeout(200)
console.log('preview after editing text:', await p.locator('#preview-heading').count(), '(expected 0)')
await b.close()
