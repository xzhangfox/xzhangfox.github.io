import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
const {chromium}=await import(process.env.FLUX_PLAYWRIGHT_MODULE?pathToFileURL(process.env.FLUX_PLAYWRIGHT_MODULE).href:'playwright')
const browser=await chromium.launch({headless:true,executablePath:process.env.FLUX_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
const base=process.env.PORTFOLIO_TEST_URL||'http://127.0.0.1:4240'
fs.mkdirSync('artifacts',{recursive:true})
const errors=[]
try{
  const context=await browser.newContext({viewport:{width:1180,height:800}})
  await context.addInitScript(()=>{
    localStorage.setItem('portfolio-scene-motion','full')
    localStorage.setItem('flux_ambient_v2',JSON.stringify({hour:9,weather:'mist',language:'en'}))
    window.reviewCanvases=[];const create=document.createElement.bind(document)
    document.createElement=function(tag,...args){const el=create(tag,...args);if(tag==='canvas')window.reviewCanvases.push(el);return el}
    // Make the review landing reproducible; production still uses natural randomness.
    let seed=17;Math.random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
  })
  const page=await context.newPage()
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/THREE|shader|hydrat/i.test(m.text()))errors.push(m.text())})
  await page.goto(base+'/?morpho=classic',{waitUntil:'domcontentloaded'})
  const canvas=page.locator('.hero-atmosphere-canvas')
  await page.waitForFunction(()=>document.querySelector('.hero-atmosphere-canvas')?.dataset.morphoState==='enter',null,{timeout:60000})
  await page.screenshot({path:'artifacts/morpho-flight.png'})
  await page.waitForFunction(()=>document.querySelector('.hero-atmosphere-canvas')?.dataset.morphoState==='walk',null,{timeout:60000})
  assert.equal(await canvas.getAttribute('data-morpho-face'),'ventral')
  const art=await page.evaluate(()=>{
    const sprite=window.reviewCanvases.find(c=>c.dataset.morphoSurface==='ventral'),ctx=sprite.getContext('2d'),data=ctx.getImageData(0,0,sprite.width,sprite.height).data
    let blue=0;for(let i=0;i<data.length;i+=4)if(data[i+3]>30&&data[i+2]>data[i]*1.4&&data[i+2]>data[i+1]*1.05)blue++
    return{blue,abdomen:ctx.getImageData(Math.floor(sprite.width/2),Math.floor(sprite.height*.61),1,1).data[3]}
  })
  assert.ok(art.blue>1000,'ventral wings use the requested blue palette')
  assert.ok(art.abdomen<120,'abdomen is subordinate to the frosted wing silhouette')
  await page.waitForFunction(()=>+document.querySelector('.hero-atmosphere-canvas')?.dataset.footprints>1,null,{timeout:20000})
  const planted=+(await canvas.getAttribute('data-morpho-planted'));assert.ok(planted>=3&&planted<=4)
  await page.screenshot({path:'artifacts/morpho-walking.png'})
  for(const surface of ['ventral','contact']){
    const data=await page.evaluate(surface=>window.reviewCanvases.find(c=>c.dataset.morphoSurface===surface).toDataURL('image/png').split(',')[1],surface)
    fs.writeFileSync(`artifacts/morpho-${surface}.png`,Buffer.from(data,'base64'))
  }
  const before=+(await canvas.getAttribute('data-footprints'))
  await page.waitForTimeout(2200)
  assert.ok(+(await canvas.getAttribute('data-footprints'))>before,'new footfalls leave small condensation clearings')
  console.log('PASS soft blue ventral face, faint abdomen, articulated walk and condensation footprints')
  // Switching to reduced motion removes the live animal and stops its simulation.
  await page.getByRole('button',{name:'Settings',exact:true}).click()
  await page.getByText('App options',{exact:true}).click()
  await page.getByRole('checkbox',{name:'Reduce motion',exact:true}).check()
  await page.keyboard.press('Escape')
  await page.waitForFunction(()=>document.querySelector('.hero-atmosphere-canvas')?.dataset.morphoState==='idle')
  const time=await canvas.getAttribute('data-render-time');await page.waitForTimeout(300);assert.equal(await canvas.getAttribute('data-render-time'),time)
  assert.deepEqual(errors,[]);await context.close()
  console.log('PASS reduced-motion reset and no shader/runtime errors')
}finally{await browser.close()}
