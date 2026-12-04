import { clamp, mix } from './sceneEnvironment'
import { createMorphoArtwork, MORPHO_SPAN, MORPHO_VARIANTS, type MorphoVariant } from './morphoArtwork'
import { createGlassGait, flightWings, type MorphoLeg } from './morphoKinematics'
export { MORPHO_VARIANTS } from './morphoArtwork'
export type { MorphoVariant } from './morphoArtwork'

const rand = (a: number, b: number) => a + Math.random() * (b - a)
const turn = (a: number, b: number, rate: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * rate
function pickVariant(): MorphoVariant {
  let roll = Math.random()
  for (const [name, v] of Object.entries(MORPHO_VARIANTS)) { roll -= v.weight; if (roll <= 0) return name as MorphoVariant }
  return 'classic'
}
export interface MorphoWorld { width: number; height: number; allowed: boolean; clearOfLetters(x: number, y: number, r: number): boolean }

export function createMorpho() {
  // ?morpho=classic|achilles|helena|pearl only shortens the idle wait for visual review.
  const query = new URLSearchParams(location.search).get('morpho')
  const forced = query === null ? null : query in MORPHO_VARIANTS ? query as MorphoVariant : 'classic'
  let variant: MorphoVariant = forced ?? 'classic'
  const artwork = createMorphoArtwork(variant), gait = createGlassGait()
  const s = { state: 'idle' as 'idle' | 'enter' | 'land' | 'rest' | 'walk' | 'leave', wait: forced ? 1.5 : rand(12, 28), t: 0, age: 0,
    x: 0, y: 0, vx: 0, vy: 0, angle: 0, depth: .8, contact: 0, rest: 0, restAngle: 0, tx: 0, ty: 0, wobble: rand(0, 9), span: 100, version: 0 }
  let legs: MorphoLeg[] = [], wings = flightWings(0)
  function spawn(w: MorphoWorld) {
    const span = clamp(Math.min(w.width, w.height) * .14, 76, 136), edge = Math.floor(Math.random() * 4), u = Math.random()
    s.x = edge === 0 ? -span : edge === 1 ? w.width + span : u * w.width
    s.y = edge === 2 ? -span : edge === 3 ? w.height + span : u * w.height
    let found = false
    for (let i = 0; i < 60; i++) {
      const x = w.width * (Math.random() < .5 ? rand(.1, .3) : rand(.7, .9)), y = w.height * rand(.18, .82)
      if (w.clearOfLetters(x, y, span * .63)) { s.tx = x; s.ty = y; found = true; break }
    }
    if (!found) { s.wait = forced ? 4 : 20; return }
    s.span = span; s.vx = (s.tx - s.x) * .2; s.vy = (s.ty - s.y) * .2; s.angle = Math.atan2(s.vy, s.vx)
    s.depth = .8; s.contact = 0; s.rest = rand(9, 14); s.restAngle = -Math.PI / 2 + rand(-.38, .38); s.state = 'enter'; s.t = 0
    gait.reset()
    const next = forced ?? pickVariant()
    if (next !== variant) { variant = next; artwork.setVariant(variant) }
  }
  function fly(dt: number, speed: number) {
    const dx = s.tx - s.x, dy = s.ty - s.y, distance = Math.hypot(dx, dy)
    const wander = (Math.sin(s.age * 1.3 + s.wobble) * .43 + Math.sin(s.age * 2.7 + s.wobble * 2) * .19) * Math.min(1, distance / 150)
    const heading = Math.atan2(dy, dx) + wander, want = speed * Math.min(1, distance / (speed * .85) + .06)
    const k = 1 - Math.exp(-dt * 3.1), boost = .89 + wings.powered * .14 + wings.lift * .045
    s.vx += (Math.cos(heading) * want * boost - s.vx) * k; s.vy += (Math.sin(heading) * want * boost - s.vy) * k
    s.x += s.vx * dt; s.y += s.vy * dt
    s.angle = turn(s.angle, Math.atan2(s.vy, s.vx), 1 - Math.exp(-dt * 5))
    return distance
  }
  function leave(w: MorphoWorld) {
    const angle = rand(-Math.PI, 0), far = Math.hypot(w.width, w.height) + s.span * 2
    s.tx = s.x + Math.cos(angle) * far; s.ty = s.y + Math.sin(angle) * far; s.state = 'leave'; s.t = 0; gait.reset(); legs = []
  }
  const pose = () => {
    if (s.state === 'idle') return null
    const flying = s.state === 'enter' || s.state === 'leave'
    return { x: s.x, y: s.y + (flying ? wings.lift * s.span * .012 : 0), angle: s.angle,
      open: (wings.left + wings.right) / 2, depth: s.depth, contact: s.contact,
      size: s.span * mix(1.1, .9, s.depth) / MORPHO_SPAN, ventral: true }
  }
  return {
    sprite: artwork.sprite, contactSprite: artwork.contactSprite,
    get version() { return s.version }, get variant() { return variant }, get state() { return s.state },
    get planted() { return legs.filter(leg => leg.planted).length },
    contacts: gait.drain,
    reset() { s.state = 'idle'; s.contact = 0; s.wait = forced ? 1.5 : rand(12, 28); gait.reset(); legs = [] },
    step(dt: number, w: MorphoWorld) {
      s.t += dt; s.age += dt; wings = flightWings(s.age, Math.sin(s.age * .8) * .45)
      const cruise = clamp(w.width * .16, 110, 230)
      if (s.state === 'idle') {
        s.wait -= dt
        if (s.wait <= 0) { if (w.allowed || forced) spawn(w); else s.wait = 20 }
      } else if (s.state === 'enter') {
        const distance = fly(dt, cruise)
        s.depth = mix(s.depth, mix(.06, .65, Math.min(1, distance / 270)), 1 - Math.exp(-dt * 2))
        if (distance < 4) { s.state = 'land'; s.t = 0; s.vx = s.vy = 0 }
      } else if (s.state === 'land') {
        s.angle = turn(s.angle, s.restAngle, 1 - Math.exp(-dt * 5))
        s.depth = mix(s.depth, .015, 1 - Math.exp(-dt * 5)); s.contact = Math.min(1, s.t / .65)
        const opening = mix(.75, .3, clamp(s.t / .7)); wings = { ...wings, left: opening, right: opening, flex: .015 }
        if (s.t > .8) { s.state = 'rest'; s.t = 0 }
      } else if (s.state === 'rest' || s.state === 'walk') {
        s.contact = 1; s.depth = .015
        const walking = s.t > .9 && Math.floor((s.t - .9) / 2.8) % 2 === 0
        s.state = walking ? 'walk' : 'rest'
        s.angle = turn(s.angle, s.restAngle + Math.sin(s.t * .5) * .12, 1 - Math.exp(-dt * 1.4))
        if (walking) {
          const speed = s.span * .033, x = s.x + Math.cos(s.angle) * speed * dt, y = s.y + Math.sin(s.angle) * speed * dt
          if (x > s.span * .5 && x < w.width - s.span * .5 && y > s.span * .5 && y < w.height - s.span * .5 && w.clearOfLetters(x, y, s.span * .57)) { s.x = x; s.y = y }
          else { s.state = 'rest'; s.restAngle += dt * .6 }
        }
        const opening = .25 + Math.pow(Math.max(0, Math.sin(s.t * .76 - .5)), 5) * .53
        wings = { ...wings, left: opening, right: opening + Math.sin(s.t * 1.1) * .015, flex: .012 }
        if (s.t > s.rest || (!w.allowed && !forced)) leave(w)
      } else {
        fly(dt, cruise * 1.13); s.contact = Math.max(0, s.contact - dt * 3)
        s.depth = mix(s.depth, .8, 1 - Math.exp(-dt * 1.4))
        const m = s.span * 1.2
        if (s.x < -m || s.y < -m || s.x > w.width + m || s.y > w.height + m) { s.state = 'idle'; s.wait = forced ? 4 : rand(45, 120) }
      }
      const p = pose()
      if (p) {
        if (s.state === 'rest' || s.state === 'walk') legs = gait.step(dt, { ...p, scale: p.size * MORPHO_SPAN / 356 }, s.state === 'walk', foot => w.clearOfLetters(foot.x, foot.y, 2))
        artwork.draw(s.age, wings, legs, s.contact > .25, true); s.version++
      }
    },
    pose,
  }
}
