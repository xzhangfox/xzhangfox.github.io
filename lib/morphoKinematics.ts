/** Small visual flight/contact model in CSS pixels, not an aerodynamic solver. */
export type Point = { x: number; y: number }
export type BodyFrame = Point & { angle: number; scale: number }
export type MorphoLeg = { side: number; hip: Point; knee: Point; toe: Point; world: Point; planted: boolean; lift: number }
export type FootContact = Point & { toX: number; toY: number; radius: number }
const tau = Math.PI * 2
const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n))
const ease = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t) }

// Head points along angle; sprite x is sideways and its y points towards the tail.
export function localToGlass(p: Point, b: BodyFrame): Point {
  const c = Math.cos(b.angle), s = Math.sin(b.angle)
  return { x: b.x + (-s * p.x - c * p.y) * b.scale, y: b.y + (c * p.x - s * p.y) * b.scale }
}
export function glassToLocal(p: Point, b: BodyFrame): Point {
  const x = (p.x - b.x) / b.scale, y = (p.y - b.y) / b.scale, c = Math.cos(b.angle), s = Math.sin(b.angle)
  return { x: -s * x + c * y, y: -c * x - s * y }
}

export function flightWings(time: number, bank = 0) {
  // Short powered runs alternate with a broad-wing glide. Hindwings lag slightly.
  const cycle = time % 2.15, powered = 1 - ease((cycle - 1.45) / .16) + ease((cycle - 2.02) / .13)
  const phase = time * tau * 6.1
  const stroke = .22 + Math.sin(phase) * 1.11 * powered
  const flex = Math.sin(phase - .24) * .07 * powered
  return {
    left: Math.max(.09, Math.cos(stroke + bank * .12)),
    right: Math.max(.09, Math.cos(stroke - bank * .12)),
    flex, lift: -Math.cos(phase) * powered, powered,
  }
}

/** Four weight-bearing legs: nymphalids' tiny forelegs stay tucked by the thorax.
 * A planted toe is stored in glass coordinates, so the body walks over it. */
export function createGlassGait() {
  const offsets = [0, .5, .75, .25]
  const feet: { point: Point; from: Point; target: Point; swing: boolean }[] = []
  let clock = 0
  const events: FootContact[] = []
  const nominal = (i: number) => ({ x: (i % 2 ? 1 : -1) * (i < 2 ? 35 : 30), y: i < 2 ? -31 : 39 })
  const reset = () => { feet.length = events.length = 0; clock = 0 }
  return {
    reset,
    drain() { return events.splice(0) },
    step(dt: number, body: BodyFrame, walking: boolean, canPlant: (p: Point) => boolean = () => true): MorphoLeg[] {
      if (!feet.length) for (let i = 0; i < 4; i++) {
        const p = localToGlass(nominal(i), body)
        feet.push({ point: p, from: p, target: p, swing: false })
      }
      if (walking) clock += Math.max(0, dt) / 1.65
      return feet.map((foot, i) => {
        const phase = (clock + offsets[i]) % 1, swinging = walking && phase >= .78
        let lift = 0
        if (swinging) {
          if (!foot.swing) {
            foot.from = { ...foot.point }
            const ahead = nominal(i); ahead.y -= 9
            const target = localToGlass(ahead, body)
            foot.target = canPlant(target) ? target : { ...foot.point }
          }
          const t = (phase - .78) / .22, k = ease(t)
          foot.point = { x: foot.from.x + (foot.target.x - foot.from.x) * k, y: foot.from.y + (foot.target.y - foot.from.y) * k }
          lift = Math.sin(Math.PI * t)
        } else if (foot.swing) {
          foot.point = { ...foot.target }
          if (canPlant(foot.point)) events.push({ ...foot.point, toX: foot.point.x - Math.cos(body.angle) * .9, toY: foot.point.y - Math.sin(body.angle) * .9, radius: Math.max(.85, body.scale * 3.5) })
        }
        foot.swing = swinging
        const side = i % 2 ? 1 : -1, hip = { x: side * 6, y: i < 2 ? -8 : 12 }
        const toe = glassToLocal(foot.point, body)
        const dx = toe.x - hip.x, dy = toe.y - hip.y, distance = clamp(Math.hypot(dx, dy), .001, 57)
        const along = (25 ** 2 - 34 ** 2 + distance ** 2) / (2 * distance), height = Math.sqrt(Math.max(0, 25 ** 2 - along ** 2))
        const nx = dx / Math.max(.001, Math.hypot(dx, dy)), ny = dy / Math.max(.001, Math.hypot(dx, dy))
        // Choose the outward knee solution for both the forward and rear legs.
        const bend = side * (ny < 0 ? 1 : -1)
        const knee = { x: hip.x + nx * along - ny * height * bend, y: hip.y + ny * along + nx * height * bend - lift * 4 }
        return { side, hip, knee, toe, world: { ...foot.point }, planted: !swinging, lift }
      })
    },
  }
}
