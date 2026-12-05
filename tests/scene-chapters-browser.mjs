import assert from 'node:assert/strict'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
const { chromium } = await import(process.env.FLUX_PLAYWRIGHT_MODULE ? pathToFileURL(process.env.FLUX_PLAYWRIGHT_MODULE).href : 'playwright')
const browser = await chromium.launch({ headless: true, executablePath: process.env.FLUX_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--enable-unsafe-swiftshader'] })
const ids = ['home', 'about', 'experience', 'skills', 'projects', 'education', 'contact'], results = []
fs.mkdirSync('artifacts', { recursive: true })
let page
async function centered(id) {
  const rect = await page.locator(id === 'home' ? '[data-home-hero]' : '#' + id).boundingBox()
  const height = page.viewportSize().height
  assert.ok(Math.abs(rect.y) <= 2 && Math.abs(rect.height - height) <= 2, `${id} is a complete centered scene: ${JSON.stringify(rect)}`)
}
async function at(id) {
  await page.evaluate(id => { const el = document.querySelector(id === 'home' ? '[data-home-hero]' : '#' + id); scrollTo({ top: scrollY + el.getBoundingClientRect().top, behavior: 'instant' }) }, id)
  await page.waitForTimeout(1100)
  await centered(id)
}
try {
  for (const [width, height] of [[1440, 900], [768, 960], [390, 844], [320, 760]]) {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: width < 768, isMobile: width < 768 })
    await context.addInitScript(() => { localStorage.setItem('portfolio-language', 'en'); localStorage.setItem('portfolio-presentation', 'depends'); localStorage.setItem('portfolio-scene-motion', 'full') })
    await context.route('**/api.counterapi.dev/**', route => route.fulfill({ json: { count: 0 } }))
    page = await context.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(process.env.PORTFOLIO_TEST_URL || 'http://127.0.0.1:4240')
    await page.waitForFunction(() => document.documentElement.dataset.skyReady === 'true' && !document.querySelector('.sky-startup'))
    await centered('home')
    assert.equal(await page.getByRole('button', { name: 'Switch language', exact: true }).count(), 0)
    await page.mouse.move(2, height / 2)
    await page.mouse.wheel(0, 40); await page.waitForTimeout(1100)
    await centered('home')
    await page.mouse.wheel(0, 200); await page.waitForTimeout(1300)
    await centered('about')
    const article = page.locator('#about [data-scene-scroll]'), outer = await page.evaluate(() => scrollY)
    await page.locator('[data-role-focus]>summary').click()
    await article.hover(); await page.mouse.wheel(0, 180); await page.waitForTimeout(250)
    assert.ok(await article.evaluate(el => el.scrollTop > 0), 'long articles remain readable inside the scene')
    assert.equal(await page.evaluate(() => scrollY), outer)
    await article.evaluate(el => { el.scrollTop = el.scrollHeight })
    await page.mouse.wheel(0, 200); await page.waitForTimeout(1300)
    await centered('experience')
    assert.equal(await page.locator('#experience details[open]').count(), 0)
    assert.equal(await page.locator('#experience .experience-icon svg').count(), 6)
    const summaries = await page.locator('#experience summary').allInnerTexts()
    assert.ok(summaries.every(text => !text.includes('Approach & implementation') && !text.includes('FDE /') && !text.includes('200+')))
    const alpha = await page.locator('img[src="/logos/stout.svg"]').evaluate(async image => {
      await image.decode(); const canvas = document.createElement('canvas'); canvas.width = 145; canvas.height = 178
      const ctx = canvas.getContext('2d'); ctx.drawImage(image, 0, 0, 145, 178)
      return { corner: ctx.getImageData(0, 0, 1, 1).data[3], center: ctx.getImageData(80, 80, 1, 1).data[3] }
    })
    assert.equal(alpha.corner, 0); assert.equal(alpha.center, 255)
    await page.screenshot({ path: `artifacts/chapters-experience-${width}.png` })
    await page.locator('#experience details').first().locator('summary').click()
    assert.equal(await page.locator('#experience details[open]').count(), 1)
    assert.ok(await page.locator('#experience details').first().locator('ul').isVisible())
    await centered('experience')
    await page.locator('#experience details').first().locator('summary').click()
    for (const id of ids.slice(3)) { await at(id); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); }
    await page.waitForFunction(() => JSON.parse(document.querySelector('.cinema-effects')?.dataset.emitters || '[]').length === 4)
    const alignment = await page.evaluate(() => {
      const image = document.querySelector('.cinema-finale-backdrop'), rect = image.getBoundingClientRect(), scale = rect.width / image.naturalWidth
      const expected = [[75, 805], [193, 805], [1342, 795], [1449, 794]].map(([x, y]) => ({ x: rect.left + x * scale, y: rect.top + y * scale }))
      const actual = JSON.parse(document.querySelector('.cinema-effects').dataset.emitters)
      return { expected, actual, maxError: Math.max(...actual.map((p, i) => Math.hypot(p.x - expected[i].x, p.y - expected[i].y))) }
    })
    assert.ok(alignment.maxError < 1.5, 'sparks originate from the displayed bucket mouths, including portrait framing')
    const copy = page.locator('#contact button').filter({ hasText: 'Copy email' }).first()
    const copyRect = await copy.boundingBox(), panelRect = await page.locator('#contact [data-scene-scroll]').boundingBox()
    assert.ok(copyRect.y >= panelRect.y && copyRect.y + copyRect.height <= panelRect.y + panelRect.height, 'primary contact action is fully visible')
    await page.screenshot({ path: `artifacts/chapters-contact-${width}.png` })
    await page.getByRole('button', { name: 'Settings', exact: true }).click()
    const dialog = page.getByRole('dialog')
    await dialog.waitFor()
    assert.equal(await dialog.locator('[data-theme-option]').count(), 0)
    assert.equal(await dialog.locator('.fx-sky-settings').count(), 1)
    const beforeModal = await page.evaluate(() => scrollY)
    await dialog.hover(); await page.mouse.wheel(0, 400); await page.waitForTimeout(850)
    assert.equal(await page.evaluate(() => scrollY), beforeModal, 'modal scrolling never changes scene')
    await dialog.locator('[data-presentation-option=galaxy]').scrollIntoViewIfNeeded(); await dialog.locator('[data-presentation-option=galaxy]').click()
    assert.equal(await dialog.locator('[data-theme-option]').count(), 0, 'Galaxy also has no appearance palette')
    await dialog.getByRole('button', { name: '简体中文', exact: true }).scrollIntoViewIfNeeded(); await dialog.getByRole('button', { name: '简体中文', exact: true }).click()
    assert.equal(await page.locator('.portfolio-header-settings').getAttribute('aria-label'), '设置')
    await page.keyboard.press('Escape')
    await page.waitForTimeout(1000)
    await centered('contact')
    await at('education')
    await page.mouse.move(2, height / 2); await page.mouse.wheel(0, -200); await page.waitForTimeout(1300)
    await centered('projects')
    if (width < 768) {
      const cdp = await context.newCDPSession(page)
      const swipe = async (x, y1, y2) => {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y1 }] })
        for (let i = 1; i <= 10; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y1 + (y2 - y1) * i / 10 }] }); await page.waitForTimeout(40) }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(1300)
      }
      await at('about')
      await page.locator('#about [data-scene-scroll]').evaluate(el => { el.scrollTop = 0 })
      await swipe(width / 2, height * .75, height * .4)
      await centered('about')
      assert.ok(await page.locator('#about [data-scene-scroll]').evaluate(el => el.scrollTop > 30), 'native finger scrolling reads the article without leaving its scene')
      await page.locator('#about [data-scene-scroll]').evaluate(el => { el.scrollTop = el.scrollHeight })
      await swipe(width / 2, height * .75, height * .4)
      await centered('experience')
      await swipe(2, height * .7, height * .65)
      await centered('experience')
      await swipe(2, height * .8, height * .3)
      await centered('skills')
    }
    assert.deepEqual(errors, [])
    results.push({ width, height, completeScenes: 7, smallWheelRecenters: true, thresholdAdvancesOneScene: true, innerArticleScroll: true, reverseScene: true, titleOnlyAccordions: true, sixThemedIcons: true, transparentLogo: alpha, fireworksAlignment: alignment.maxError, allFourBucketsVisible: true, fullContactAction: true, bothStyles: true, languageOnlyInSettings: true, noAppearancePalettes: true, modalIsolation: true })
    console.log('PASS complete chapters', width)
    await context.close()
  }
} catch (error) {
  if (page && !page.isClosed()) await page.screenshot({ path: 'artifacts/chapters-failure.png' }).catch(() => {})
  throw error
} finally {
  fs.writeFileSync('artifacts/scene-chapters-checks.json', JSON.stringify(results, null, 2))
  await browser.close()
}
