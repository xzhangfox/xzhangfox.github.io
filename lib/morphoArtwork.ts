import type { MorphoLeg } from './morphoKinematics'

export const MORPHO_SPRITE = 384, MORPHO_SPAN = .7
export const MORPHO_VARIANTS = {
  classic: { weight: .8, blue: ['#082758', '#197ce0', '#6cddff'] },
  achilles: { weight: .08, blue: ['#09182d', '#1464b6', '#42b9f3'] },
  helena: { weight: .07, blue: ['#111c51', '#285ed2', '#82a9f2'] },
  pearl: { weight: .05, blue: ['#687696', '#b9cfee', '#edf6ff'] },
} as const
export type MorphoVariant = keyof typeof MORPHO_VARIANTS
type Ctx = CanvasRenderingContext2D
const scale = MORPHO_SPRITE * MORPHO_SPAN / 356
const canvas = () => { const c = document.createElement('canvas'); c.width = c.height = MORPHO_SPRITE; return c }
function setup(c: Ctx) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, MORPHO_SPRITE, MORPHO_SPRITE); c.translate(MORPHO_SPRITE / 2, MORPHO_SPRITE / 2); c.scale(scale, scale) }
function outline(c: Ctx, fore: boolean) {
  c.beginPath(); c.moveTo(6, fore ? -14 : 0)
  if (fore) {
    c.bezierCurveTo(46, -66, 123, -112, 174, -119); c.bezierCurveTo(184, -94, 163, -45, 141, 6)
    c.bezierCurveTo(104, 19, 44, 12, 6, 6)
  } else {
    c.bezierCurveTo(60, -5, 121, 3, 145, 20); c.bezierCurveTo(159, 58, 133, 115, 85, 139)
    c.bezierCurveTo(69, 146, 58, 131, 49, 134); c.bezierCurveTo(26, 128, 16, 91, 8, 60)
  }
  c.closePath()
}

function eyespot(c: Ctx, x: number, y: number, r: number) {
  const rings: [number, string][] = [[1, '#174e80'], [.88, '#80b8d0'], [.68, '#285c88'], [.48, '#163653'], [.15, '#c4e7ee']]
  for (const [size, color] of rings) { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, r * size, r * size * 1.08, -.3, 0, Math.PI * 2); c.fill() }
}

function wing(name: MorphoVariant, fore: boolean, ventral: boolean) {
  const image = canvas(), c = image.getContext('2d')!, v = MORPHO_VARIANTS[name]
  setup(c); outline(c, fore); c.save(); c.clip()
  const g = c.createLinearGradient(8, 0, 174, fore ? -85 : 95)
  if (ventral) { g.addColorStop(0, v.blue[0]); g.addColorStop(.42, v.blue[1]); g.addColorStop(.72, v.blue[2]); g.addColorStop(1, '#174e88') }
  else { g.addColorStop(0, v.blue[0]); g.addColorStop(.45, v.blue[1]); g.addColorStop(.78, v.blue[2]); g.addColorStop(1, '#10223a') }
  c.fillStyle = g; c.fillRect(0, -145, 190, 300)
  // Fine, deterministic scales are cached once, never repainted per animation frame.
  for (let i = 0; i < 550; i++) {
    const x = (i * 61.37) % 179, y = (i * 31.79) % 279 - 135
    c.strokeStyle = i % 2 ? '#e4d1aa20' : '#16243620'; c.lineWidth = .6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 2.5, y + 1); c.stroke()
  }
  c.strokeStyle = ventral ? '#a9e3f14d' : '#14335e65'; c.lineWidth = ventral ? 1.3 : 1
  for (let i = 0; i < 8; i++) {
    c.beginPath(); c.moveTo(8, fore ? -1 : 17)
    c.quadraticCurveTo(65, fore ? -15 - i * 4 : 20 + i * 7, fore ? 164 - i * 4 : 142 - i * 12, fore ? -106 + i * 15 : 28 + i * 15); c.stroke()
  }
  if (ventral) {
    c.strokeStyle = '#9ed8ee45'; c.lineWidth = 3; c.beginPath()
    if (fore) { c.moveTo(100, -118); c.bezierCurveTo(77, -71, 105, -38, 84, 12) }
    else { c.moveTo(101, 0); c.bezierCurveTo(67, 37, 96, 80, 43, 131) }
    c.stroke()
    for (const [x, y, r] of fore ? [[137, -78, 9], [130, -43, 13], [113, -10, 10]] : [[121, 36, 13], [104, 74, 15], [77, 104, 13], [46, 109, 8]]) eyespot(c, x, y, r)
  } else {
    if (name === 'achilles') { c.fillStyle = '#101c2db0'; c.beginPath(); c.ellipse(35, 0, 34, 104, 0, 0, Math.PI * 2); c.fill() }
    if (name === 'helena' && fore) { c.strokeStyle = '#dbe7f3c0'; c.lineWidth = 13; c.beginPath(); c.moveTo(91, -110); c.quadraticCurveTo(114, -52, 133, -4); c.stroke() }
    c.strokeStyle = '#101b31'; c.lineWidth = 10; outline(c, fore); c.stroke()
    for (const [x, y] of fore ? [[164, -101], [163, -81], [154, -57], [144, -32]] : [[135, 52], [119, 91], [91, 125]]) {
      c.fillStyle = '#e8eff2c0'; c.beginPath(); c.ellipse(x, y, 2.8, 1.8, -.5, 0, Math.PI * 2); c.fill()
    }
  }
  c.restore(); outline(c, fore); c.strokeStyle = '#292a2b'; c.lineWidth = 1.4; c.stroke()
  return image
}

