import assert from 'node:assert/strict'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
const { chromium } = await import(process.env.FLUX_PLAYWRIGHT_MODULE ? pathToFileURL(process.env.FLUX_PLAYWRIGHT_MODULE).href : 'playwright')
fs.mkdirSync('artifacts', { recursive: true })
const browser = await chromium.launch({ headless: true, executablePath: process.env.FLUX_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--enable-unsafe-swiftshader'] })
const results = []
try {
  for (const width of [1440, 390]) {
    const context = await browser.newContext({ viewport: { width, height: 960 } })
    await context.addInitScript(() => { localStorage.setItem('portfolio-language', 'en'); localStorage.setItem('portfolio-presentation', 'depends'); localStorage.setItem('portfolio-scene-motion', 'reduced') })
    await context.route('**/api.counterapi.dev/**', route => route.fulfill({ json: { count: 0 } }))
    let release
    const gate = new Promise(resolve => { release = resolve })
    await context.route('**/cinema/grocery-materials.webp', async route => { await gate; await route.continue() })
    const page = await context.newPage(), errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
    await page.goto(process.env.PORTFOLIO_TEST_URL || 'http://127.0.0.1:4240', { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => document.documentElement.dataset.skyReady === 'true' && !document.querySelector('.sky-startup'))
    await page.getByRole('button', { name: 'View Projects', exact: true }).click()
    await page.waitForFunction(() => document.documentElement.dataset.cinemaScene === 'projects')
    await page.waitForTimeout(1400)
    await page.evaluate(() => {
      // Inspect the actual renderer without exposing test hooks in production.
      const el = document.querySelector('.grocery-world')
      for (let fiber = el[Object.keys(el).find(key => key.startsWith('__reactFiber'))]; fiber && !window.testGrocery; fiber = fiber.return) {
        for (let hook = fiber.memoizedState; hook && typeof hook === 'object'; hook = hook.next) {
          const value = hook.memoizedState?.current
          if (value?.scene && value?.products && value?.renderer) { window.testGrocery = value; break }
        }
      }
      const app = window.testGrocery
      if (!app) throw Error('Renderer not found')
      app.renderer.render(app.scene, app.camera)
      const gl = app.renderer.getContext(), { width, height } = gl.canvas
      window.testBeforePixels = new Uint8Array(width * height * 4)
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, window.testBeforePixels)
    })
    release()
    await page.waitForFunction(() => {
      let loaded = false
      window.testGrocery.machine.traverse(object => {
        if (object.material?.map?.image instanceof HTMLImageElement && object.material.map.image.naturalWidth === 1448) loaded = true
      })
      return loaded
    })
    await page.waitForTimeout(500)
    const changedPixels = await page.evaluate(() => {
      const app = window.testGrocery
      app.renderer.render(app.scene, app.camera)
      const gl = app.renderer.getContext(), { width, height } = gl.canvas, after = new Uint8Array(width * height * 4)
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, after)
      let changed = 0
      for (let i = 0; i < after.length; i += 4) if (Math.abs(after[i] - window.testBeforePixels[i]) + Math.abs(after[i + 1] - window.testBeforePixels[i + 1]) + Math.abs(after[i + 2] - window.testBeforePixels[i + 2]) > 20) changed++
      return changed
    })
    assert.ok(changedPixels > 5000, `Delayed atlas must change rendered GPU pixels, got ${changedPixels}`)
    assert.deepEqual(errors, [])
    await page.screenshot({ path: `artifacts/cinema-store-final-${width}.png` })
    results.push({ width, changedPixels, delayedColdUpload: 'passed', errors })
    console.log(results.at(-1))
    await context.close()
  }
} finally {
  fs.mkdirSync('artifacts', { recursive: true })
  fs.writeFileSync('artifacts/grocery-materials-cold-load.json', JSON.stringify(results, null, 2))
  await browser.close()
}
