// Run against the static export: npm run build; python -m http.server 4240 --directory out
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
const {chromium}=await import(process.env.FLUX_PLAYWRIGHT_MODULE?pathToFileURL(process.env.FLUX_PLAYWRIGHT_MODULE).href:'playwright')
const browser=await chromium.launch({headless:true,executablePath:process.env.FLUX_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
const base=process.env.PORTFOLIO_TEST_URL||'http://127.0.0.1:4240'
fs.mkdirSync('artifacts',{recursive:true})
const failures=[]
const watch=page=>{page.on('pageerror',e=>failures.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/shader|THREE|hydrat/i.test(m.text()))failures.push(m.text())})}
try{
  // Stop the cloud response, rather than adding an artificial production delay.
  for(const viewport of [{width:1440,height:960},{width:390,height:844}]){
    const context=await browser.newContext({viewport})
    await context.addInitScript(()=>localStorage.setItem('portfolio-scene-motion','full'))
    let release;const cloudGate=new Promise(resolve=>release=resolve)
    await context.route('**/scene/glass-clouds-v1.webp',async route=>{await cloudGate;await route.continue()})
    const page=await context.newPage();watch(page)
    await page.goto(base,{waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>document.querySelector('.hero-atmosphere-canvas')?.dataset.ready==='true',null,{timeout:60000})
    assert.equal(await page.locator('html').getAttribute('data-sky-ready'),null,'wait for cloud imagery before dismissing')
    const startup=page.locator('.sky-startup'),flight=page.locator('.sky-startup-flight')
    assert.equal(await startup.evaluate(e=>getComputedStyle(e).visibility),'visible')
    assert.equal(await page.locator('.portfolio-entrance').evaluate(e=>getComputedStyle(e).visibility),'hidden','the entire main interface stays hidden')
    assert.equal(await page.locator('.scene-controls').evaluate(e=>getComputedStyle(e).visibility),'hidden','settings stay hidden too')
    assert.equal(await page.getByRole('heading',{name:'Xi Zhang',exact:true}).isVisible(),false)
    assert.equal(await page.getByRole('button',{name:'View Projects',exact:true}).count(),0,'hidden buttons are absent from accessibility tree')
    await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(()=>document.activeElement===document.body),true,'cannot tab into the hidden interface: '+await page.evaluate(()=>document.activeElement?.outerHTML.slice(0,500)))
    await page.mouse.wheel(0,600);await page.waitForTimeout(100)
    assert.equal(await page.evaluate(()=>scrollY),0,'intro cannot scroll away')
    const before=await flight.evaluate(e=>getComputedStyle(e).transform)
    await page.waitForTimeout(200)
    assert.notEqual(await flight.evaluate(e=>getComputedStyle(e).transform),before,'CSS flight runs while renderer waits')
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no phone overflow')
    await page.screenshot({path:`artifacts/startup-${viewport.width}.png`})
    release()
    await page.waitForFunction(()=>document.documentElement.dataset.skyReady==='true',null,{timeout:60000})
    await page.waitForTimeout(250)
    const fade=await page.evaluate(()=>({glass:+getComputedStyle(document.querySelector('.sky-startup')).opacity,main:+getComputedStyle(document.querySelector('.portfolio-entrance')).opacity}))
    assert.ok(fade.glass>0&&fade.glass<1&&fade.main>0&&fade.main<1,'glass and complete interface crossfade smoothly: '+JSON.stringify(fade))
    await page.screenshot({path:`artifacts/startup-reveal-${viewport.width}.png`})
    await page.waitForFunction(()=>!document.querySelector('.sky-startup'))
    assert.equal(await page.locator('.hero-atmosphere-canvas').getAttribute('data-clouds'),'ready')
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('.portfolio-entrance')).opacity==='1')
    await page.screenshot({path:`artifacts/startup-ready-${viewport.width}.png`})
    await page.getByRole('button',{name:'View Projects',exact:true}).click()
    await page.waitForFunction(()=>scrollY>200)
    await context.close()
    console.log(`PASS ${viewport.width}px: glass-only intro, foreground flight, hidden UI, ready crossfade and CTA`)
  }
  // With JavaScript disabled, skip the intro and provide a readable static page.
  const noJS=await browser.newContext({javaScriptEnabled:false,viewport:{width:1180,height:726}})
  const plain=await noJS.newPage();await plain.goto(base)
  assert.equal(await plain.locator('.sky-startup').isVisible(),false,'noscript bypasses the intro')
  assert.equal(await plain.getByRole('heading',{name:'Xi Zhang',exact:true}).isVisible(),true)
  await noJS.close();console.log('PASS no-JavaScript static fallback')
  for(const preference of ['os','saved']){
    const reduced=await browser.newContext({reducedMotion:preference==='os'?'reduce':'no-preference'})
    if(preference==='saved')await reduced.addInitScript(()=>localStorage.setItem('portfolio-scene-motion','reduced'))
    await reduced.route('**/scene/glass-clouds-v1.webp',route=>route.abort())
    const page=await reduced.newPage();watch(page);await page.goto(base,{waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>document.documentElement.dataset.skyReady==='true',null,{timeout:60000})
    assert.equal(await page.locator('.sky-startup-flight').evaluate(e=>getComputedStyle(e).animationName),'none')
    assert.equal(await page.locator('.hero-atmosphere-canvas').getAttribute('data-clouds'),'fallback')
    await reduced.close();console.log(`PASS ${preference} reduced motion and failed cloud asset fallback`)
  }
  // The intro itself must appear before any client scripts can run.
  const first=await browser.newContext({viewport:{width:1180,height:726}})
  let startJS;const scriptGate=new Promise(resolve=>startJS=resolve)
  await first.route('**/_next/static/chunks/*.js',async route=>{await scriptGate;await route.continue()})
  const initial=await first.newPage();await initial.goto(base,{waitUntil:'commit'})
  await initial.locator('.sky-startup-flight').waitFor({state:'visible'})
  assert.equal(await initial.locator('.portfolio-entrance').evaluate(e=>getComputedStyle(e).visibility),'hidden')
  const crossing=await initial.evaluate(()=>{
    const flight=document.querySelector('.sky-startup-flight'),drift=document.querySelector('.sky-startup-drift'),motions=[...flight.getAnimations(),...drift.getAnimations()]
    motions.forEach(a=>a.pause())
    return [.2,.5,.8].map(t=>{motions.forEach(a=>a.currentTime=t*7600);const r=drift.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2,width:flight.getBoundingClientRect().width}})
  })
  assert.ok(crossing[0].x<crossing[1].x&&crossing[1].x<crossing[2].x,'loader flies from left to right')
  assert.ok(Math.max(...crossing.map(p=>p.y))-Math.min(...crossing.map(p=>p.y))>35,'crossing follows a curved vertical path')
  assert.ok(crossing.every(p=>p.width<=50),'loading butterfly stays small')
  await initial.screenshot({path:'artifacts/startup-first-paint.png'})
  startJS();await first.close();console.log('PASS glass and butterfly before hydration')
  assert.deepEqual(failures,[])
}finally{await browser.close()}
