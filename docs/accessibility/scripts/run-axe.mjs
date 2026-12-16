import { chromium } from 'playwright-core'
import { readFileSync, writeFileSync } from 'node:fs'

const url = process.argv[2]
const out = process.argv[3]
const axeSrc = readFileSync(new URL('./node_modules/axe-core/axe.min.js', import.meta.url), 'utf8')

const browser = await chromium.launch({ channel: 'chrome', headless: true })
const results = {}

async function scan(label, viewport, setup) {
  const ctx = await browser.newContext({ viewport, ...(setup?.ctx ?? {}) })
  const page = await ctx.newPage()
  await page.goto(url, { waitUntil: 'networkidle' })
  if (setup?.after) await setup.after(page)
  await page.evaluate(axeSrc)
  const r = await page.evaluate(() =>
    axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] },
    })
  )
  results[label] = {
    violations: r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.map((n) => n.target.join(' ')) })),
    incomplete: r.incomplete.map((v) => ({ id: v.id, help: v.help, nodes: v.nodes.map((n) => n.target.join(' ')) })),
    passes: r.passes.length,
  }
  await ctx.close()
}

await scan('desktop-1280', { width: 1280, height: 800 })
await scan('reflow-320', { width: 320, height: 640 })
await scan('desktop-error-state', { width: 1280, height: 800 }, {
  after: async (p) => {
    await p.getByRole('button', { name: 'Generate Speech' }).click() // empty text -> validation error
    await p.waitForSelector('[data-slot="form-message"]')
  },
})
await scan('desktop-select-open', { width: 1280, height: 800 }, {
  after: async (p) => {
    await p.getByRole('combobox').first().click()
    await p.waitForSelector('[role="listbox"]')
    await p.waitForTimeout(800) // let the open animation finish before measuring contrast
  },
})
await browser.close()
writeFileSync(out, JSON.stringify({ axeVersion: '4.14.1', url, results }, null, 2))
for (const [k, v] of Object.entries(results)) {
  console.log(`\n== ${k}: ${v.violations.length} violations, ${v.incomplete.length} needs-review, ${v.passes} passes`)
  for (const x of v.violations) console.log(`  [${x.impact}] ${x.id}: ${x.help}\n     ${x.nodes.join('\n     ')}`)
  for (const x of v.incomplete) console.log(`  [review] ${x.id}: ${x.help}\n     ${x.nodes.join('\n     ')}`)
}
