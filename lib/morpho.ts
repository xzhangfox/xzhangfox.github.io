import { clamp, mix } from './sceneEnvironment'

// An occasional morpho butterfly that lives on the sky side of the frosted pane.
// The glass shader samples this sprite sharply through the letter openings and blurred through the frost.
export const MORPHO_VARIANTS = {
  // Morpho menelaus / peleides: the classic electric blue with a dark, white-spotted margin.
  classic: { weight: .8, border: '#0a0d18', blue: ['#06215e', '#1667ea', '#46c2ff'], inner: .84, dots: '#f4f7ff' },
  // Morpho achilles: black wings crossed by a bright blue band.
  achilles: { weight: .08, border: '#07080d', blue: ['#0a3fb0', '#1f8bff', '#57d3ff'], inner: .8, dots: '#dfe9ff', dark: .42 },
  // Morpho rhetenor helena: deep ultramarine with a pale diagonal band.
  helena: { weight: .07, border: '#06070f', blue: ['#061a5c', '#0f49d4', '#2c9cff'], inner: .86, dots: '#e8f0ff', band: '#dcecff' },
  // Morpho sulkowskyi: pearly, opalescent lilac-blue.
  pearl: { weight: .05, border: '#5c6185', blue: ['#8597d6', '#cdd6ff', '#fbf6ff'], inner: .9, dots: '#ffffff' },
} as const
export type MorphoVariant = keyof typeof MORPHO_VARIANTS
const SPRITE = 512, SPAN = .7 // The wings fill 70% of the sprite, leaving room for the frosted blur.

type Ctx = CanvasRenderingContext2D
const forewing = (c: Ctx) => { c.beginPath(); c.moveTo(6, -14); c.bezierCurveTo(50, -70, 120, -112, 176, -118); c.bezierCurveTo(184, -90, 160, -40, 140, 6); c.bezierCurveTo(100, 16, 40, 14, 6, 6); c.closePath() }
const hindwing = (c: Ctx) => { c.beginPath(); c.moveTo(6, 0); c.bezierCurveTo(60, -2, 120, 4, 146, 20); c.bezierCurveTo(162, 60, 134, 118, 84, 140); c.bezierCurveTo(50, 152, 22, 120, 8, 60); c.closePath() }

function drawSprite(canvas: HTMLCanvasElement, name: MorphoVariant) {
  const v = MORPHO_VARIANTS[name] as (typeof MORPHO_VARIANTS)[MorphoVariant] & { dark?: number; band?: string }
  const c = canvas.getContext('2d')!
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, SPRITE, SPRITE)
  c.translate(SPRITE / 2, SPRITE / 2 + 4); c.scale(SPRITE * SPAN / 2 / 178, SPRITE * SPAN / 2 / 178)
  for (const side of [1, -1]) {
    c.save(); c.scale(side, 1)
    for (const wing of [hindwing, forewing]) {
      wing(c); c.fillStyle = v.border; c.fill()
      c.save(); c.clip()
      const g = c.createRadialGradient(10, 0, 4, 10, 0, 190)
      g.addColorStop(0, v.blue[0]); g.addColorStop(.32, v.blue[1]); g.addColorStop(.72, v.blue[2]); g.addColorStop(1, v.blue[1])
      c.save(); c.translate(6, 0); c.scale(v.inner, v.inner); c.translate(-6, 0); wing(c); c.restore()
      c.fillStyle = g; c.fill()
      if (v.dark) { c.save(); c.translate(6, 0); c.scale(v.dark, v.dark); c.translate(-6, 0); wing(c); c.restore(); c.fillStyle = v.border; c.globalAlpha = .9; c.fill(); c.globalAlpha = 1 }
      if (v.band && wing === forewing) { c.strokeStyle = v.band; c.lineWidth = 15; c.globalAlpha = .85; c.beginPath(); c.moveTo(70, -98); c.quadraticCurveTo(110, -40, 128, 2); c.stroke(); c.globalAlpha = 1 }
      c.restore()
    }
    c.fillStyle = v.dots
    for (const [x, y, r] of [[156, -104, 4], [163, -82, 3.5], [154, -58, 3.2], [144, -34, 2.8], [128, 70, 2.6], [112, 104, 2.6], [86, 126, 2.4]]) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill() }
    c.strokeStyle = '#1b130d'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(3, -30); c.quadraticCurveTo(14, -80, 32, -116); c.stroke()
    c.fillStyle = '#1b130d'; c.beginPath(); c.ellipse(32, -117, 3, 5, -.4, 0, Math.PI * 2); c.fill()
    c.restore()
  }
  c.fillStyle = '#2b1e15'
  for (const [y, rx, ry] of [[-26, 7, 7], [-4, 10, 19], [42, 7, 42]]) { c.beginPath(); c.ellipse(0, y, rx, ry, 0, 0, Math.PI * 2); c.fill() }
}

