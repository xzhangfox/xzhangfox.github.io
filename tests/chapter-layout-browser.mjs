import assert from 'node:assert/strict'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
const { chromium } = await import(process.env.FLUX_PLAYWRIGHT_MODULE ? pathToFileURL(process.env.FLUX_PLAYWRIGHT_MODULE).href : 'playwright')
const browser = await chromium.launch({ headless: true, executablePath: process.env.FLUX_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--enable-unsafe-swiftshader'] })
const results = [], base = process.env.PORTFOLIO_TEST_URL || 'http://127.0.0.1:4240'
fs.mkdirSync('artifacts', { recursive: true })
let page
async function at(id, delay = 180) {
  await page.locator(id === 'home' ? '[data-home-hero]' : '#' + id).evaluate(el => scrollTo({ top: scrollY + el.getBoundingClientRect().top, behavior: 'instant' }))
  await page.waitForTimeout(delay)
}
try {
  for (const style of ['depends', 'galaxy']) for (const language of ['en', 'zh']) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } })
    await context.addInitScript(({ style, language }) => { localStorage.setItem('portfolio-presentation', style); localStorage.setItem('portfolio-language', language); localStorage.setItem('portfolio-scene-motion', 'reduced') }, { style, language })
    await context.route('**/api.counterapi.dev/**', r => r.fulfill({ json: { count: 0 } }))
    page = await context.newPage(); const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', m => { if (m.type() === 'error' && /shader|THREE|hydration/i.test(m.text())) errors.push(m.text()) })
    await page.goto(base)
    await page.waitForFunction(() => document.documentElement.dataset.skyReady === 'true' && !document.querySelector('.sky-startup'))
    for (const [width, height] of [[1280, 720], [1024, 768], [1366, 768], [1440, 900], [1920, 1080]]) {
      await page.setViewportSize({ width, height }); await page.waitForTimeout(300)
      const sections = []
      for (const id of ['home', 'about', 'experience', 'skills', 'projects', 'education', 'contact']) {
        await at(id, width === 1280 ? 1450 : 180)
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${id} fits horizontally ${style}/${language}/${width}`)
        const metrics = await page.locator(id === 'home' ? '[data-home-hero]' : '#' + id).evaluate(el => ({
          top: el.getBoundingClientRect().top,
          panels: [...el.querySelectorAll('[data-scene-scroll],:scope>.max-w-6xl')].map(p => ({ overflow: p.scrollHeight - p.clientHeight, top: p.getBoundingClientRect().top, bottom: p.getBoundingClientRect().bottom }))
        }))
        assert.ok(Math.abs(metrics.top) < 2, `${id} stays centered`)
        for (const p of metrics.panels) {
          assert.ok(p.overflow <= 2, `${id} default overview has ${p.overflow}px internal overflow at ${style}/${language}/${width}x${height}`)
          assert.ok(p.top >= 70 && p.bottom <= height - 30, `${id} stays clear of navigation and frame`)
        }
        sections.push({ id, maxOverflow: Math.max(0, ...metrics.panels.map(p => p.overflow)) })
        if (width === 1280 && language === 'en' && ['about', 'skills', 'projects', 'contact'].includes(id)) await page.screenshot({ path: `artifacts/compact-${style}-${id}-${width}.png` })
      }
      results.push({ style, language, width, height, sections }); console.log('PASS compact chapters', style, language, width, height)
    }
    await page.setViewportSize({ width: 1280, height: 720 }); await at('about', 300)
    const focus = page.locator('[data-role-focus]'), article = page.locator('#about [data-scene-scroll]')
    assert.equal(await focus.getAttribute('open'), null)
    await focus.locator(':scope>summary').click()
    assert.ok(await article.evaluate(el => el.scrollHeight > el.clientHeight), 'expanded role content can scroll')
    for (const tab of await focus.getByRole('tab').all()) { await tab.click(); assert.equal(await tab.getAttribute('aria-selected'), 'true'); assert.ok(await focus.getByRole('tabpanel').isVisible()) }
    const outer = await page.evaluate(() => scrollY)
    await article.evaluate(el => { el.scrollTop = el.scrollHeight })
    assert.equal(await page.evaluate(() => scrollY), outer)
    await focus.getByRole('tabpanel').getByRole('button').click()
    await page.waitForFunction(() => document.querySelector('#experience-analytics')?.open)
    await at('experience', 300)
    assert.ok(await page.locator('#experience [data-scene-scroll]').evaluate(el => el.scrollHeight > el.clientHeight), 'expanded work can scroll')
    assert.deepEqual(errors, [])
    await context.close()
  }
  for (const style of ['depends', 'galaxy']) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    await context.addInitScript(style => { localStorage.setItem('portfolio-presentation', style); localStorage.setItem('portfolio-scene-motion', 'reduced') }, style)
    await context.route('**/api.counterapi.dev/**', r => r.fulfill({ json: { count: 0 } }))
    page = await context.newPage(); await page.goto(base)
    await page.waitForFunction(() => document.documentElement.dataset.skyReady === 'true' && !document.querySelector('.sky-startup'))
    for (const id of ['home', 'about', 'experience', 'skills', 'projects', 'education', 'contact']) {
      await at(id, 1300)
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    }
    await at('about')
    const focus = page.locator('[data-role-focus]'); await focus.locator(':scope>summary').click()
    const article = page.locator('#about [data-scene-scroll]'), outer = await page.evaluate(() => scrollY)
    await article.evaluate(el => { el.scrollTop = el.scrollHeight })
    assert.ok(await article.evaluate(el => el.scrollTop > 30)); assert.equal(await page.evaluate(() => scrollY), outer)
    await page.screenshot({ path: `artifacts/compact-${style}-mobile-expanded.png` })
    await context.close(); console.log('PASS mobile retained scrolling', style)
  }
  fs.writeFileSync('artifacts/chapter-layout-checks.json', JSON.stringify(results, null, 2))
} catch (error) { await page?.screenshot({ path: 'artifacts/chapter-layout-failure.png' }).catch(() => {}); throw error }
finally { await browser.close() }