export function createMorphoArtwork(name: MorphoVariant) {
  let cache = { dorsal: [wing(name, false, false), wing(name, true, false)], ventral: [wing(name, false, true), wing(name, true, true)] }
  const sprite = canvas(), contactSprite = canvas(), c = sprite.getContext('2d')!, body = contactSprite.getContext('2d')!
  sprite.dataset.morphoSurface = 'ventral'; contactSprite.dataset.morphoSurface = 'contact'
  return {
    sprite, contactSprite,
    setVariant(next: MorphoVariant) { cache = { dorsal: [wing(next, false, false), wing(next, true, false)], ventral: [wing(next, false, true), wing(next, true, true)] } },
    draw(time: number, wings: { left: number; right: number; flex: number }, legs: MorphoLeg[], touching: boolean, ventral = true) {
      setup(body)
      body.lineCap = body.lineJoin = 'round'
      // Jointed middle/hind legs are nearest the pane. The reduced front pair is tucked in.
      for (let i = 0; i < 4; i++) {
        const side = i % 2 ? 1 : -1
        const leg = legs[i], hip = leg?.hip ?? { x: side * 6, y: i < 2 ? -8 : 12 }
        const knee = touching && leg ? leg.knee : { x: side * 16, y: i < 2 ? 1 : 23 }
        const toe = touching && leg ? leg.toe : { x: side * 11, y: i < 2 ? 22 : 47 }
        body.strokeStyle = '#312d25'; body.lineWidth = 2
        body.beginPath(); body.moveTo(hip.x, hip.y); body.lineTo(knee.x, knee.y); body.lineTo(toe.x, toe.y); body.stroke()
        body.strokeStyle = '#baa382'; body.lineWidth = .65; body.beginPath(); body.moveTo(hip.x + .7, hip.y); body.lineTo(knee.x + .7, knee.y); body.stroke()
        if (touching && leg?.planted) { body.lineWidth = 1; body.strokeStyle = '#343027'; body.beginPath(); body.moveTo(toe.x, toe.y); body.lineTo(toe.x + side * 3, toe.y - 2); body.lineTo(toe.x + side * 2, toe.y - 4); body.stroke() }
      }
      const abdomen = body.createLinearGradient(-8, 0, 8, 0); abdomen.addColorStop(0, '#332d25'); abdomen.addColorStop(.5, '#b6a384'); abdomen.addColorStop(1, '#453b2d')
      body.fillStyle = abdomen; body.beginPath(); body.ellipse(0, 32, 7, 33, Math.sin(time * 1.1) * .025, 0, Math.PI * 2); body.fill()
      body.strokeStyle = '#423a2c8c'; body.lineWidth = 1
      for (let y = 11; y < 60; y += 8) { body.beginPath(); body.moveTo(-6, y); body.quadraticCurveTo(0, y + 3, 6, y); body.stroke() }
      body.fillStyle = '#615443'; body.beginPath(); body.ellipse(0, -2, 10, 20, 0, 0, Math.PI * 2); body.fill()
      for (let i = 0; i < 30; i++) { const a = i * 2.4; body.strokeStyle = '#ae98717a'; body.beginPath(); body.moveTo(Math.cos(a) * 7, -4 + Math.sin(a) * 15); body.lineTo(Math.cos(a) * 11, -4 + Math.sin(a) * 20); body.stroke() }
      body.fillStyle = '#403a2d'; body.beginPath(); body.ellipse(0, -27, 7, 7, 0, 0, Math.PI * 2); body.fill()
      for (const side of [-1, 1]) {
        body.fillStyle = '#1f2826'; body.beginPath(); body.ellipse(side * 5, -28, 3.8, 5, side * .3, 0, Math.PI * 2); body.fill()
        body.strokeStyle = '#534733'; body.lineWidth = 1.2; body.beginPath(); body.moveTo(side * 3, -31); body.quadraticCurveTo(side * (11 + Math.sin(time + side) * 2), -62, side * 20, -83); body.stroke()
        body.fillStyle = '#4b4030'; body.beginPath(); body.ellipse(side * 20, -83, 2, 4, side * .3, 0, Math.PI * 2); body.fill()
        body.strokeStyle = '#b5a482'; body.lineWidth = 1.6; body.beginPath(); body.moveTo(side * 5, -15); body.bezierCurveTo(side * 15, -29, side * 9, -35, side * 5, -25); body.stroke()
      }
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, MORPHO_SPRITE, MORPHO_SPRITE)
      // The viewer is on the belly side whenever the butterfly is outside the glass.
      const faces = ventral ? cache.ventral : cache.dorsal
      for (let layer = 0; layer < 2; layer++) for (const side of [-1, 1]) {
        const open = Math.max(.065, Math.min(1, (side < 0 ? wings.left : wings.right) + (layer ? 0 : wings.flex)))
        c.save(); c.translate(MORPHO_SPRITE / 2, MORPHO_SPRITE / 2)
        c.transform(side * open, (1 - open) * .10 + (layer ? 0 : wings.flex * .2), 0, 1, 0, 0)
        c.globalAlpha = .89 + open * .11
        c.drawImage(faces[layer], -MORPHO_SPRITE / 2, -MORPHO_SPRITE / 2); c.restore()
      }
      // Keep the belly subordinate to the soft blue wings, including through the glass.
      c.globalAlpha = .24; c.drawImage(contactSprite, 0, 0); c.globalAlpha = 1
    },
  }
}