const rand = (a: number, b: number) => a + Math.random() * (b - a)
function pickVariant(): MorphoVariant {
  let roll = Math.random()
  for (const [name, v] of Object.entries(MORPHO_VARIANTS)) { roll -= v.weight; if (roll <= 0) return name as MorphoVariant }
  return 'classic'
}
const turn = (a: number, b: number, rate: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * rate

export interface MorphoWorld { width: number; height: number; allowed: boolean; clearOfLetters(x: number, y: number, r: number): boolean }

export function createMorpho() {
  const sprite = document.createElement('canvas'); sprite.width = sprite.height = SPRITE
  // ?morpho (or ?morpho=achilles|helena|pearl) makes one arrive quickly and often, for previewing.
  const query = new URLSearchParams(location.search).get('morpho')
  const forced = query === null ? null : query in MORPHO_VARIANTS ? query as MorphoVariant : 'classic'
  let variant: MorphoVariant = forced ?? 'classic'; drawSprite(sprite, variant)
  const s = { state: 'idle' as 'idle' | 'enter' | 'rest' | 'leave', wait: forced ? 1.5 : rand(12, 28), t: 0, x: 0, y: 0, vx: 0, vy: 0,
    angle: 0, flap: .4, phase: 0, depth: .7, rest: 0, restAngle: 0, tx: 0, ty: 0, wobble: rand(0, 9), span: 100, version: 0 }

  function spawn(w: MorphoWorld) {
    const span = clamp(Math.min(w.width, w.height) * .15, 70, 140), margin = span
    const edge = Math.floor(Math.random() * 4), u = Math.random()
    s.x = edge === 0 ? -margin : edge === 1 ? w.width + margin : u * w.width
    s.y = edge === 2 ? -margin : edge === 3 ? w.height + margin : u * w.height
    // Settle somewhere on the frost, clear of the letters, so it reads as a silhouette behind the glass.
    s.tx = w.width * rand(.1, .9); s.ty = w.height * rand(.15, .85)
    for (let i = 0; i < 40; i++) {
      // Side bands keep it off the centred heading and copy, so the path in or out tends to cross the letters.
      const side = Math.random() < .5, x = w.width * (side ? rand(.05, .28) : rand(.72, .95)), y = w.height * rand(.12, .88)
      if (w.clearOfLetters(x, y, span * .65)) { s.tx = x; s.ty = y; break }
    }
    s.span = span; s.vx = (s.tx - s.x) * .2; s.vy = (s.ty - s.y) * .2; s.angle = Math.atan2(s.vy, s.vx); s.depth = .8
    s.rest = rand(4.5, 9); s.restAngle = -Math.PI / 2 + rand(-.55, .55); s.state = 'enter'; s.t = 0
    const next = forced ?? pickVariant()
    if (next !== variant) { variant = next; drawSprite(sprite, variant); s.version++ }
  }

  function fly(dt: number, speed: number) {
    const dx = s.tx - s.x, dy = s.ty - s.y, dist = Math.hypot(dx, dy)
    // Morphos zig-zag and bob; a smooth wander keeps the path erratic without jitter.
    const wander = (Math.sin(s.t * 1.3 + s.wobble) * .55 + Math.sin(s.t * 3.1 + s.wobble * 2) * .25) * Math.min(1, dist / 160)
    const heading = Math.atan2(dy, dx) + wander, want = speed * Math.min(1, dist / (speed * .9) + .08)
    const k = Math.min(1, dt * 3.2)
    s.vx += (Math.cos(heading) * want - s.vx) * k; s.vy += (Math.sin(heading) * want - s.vy) * k
    s.x += s.vx * dt; s.y += s.vy * dt
    s.angle = turn(s.angle, Math.atan2(s.vy, s.vx), Math.min(1, dt * 6))
    s.phase += dt * Math.PI * 2 * 4.2; s.flap = .78 + .6 * Math.sin(s.phase)
    return dist
  }

  return {
    sprite,
    get version() { return s.version },
    get variant() { return variant },
    get state() { return s.state },
    reset() { s.state = 'idle'; s.wait = forced ? 1.5 : rand(12, 28) },
    step(dt: number, w: MorphoWorld) {
      s.t += dt
      const cruise = clamp(w.width * .16, 110, 230)
      if (s.state === 'idle') {
        s.wait -= dt
        if (s.wait <= 0) { if (w.allowed || forced) spawn(w); else s.wait = 20 }
      } else if (s.state === 'enter') {
        const dist = fly(dt, cruise)
        s.depth = mix(s.depth, mix(.22, .5 + .3 * Math.sin(s.t * .8), Math.min(1, dist / 260)), Math.min(1, dt * 2))
        if (dist < 5) { s.state = 'rest'; s.t = 0; s.vx = s.vy = 0 }
      } else if (s.state === 'rest') {
        s.angle = turn(s.angle, s.restAngle, Math.min(1, dt * 2.5))
        // Basking: wings mostly open, folding slowly now and then.
        s.flap = mix(s.flap, .12 + 1.05 * Math.pow(Math.max(0, Math.sin(s.t * .85 - .6)), 4), Math.min(1, dt * 4))
        s.depth = mix(s.depth, .2, Math.min(1, dt * 2))
        if (s.t > s.rest) {
          const a = rand(0, Math.PI * 2), far = Math.hypot(w.width, w.height) + s.span * 2
          s.tx = s.x + Math.cos(a) * far; s.ty = s.y + Math.sin(a) * far; s.state = 'leave'; s.t = 0
        }
      } else {
        fly(dt, cruise * 1.15)
        s.depth = mix(s.depth, .65 + .25 * Math.sin(s.t * .9), Math.min(1, dt * 1.5))
        const m = s.span * 1.2
        if (s.x < -m || s.y < -m || s.x > w.width + m || s.y > w.height + m) { s.state = 'idle'; s.wait = forced ? 4 : rand(45, 120) }
      }
    },
    // Screen-space pose in CSS pixels (y down). Null while away.
    pose() {
      if (s.state === 'idle') return null
      const bob = Math.sin(s.phase) * s.span * .07 * Math.min(1, Math.hypot(s.vx, s.vy) / 60)
      return { x: s.x, y: s.y - bob, angle: s.angle, open: Math.max(.08, Math.cos(s.flap)), depth: s.depth, size: s.span * mix(1.1, .9, s.depth) / SPAN }
    },
  }
}
