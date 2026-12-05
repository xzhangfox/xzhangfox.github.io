import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import ts from 'typescript'
const js = ts.transpileModule(fs.readFileSync(new URL('../lib/cinemaFraming.ts', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText
const { imagePointToViewport, FIREWORK_MOUTHS } = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'))
test('cover cropping maps artwork coordinates rather than screen fractions', () => {
  assert.deepEqual(imagePointToViewport(50, 100, 200, 100, { left: 0, top: 0, width: 100, height: 100 }), { x: 0, y: 100 })
  assert.deepEqual(imagePointToViewport(100, 50, 200, 100, { left: 0, top: 0, width: 100, height: 100 }), { x: 50, y: 50 })
})
test('the same mouth follows the image during its transition transform', () => {
  assert.deepEqual(imagePointToViewport(100, 50, 200, 100, { left: 10, top: 20, width: 200, height: 200 }), { x: 110, y: 120 })
})
test('all four mouths stay on the width-fitted finale at phone and desktop sizes', () => {
  for (const [width, height] of [[320, 760], [390, 844], [1440, 900], [1920, 720]]) {
    const imageHeight = width * 941 / 1672
    for (const [x, y] of FIREWORK_MOUTHS) {
      const point = imagePointToViewport(x, y, 1672, 941, { left: 0, top: height - imageHeight, width, height: imageHeight })
      assert.ok(point.x > 0 && point.x < width && point.y > 0 && point.y < height)
    }
  }
})
