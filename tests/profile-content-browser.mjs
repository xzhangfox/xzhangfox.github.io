import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
const {chromium}=await import(process.env.FLUX_PLAYWRIGHT_MODULE?pathToFileURL(process.env.FLUX_PLAYWRIGHT_MODULE).href:'playwright')
const browser=await chromium.launch({headless:true,executablePath:process.env.FLUX_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
const base=process.env.PORTFOLIO_TEST_URL||'http://127.0.0.1:4240'
fs.mkdirSync('artifacts',{recursive:true})
const results=[]
try{for(const width of (process.env.PROFILE_WIDTHS||'1440,768,390,320').split(',').map(Number)){
 const context=await browser.newContext({viewport:{width,height:960},locale:'en-US'})
 await context.addInitScript(()=>{localStorage.setItem('portfolio-language','en');localStorage.setItem('portfolio-scene-motion','reduced');localStorage.setItem('flux_ambient_v2',JSON.stringify({hour:12,weather:'clear',language:'en'}))})
 await context.route('**/api.counterapi.dev/**',r=>r.fulfill({json:{count:0}}))
 const page=await context.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/hydrat|shader|THREE/i.test(m.text()))errors.push(m.text())})
 await page.goto(base,{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>document.documentElement.dataset.skyReady==='true'&&!document.querySelector('.sky-startup'),null,{timeout:60000})
 assert.match(await page.locator('.sky-eyebrow').innerText(),/FULL-STACK DATA SCIENTIST/)
 const overflow=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)
 assert.ok(await overflow(),'hero fits '+width)
 if(width===1440||width===390)await page.screenshot({path:`artifacts/profile-hero-${width}.png`})
 const focus=page.locator('[data-role-focus]')
 await focus.scrollIntoViewIfNeeded();await page.waitForTimeout(900)
 const roleCases=[['FDE','Forward Deployed Engineering','manufacturing'],['Data Science','Modeling with a defensible evaluation','valuation'],['Data Engineering','Data systems that support the product','performance'],['AI Engineering','Useful AI with explicit boundaries','analytics']]
 for(const [label,title,target]of roleCases){
   await focus.getByRole('tab',{name:label,exact:true}).click()
   await focus.getByRole('heading',{name:title,exact:true}).waitFor({state:'visible'})
   assert.equal(await focus.getByRole('tab',{name:label,exact:true}).getAttribute('aria-selected'),'true')
   await focus.getByRole('tabpanel').getByRole('button').click()
   await page.waitForFunction(target=>document.querySelector('#experience-'+target)?.open,target)
   assert.equal(await page.evaluate(()=>document.activeElement?.tagName),'SUMMARY','role link moves focus to the evidence')
   await focus.scrollIntoViewIfNeeded()
 }
 await focus.getByRole('tab',{name:'FDE',exact:true}).click();await page.keyboard.press('End')
 assert.equal(await focus.getByRole('tab',{name:'AI Engineering',exact:true}).getAttribute('aria-selected'),'true')
 await page.keyboard.press('Home');assert.equal(await focus.getByRole('tab',{name:'FDE',exact:true}).getAttribute('aria-selected'),'true')
 await page.keyboard.press('ArrowRight');assert.equal(await focus.getByRole('tab',{name:'Data Science',exact:true}).getAttribute('aria-selected'),'true')
 assert.ok(await overflow(),'role panel fits '+width)
 if(width===1440||width===390){await focus.getByRole('tab',{name:'FDE',exact:true}).click();await page.locator('#about').scrollIntoViewIfNeeded();await page.waitForTimeout(900);await page.locator('#about').screenshot({path:`artifacts/profile-about-${width}.png`});await focus.screenshot({path:`artifacts/profile-roles-${width}.png`})}
 const work=page.locator('#experience')
 await work.scrollIntoViewIfNeeded();await page.waitForTimeout(900)
 assert.equal(await work.locator('details').count(),6)
 for(const details of await work.locator('details').all()){
   const summary=details.locator('summary');await summary.focus();await page.keyboard.press('Enter')
   if(!await details.evaluate(e=>e.open)){await summary.focus();await page.keyboard.press('Enter')}
   assert.equal(await details.evaluate(e=>e.open),true)
 }
 assert.ok(await overflow(),'experience fits '+width)
 if(width===1440||width===390)await page.screenshot({path:`artifacts/profile-experience-${width}.png`})
 await page.locator('#skills').scrollIntoViewIfNeeded();await page.waitForTimeout(900);assert.ok(await overflow(),'skills fit '+width)
 if(width===1440)await page.screenshot({path:'artifacts/profile-skills-1440.png'})
 await page.getByRole('button',{name:'Switch language',exact:true}).click()
 await page.locator('#about').scrollIntoViewIfNeeded();await page.waitForTimeout(900)
 await focus.getByRole('tab',{name:'数据工程',exact:true}).click()
 assert.equal(await focus.getByRole('heading',{name:'支撑产品的数据系统',exact:true}).isVisible(),true)
 assert.match(await page.locator('#experience').innerText(),/全栈数据科学家/)
 assert.match(await page.locator('#education').innerText(),/经济学/)
 assert.ok(await overflow(),'Chinese layout fits '+width)
 const resume=page.locator('a[href="/Resume-zh.pdf"]').first();assert.equal(await resume.count(),1)
 if(width===1440||width===390){await page.screenshot({path:`artifacts/profile-zh-${width}.png`})}
 assert.deepEqual(errors,[])
 results.push({width,roles:4,nativeExperienceDisclosure:true,keyboard:true,bilingual:true,noOverflow:true})
 await context.close();console.log('PASS profile content',width)
}
 fs.writeFileSync('artifacts/profile-content-checks.json',JSON.stringify(results,null,2))
}finally{await browser.close()}
