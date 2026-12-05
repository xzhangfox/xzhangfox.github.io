import assert from 'node:assert/strict'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
const { chromium } = await import(process.env.FLUX_PLAYWRIGHT_MODULE ? pathToFileURL(process.env.FLUX_PLAYWRIGHT_MODULE).href : 'playwright')
const browser = await chromium.launch({ headless: true, executablePath: process.env.FLUX_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--enable-unsafe-swiftshader'] })
const results = [], base = process.env.PORTFOLIO_TEST_URL || 'http://127.0.0.1:4240'
fs.mkdirSync('artifacts', { recursive: true })
let page
try {
  for (const style of ['depends', 'galaxy']) for (const [width, height] of [[390, 844], [320, 760], [430, 932]]) {
    const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true })
    await context.addInitScript(style => { localStorage.setItem('portfolio-presentation', style); localStorage.setItem('portfolio-language', 'en'); localStorage.setItem('portfolio-scene-motion', 'full') }, style)
    await context.route('**/api.counterapi.dev/**', r => r.fulfill({ json: { count: 0 } }))
    page = await context.newPage(); const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto(base)
    await page.waitForFunction(() => document.documentElement.dataset.skyReady === 'true' && !document.querySelector('.sky-startup'))
    const cdp = await context.newCDPSession(page)
    async function swipe(dx, dy, { x = width / 2, y = height * .6, cancel = false, wait = 950 } = {}) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
      for (let i = 1; i <= 8; i++) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * i / 8, y: y - dy * i / 8 }] })
        await page.waitForTimeout(25)
      }
      await cdp.send('Input.dispatchTouchEvent', { type: cancel ? 'touchCancel' : 'touchEnd', touchPoints: [] })
      if (wait) await page.waitForTimeout(wait)
    }
    async function centered(id) {
      const rect = await page.locator(id === 'home' ? '[data-home-hero]' : '#' + id).boundingBox()
      assert.ok(Math.abs(rect.y) < 2, `${style}/${width}: expected ${id} centered, got y=${rect.y}`)
      assert.equal(await page.locator('html').getAttribute('data-active-chapter'), id)
    }
    async function at(id) {
      await page.locator(id === 'home' ? '[data-home-hero]' : '#' + id).evaluate(el => scrollTo({ top: scrollY + el.getBoundingClientRect().top, behavior: 'instant' }))
      await page.waitForTimeout(1000)
    }
    await swipe(0, 20); await centered('home')
    await swipe(120, 20, { x: width * .25 }); await centered('home')
    await swipe(0, 90, { cancel: true }); await centered('home')
    await swipe(0, 55); await centered('about')
    await page.locator('#about [data-scene-scroll]').evaluate(el => { el.scrollTop = 0 })
    await swipe(0, -65); await centered('home')
    await swipe(28, 80); await centered('about')
    const article = page.locator('#about [data-scene-scroll]')
    await article.evaluate(el => { el.scrollTop = Math.min(150, (el.scrollHeight - el.clientHeight) / 3) })
    const before = await article.evaluate(el => el.scrollTop)
    await swipe(0, 80); await centered('about')
    assert.ok(await article.evaluate(el => el.scrollTop) > before + 20, 'middle of article scrolls natively')
    await article.evaluate(el => { el.scrollTop = el.scrollHeight - el.clientHeight - 12 })
    await swipe(0, 90); await centered('experience')
    await at('about'); await article.evaluate(el => { el.scrollTop = 12 })
    await swipe(0, -90); await centered('home')
    await swipe(0, Math.min(360, height * .45)); await centered('about')
    await at('home')
    await swipe(0, 75, { wait: 80 }); await swipe(0, 75); await centered('experience')
    await page.getByRole('button', { name: 'Settings', exact: true }).tap()
    const outer = await page.evaluate(() => scrollY)
    await swipe(0, 90)
    assert.equal(await page.evaluate(() => scrollY), outer, 'settings gestures never change chapter')
    await page.keyboard.press('Escape')
    await at('home'); await page.setViewportSize({ width: 1366, height: 768 }); await page.waitForTimeout(900)
    await page.mouse.move(2, 450); await page.mouse.wheel(0, 40); await page.waitForTimeout(1000); await centered('home')
    await page.mouse.wheel(0, 200); await page.waitForTimeout(1200); await centered('about')
    await page.evaluate(() => document.activeElement?.blur())
    await page.keyboard.press('PageDown'); await page.waitForTimeout(1200); await centered('experience')
    assert.deepEqual(errors, [])
    results.push({ style, width, height, shortSwipe: true, diagonalSwipe: true, reverseSwipe: true, readingPreserved: true, sameGestureEdgeHandoff: true, oneChapterPerGesture: true, rapidRepeat: true, noJitterOrHorizontalSwitch: true, cancelledGesture: true, modalIsolation: true, desktopWheelAndKeyboard: true })
    console.log('PASS easier mobile swipes', style, width)
    await context.close()
  }
  fs.writeFileSync('artifacts/mobile-swipe-checks.json', JSON.stringify(results, null, 2))
} catch (error) { await page?.screenshot({ path: 'artifacts/mobile-swipe-failure.png' }).catch(() => {}); throw error }
finally { await browser.close() }
