import { chromium } from 'playwright-core'
const b = await chromium.launch({ channel:'chrome', headless:true })
const url = process.argv[2] ?? 'http://127.0.0.1:3000/'
const ctx = await b.newContext({viewport:{width:1280,height:800}})
const p = await ctx.newPage()
await p.goto(url,{waitUntil:'networkidle'})

// 1. Tab order + focus visibility (2.1.1, 2.4.3, 2.4.7, 2.4.11)
console.log('--- TAB ORDER')
for (let i=0;i<5;i++){
  await p.keyboard.press('Tab')
  const f = await p.evaluate(()=>{const e=document.activeElement; if(!e||e===document.body) return null; const c=getComputedStyle(e); const r=e.getBoundingClientRect();
    return {tag:e.tagName, role:e.getAttribute('role'), name:(e.getAttribute('aria-label')||e.textContent||e.id).trim().slice(0,30), boxShadow:c.boxShadow!=='none'?'yes':'no', outline:c.outlineStyle!=='none'?c.outlineWidth:'none', w:Math.round(r.width), h:Math.round(r.height)}})
  console.log(i+1, JSON.stringify(f))
}

// 2. Keyboard-only error flow: submit empty form with Enter on button
await p.goto(url,{waitUntil:'networkidle'})
await p.getByRole('button',{name:'Generate Speech'}).focus()
await p.keyboard.press('Enter')
await p.waitForSelector('[data-slot="form-message"]')
const act = await p.evaluate(()=>({active:document.activeElement?.tagName+'#'+(document.activeElement?.id||''), msg:document.querySelector('[data-slot="form-message"]')?.textContent, invalid:document.querySelector('textarea')?.getAttribute('aria-invalid'), describedby:document.querySelector('textarea')?.getAttribute('aria-describedby')}))
console.log('--- EMPTY SUBMIT', JSON.stringify(act))

// 3. Over-limit text -> client validation message
await p.locator('textarea').fill('a'.repeat(5001))
await p.getByRole('button',{name:'Generate Speech'}).click()
await p.waitForTimeout(300)
console.log('--- OVER LIMIT', await p.locator('[data-slot="form-message"]').first().textContent())

// 4. Native select via keyboard: type-ahead picks an option without opening the list
await p.goto(url,{waitUntil:'networkidle'})
const lang = p.getByRole('combobox',{name:'Select Language'})
await lang.focus()
await p.keyboard.type('French')
console.log('--- KEYBOARD SELECT language ->', await lang.evaluate(e=>e.options[e.selectedIndex].text), '| voice ->', await p.getByRole('combobox',{name:'Select Voice'}).evaluate(e=>e.options[e.selectedIndex].text), '| status ->', await p.locator('[role=status]').textContent())
console.log('--- OPTION LABELS with parentheses:', JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('option')].map(o=>o.textContent).filter(t=>/[()]/.test(t)))))

// 5. Target sizes (2.5.8 min 24x24)
console.log('--- TARGET SIZES', JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('button,select,textarea')].map(e=>{const r=e.getBoundingClientRect();return e.tagName+':'+Math.round(r.width)+'x'+Math.round(r.height)}))))

// 6. Text spacing override (1.4.12)
await p.addStyleTag({content:'*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important} p{margin-bottom:2em!important}'})
const clipped = await p.evaluate(()=>[...document.querySelectorAll('label,button,h1,select')].filter(e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1).map(e=>e.tagName+':'+e.textContent.trim().slice(0,25)))
console.log('--- TEXT SPACING clipped elements:', JSON.stringify(clipped))

// 7. 200% / 400% zoom equivalents: horizontal scroll?
for (const w of [640,320]) { await p.setViewportSize({width:w,height:800}); console.log('--- viewport',w,'horizontal overflow:', await p.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth)) }
await ctx.close()

// 8. Forced colors + reduced motion
const c2 = await b.newContext({viewport:{width:1280,height:800}, forcedColors:'active', reducedMotion:'reduce'})
const p2 = await c2.newPage(); await p2.goto(url,{waitUntil:'networkidle'})
await p2.screenshot({path:'/tmp/a11y-tools/forced-colors.png'})
console.log('--- forced-colors screenshot saved')
await b.close()
