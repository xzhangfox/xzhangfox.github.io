import assert from 'node:assert/strict'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
const { chromium } = await import(process.env.FLUX_PLAYWRIGHT_MODULE ? pathToFileURL(process.env.FLUX_PLAYWRIGHT_MODULE).href : 'playwright')
const browser = await chromium.launch({ headless: true, executablePath: process.env.FLUX_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--enable-unsafe-swiftshader'] })
const results = []
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  await context.addInitScript(() => { localStorage.setItem('portfolio-language', 'en'); localStorage.setItem('portfolio-presentation', 'depends'); localStorage.setItem('portfolio-scene-motion', 'full') })
  await context.route('**/api.counterapi.dev/**', route => route.fulfill({ json: { count: 0 } }))
  const page = await context.newPage(), errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(process.env.PORTFOLIO_TEST_URL || 'http://127.0.0.1:4240')
  await page.waitForFunction(() => document.documentElement.dataset.skyReady === 'true' && !document.querySelector('.sky-startup'))
  await page.getByRole('button', { name: 'View Projects', exact: true }).tap()
  await page.waitForFunction(() => document.documentElement.dataset.cinemaScene === 'projects')
  await page.waitForTimeout(1400)
  const world = page.locator('.grocery-world'), projectScroll = await page.evaluate(() => scrollY), initialYaw = Number(await world.getAttribute('data-store-yaw'))
  const cdp = await context.newCDPSession(page)
  async function gesture(x1, y1, x2, y2) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y: y1 }] })
    for (let i = 1; i <= 10; i++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x1 + (x2 - x1) * i / 10, y: y1 + (y2 - y1) * i / 10 }] })
      await page.waitForTimeout(40)
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await page.waitForTimeout(1000)
  }
  await gesture(125, 520, 235, 520)
  // The angle diagnostic updates every half second; let the preceding rotation settle.
  await page.waitForFunction(() => {
    const value = document.querySelector('.grocery-world').dataset.storeYaw, previous = window.groceryYawSample
    if (!previous || previous.value !== value) { window.groceryYawSample = { value, at: performance.now() }; return false }
    return performance.now() - previous.at > 650
  })
  const rotatedYaw = Number(await world.getAttribute('data-store-yaw'))
  assert.ok(Math.abs(rotatedYaw - initialYaw) > 1, 'native horizontal swipe rotates the assembly')
  assert.ok(Math.abs(await page.evaluate(() => scrollY) - projectScroll) < 4, 'horizontal rotation does not scroll the page')
  assert.equal(await world.getAttribute('data-focus'), 'overview')
  assert.notEqual(await world.getAttribute('data-dragging'), 'true', 'touch release clears drag state')
  // A drag that starts sideways and then drifts steeply up/down keeps rotating and never changes chapter.
  const beforeDiagonal = Number(await world.getAttribute('data-store-yaw'))
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 120, y: 500 }] })
  for (const [x, y] of [[135, 502], [150, 506], [175, 560], [195, 640], [210, 720]]) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] }); await page.waitForTimeout(40) }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await page.waitForTimeout(1200)
  assert.ok(Math.abs(await page.evaluate(() => scrollY) - projectScroll) < 4, 'diagonal drift after a sideways start does not scroll or switch chapters')
  assert.equal(await page.evaluate(() => document.documentElement.dataset.cinemaScene), 'projects')
  await page.waitForTimeout(800)
  assert.ok(Math.abs(Number(await world.getAttribute('data-store-yaw')) - beforeDiagonal) > .3, 'the diagonal drag keeps rotating the store')
  const rotatedAgain = Number(await world.getAttribute('data-store-yaw'))
  await gesture(320, 630, 320, 300)
  assert.ok(await page.evaluate(() => scrollY) > projectScroll + 60, 'vertical swipes still scroll normally')
  assert.ok(Math.abs(Number(await world.getAttribute('data-store-yaw')) - rotatedAgain) < .03, 'vertical swipes never rotate the assembly')
  await page.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), projectScroll)
  await page.waitForFunction(() => document.documentElement.dataset.cinemaScene === 'projects')
  await page.locator('[data-grocery=saturn]').tap(); await page.waitForTimeout(1700)
  await page.getByRole('button', { name: 'Flux Career', exact: true }).tap(); await page.waitForTimeout(1700)
  await page.getByRole('button', { name: 'Flux Career', exact: true }).tap()
  await page.getByRole('dialog', { name: 'Flux Career', exact: true }).waitFor()
  await page.waitForTimeout(750)
  await page.getByRole('button', { name: 'Close', exact: true }).tap()
  await page.getByRole('dialog').waitFor({ state: 'detached' })
  await page.getByRole('button', { name: 'Back to receipts', exact: true }).tap()
  await page.getByRole('button', { name: 'Back to the store', exact: true }).tap()
  await page.waitForTimeout(1000)
  await world.focus(); const keyboardYaw = Number(await world.getAttribute('data-store-yaw'))
  await page.keyboard.press('ArrowRight'); await page.waitForTimeout(1000)
  assert.ok(Number(await world.getAttribute('data-store-yaw')) > keyboardYaw + .15, 'keyboard can rotate the same assembly')
  assert.deepEqual(errors, [])
  results.push({ nativeHorizontalRotation: true, verticalScrolling: true, noAccidentalSelection: true, touchRelease: true, touchProjectAndModal: true, keyboardRotation: true, errors })
  console.log('PASS native touch and keyboard', results[0])
  await context.close()
} finally {
  fs.mkdirSync('artifacts', { recursive: true })
  fs.writeFileSync('artifacts/grocery-touch-checks.json', JSON.stringify(results, null, 2))
  await browser.close()
}
