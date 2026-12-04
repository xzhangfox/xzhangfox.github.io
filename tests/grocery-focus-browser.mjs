import assert from 'node:assert/strict'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
const { chromium } = await import(process.env.FLUX_PLAYWRIGHT_MODULE ? pathToFileURL(process.env.FLUX_PLAYWRIGHT_MODULE).href : 'playwright')
const browser = await chromium.launch({ headless: true, executablePath: process.env.FLUX_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--enable-unsafe-swiftshader'] })
fs.mkdirSync('artifacts', { recursive: true })
const results = []
let page
async function inspect() {
  return page.evaluate(() => {
    const app = window.testGrocery
    const describe = object => {
      const p = object.position.clone().project(app.camera)
      const depth = -object.position.clone().applyMatrix4(app.camera.matrixWorldInverse).z
      const points = []
      object.updateMatrixWorld(true)
      object.traverse(child => {
        if (!child.geometry) return
        child.geometry.computeBoundingBox()
        const b = child.geometry.boundingBox
        for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) {
          points.push(app.position.clone().set(x, y, z).applyMatrix4(child.matrixWorld).project(app.camera))
        }
      })
      const xs = points.map(v => (v.x + 1) * innerWidth / 2), ys = points.map(v => (1 - v.y) * innerHeight / 2)
      return { uuid: object.uuid, x: (p.x + 1) * innerWidth / 2, y: (1 - p.y) * innerHeight / 2, depth, opacity: app.fades.get(object) ?? 1, bounds: { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) } }
    }
    let lowestFoot = Infinity
    app.machine.updateMatrixWorld(true)
    app.machine.traverse(object => {
      const p = object.geometry?.attributes.position
      if (p) for (let i = 0; i < p.count; i++) lowestFoot = Math.min(lowestFoot, app.position.clone().fromBufferAttribute(p, i).applyMatrix4(object.matrixWorld).y)
    })
    const milk = app.products.find(p => p.site.id === 'saturn')
    return { time: app.time, machine: describe(app.machine), lowestFoot, milk: describe(milk.model), products: app.products.map(p => describe(p.model)), receipts: app.carriers.map(describe), selected: app.selected, receipt: app.receipt && describe(app.receipt) }
  })
}
async function clickMesh(kind, index = 0) {
  const point = await page.evaluate(({ kind, index }) => {
    const app = window.testGrocery
    const object = kind === 'milk' ? app.products.find(p => p.site.id === 'saturn').model : app.carriers[index]
    const p = object.position.clone().project(app.camera), x = (p.x + 1) * innerWidth / 2, y = (1 - p.y) * innerHeight / 2
    for (const dx of [0, -12, 12, -24, 24]) for (const dy of [0, -18, 18, -36, 36]) {
      if (app.hit(x + dx, y + dy) === object) return { x: x + dx, y: y + dy }
    }
    throw Error('No clickable surface for ' + kind)
  }, { kind, index })
  await page.mouse.click(point.x, point.y)
}
function centered(object, width, height) {
  assert.ok(Math.abs(object.x - width / 2) < 3, 'focus is horizontally centered')
  assert.ok(Math.abs(object.y - height * .54) < 3, 'focus is vertically composed')
  assert.ok(object.bounds.left > 10 && object.bounds.right < width - 10, 'focused object fits horizontally')
  assert.ok(object.bounds.top > 150 && object.bounds.bottom < height - 100, 'focused object clears controls and intro')
}
try {
  for (const [width, height] of [[1440, 960], [390, 844], [320, 760]]) {
    const context = await browser.newContext({ viewport: { width, height } })
    await context.addInitScript(() => { localStorage.setItem('portfolio-language', 'en'); localStorage.setItem('portfolio-presentation', 'depends'); localStorage.setItem('portfolio-scene-motion', 'full') })
    await context.route('**/api.counterapi.dev/**', route => route.fulfill({ json: { count: 0 } }))
    page = await context.newPage()
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto(process.env.PORTFOLIO_TEST_URL || 'http://127.0.0.1:4240')
    await page.waitForFunction(() => document.documentElement.dataset.skyReady === 'true' && !document.querySelector('.sky-startup'))
    await page.getByRole('button', { name: 'View Projects', exact: true }).click()
    await page.waitForFunction(() => document.documentElement.dataset.cinemaScene === 'projects')
    await page.waitForTimeout(1600)
    await page.evaluate(() => {
      const el = document.querySelector('.grocery-world')
      for (let f = el[Object.keys(el).find(k => k.startsWith('__reactFiber'))]; f && !window.testGrocery; f = f.return) {
        for (let h = f.memoizedState; h && typeof h === 'object'; h = h.next) {
          const app = h.memoizedState?.current
          if (app?.scene && app?.products && app?.renderer) { window.testGrocery = app; break }
        }
      }
      if (!window.testGrocery) throw Error('Renderer not found')
    })
    const before = await inspect()
    assert.ok(before.lowestFoot >= 0 && before.lowestFoot < .16, 'machine hovers just above the floor')
    assert.equal(await page.locator('#projects h2').count(), 0, 'large heading panel is removed')
    const rail = await page.locator('.grocery-toolbar').evaluate(el => {
      const hint = el.querySelector('.grocery-hint').getBoundingClientRect(), buttons = [...el.querySelectorAll('[data-grocery]')].map(b => b.getBoundingClientRect())
      return { hint: { left: hint.left, right: hint.right, y: hint.y, bottom: hint.bottom }, buttons: buttons.map(b => ({ left: b.left, right: b.right, y: b.y, bottom: b.bottom })) }
    })
    assert.ok(rail.buttons.every(b => b.right <= rail.hint.left - 2), 'hint never overlaps the product selectors')
    assert.ok(rail.buttons.every(b => b.y < rail.hint.bottom && b.bottom > rail.hint.y), 'hint and selectors share one row')
    await page.screenshot({ path: `artifacts/focus-overview-${width}.png` })
    await clickMesh('milk')
    await page.locator('.grocery-world[data-focus=product]').waitFor()
    await page.waitForTimeout(2000)
    const product = await inspect()
    centered(product.milk, width, height)
    assert.ok(product.milk.depth < before.milk.depth * .7, 'product actually travels toward the perspective camera')
    assert.ok(product.machine.opacity < .01 && product.products.filter(p => p.uuid !== product.milk.uuid).every(p => p.opacity < .01))
    assert.equal(product.receipts.length, 3)
    assert.equal(await page.locator('.grocery-world').getAttribute('data-carriers'), 'receipt,receipt,receipt')
    await page.screenshot({ path: `artifacts/focus-product-${width}.png` })
    const receiptId = product.receipts[1].uuid, orbitDepth = product.receipts[1].depth
    await clickMesh('receipt', 1)
    await page.locator('.grocery-world[data-focus=receipt]').waitFor()
    await page.waitForTimeout(2000)
    const receipt = await inspect()
    centered(receipt.receipt, width, height)
    assert.equal(receipt.receipt.uuid, receiptId, 'the same orbiting paper flies to focus')
    assert.ok(receipt.receipt.depth < orbitDepth * .7, 'receipt grows through actual depth')
    assert.ok(receipt.milk.opacity < .01 && receipt.receipts.filter(p => p.uuid !== receiptId).every(p => p.opacity < .01))
    await page.screenshot({ path: `artifacts/focus-receipt-${width}.png` })
    await clickMesh('receipt', 1)
    const dialog = page.getByRole('dialog', { name: 'Flux Career', exact: true })
    await dialog.waitFor(); await page.waitForTimeout(1000)
    const paper = await page.locator('.receipt-sheet').evaluate(el => ({ mask: getComputedStyle(el).maskImage, background: getComputedStyle(el).backgroundImage, top: getComputedStyle(el).borderTopWidth, radius: getComputedStyle(el).borderRadius }))
    assert.match(paper.mask, /linear-gradient/); assert.match(paper.background, /receipt-paper.svg/)
    assert.equal(paper.top, '0px'); assert.equal(paper.radius, '0px')
    assert.equal(await dialog.locator('.hologram-edge,.hologram-chase').count(), 0)
    const firstImage = await dialog.locator('img').getAttribute('src')
    await dialog.getByRole('button', { name: 'Next', exact: true }).click(); await page.waitForTimeout(600)
    assert.notEqual(await dialog.locator('img').getAttribute('src'), firstImage)
    const live = dialog.getByRole('link', { name: 'Visit Live Site' })
    await live.scrollIntoViewIfNeeded(); assert.ok(await live.isVisible())
    await page.keyboard.press('Tab')
    assert.ok(await dialog.evaluate(el => el.contains(document.activeElement)), 'keyboard focus stays in the dialog')
    await page.locator('.project-detail-scroll').evaluate(el => { el.scrollTop = 0 })
    await page.screenshot({ path: `artifacts/focus-detail-${width}.png` })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.keyboard.press('Escape'); await dialog.waitFor({ state: 'detached' })
    assert.equal(await page.locator('.grocery-world').getAttribute('data-focus'), 'receipt')
    await page.getByRole('button', { name: 'Back to receipts', exact: true }).click()
    await page.locator('.grocery-world[data-focus=product]').waitFor()
    await page.getByRole('button', { name: 'Back to the store', exact: true }).click()
    await page.locator('.grocery-world[data-focus=overview]').waitFor()
    await page.waitForTimeout(1800)
    assert.ok((await inspect()).machine.opacity > .99)
    assert.deepEqual(errors, [])
    results.push({ width, height, realMeshPicking: true, productCameraDepth: [before.milk.depth, product.milk.depth], receiptCameraDepth: [orbitDepth, receipt.receipt.depth], sameReceipt: true, centered: true, fades: true, noToolbarOverlap: true, texturedBorderlessDetail: true, galleryAndKeyboard: true, layeredReturn: true, lowestMachineVertex: before.lowestFoot })
    console.log('PASS receipt focus', width)
    await context.close()
  }
} catch (error) {
  if (page && !page.isClosed()) await page.screenshot({ path: 'artifacts/focus-failure.png' }).catch(() => {})
  throw error
} finally {
  fs.writeFileSync('artifacts/grocery-focus-checks.json', JSON.stringify(results, null, 2))
  await browser.close()
}
