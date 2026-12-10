import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'

/** Galaxy hero: a sleek cruiser under way through deep space, the camera riding along behind it. */
export interface MothershipController {
  setVisible(visible: boolean): void
  setReduced(reduced: boolean): void
  /** Chapter position as a float (0 = hero, 1 = about, ...); idle lets it stop drawing once settled. */
  setScroll(progress: number, idle: boolean): void
  destroy(): void
}

// Deterministic randomness keeps the starfield identical on every visit.
function random(seed: number) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 } }

// The ship flies toward -Z; everything outside it streams toward +Z, past the camera.
const SUN = new THREE.Vector3(-.5, .45, -.74).normalize()
const SPEED = 520, NEAR = 900, FAR = -4200, SPAN = NEAR - FAR, CLOUD_FAR = -7000, CLOUD_SPAN = 8700

const skyVertex = 'varying vec3 dir; void main(){dir=normalize((modelMatrix*vec4(position,1.)).xyz-cameraPosition);gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}'
const skyFragment = `
varying vec3 dir;
uniform vec3 sun;
void main(){
  vec3 d=normalize(dir);
  float s=max(0.,dot(d,sun));
  vec3 c=mix(vec3(.002,.004,.01),vec3(.008,.018,.04),smoothstep(-.6,.8,d.y*.5+d.x*-.3));
  c+=vec3(.01,.025,.05)*pow(s,24.)+vec3(.12,.22,.4)*pow(s,200.)+vec3(1.,.97,.92)*smoothstep(.99985,.99995,s)*1.6;
  float band=exp(-pow(d.y+d.x*.35-.05,2.)*18.);
  c+=vec3(.03,.06,.1)*band;
  gl_FragColor=vec4(c,1.);
}`
// Star streaks: each line's two ends share a seed; the shader slides it along Z and stretches the tail.
const streakVertex = `
attribute vec4 seed;uniform float time,speed,len,near,span;varying float fade;
void main(){
  float z=near-mod(near-seed.z-time*speed,span);
  z-=seed.w*len*(.4+.6*fract(seed.x*.013));
  fade=(.25+.75*fract(seed.y*.0371))*smoothstep(near-span,near-span+900.,z)*(1.-smoothstep(near-300.,near,z));
  gl_Position=projectionMatrix*viewMatrix*vec4(seed.xy,z,1.);
}`
const streakFragment = 'varying float fade;uniform float glow;void main(){gl_FragColor=vec4(vec3(.72,.86,1.)*fade*glow,1.);}'
// Engine exhaust: brightest at the nozzle, fading down the cone and at its silhouette, with a flicker.
const plumeVertex = 'varying vec2 vUv;varying float edge;void main(){vUv=uv;vec3 n=normalize(normalMatrix*normal);vec3 v=normalize(-(modelViewMatrix*vec4(position,1.)).xyz);edge=abs(dot(n,v));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
const plumeFragment = 'varying vec2 vUv;varying float edge;uniform float strength;uniform vec3 tint;void main(){float a=pow(vUv.y,2.4)*pow(edge,1.2)*strength;gl_FragColor=vec4(mix(tint,vec3(1.),pow(vUv.y,6.))*a,1.);}'

function softDot(size: number, stops: [number, string][]) {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = size
  const g = canvas.getContext('2d')!, grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  for (const [at, color] of stops) grad.addColorStop(at, color)
  g.fillStyle = grad; g.fillRect(0, 0, size, size)
  return new THREE.CanvasTexture(canvas)
}
// A nebula puff: overlapping soft blobs, baked once.
function nebulaTexture(rand: () => number, hue: number) {
  const size = 256, canvas = document.createElement('canvas'); canvas.width = canvas.height = size
  const g = canvas.getContext('2d')!; g.globalCompositeOperation = 'lighter'
  let x = size * .2, y = size * .5, heading = (rand() - .5) * .6
  for (let i = 0; i < 140; i++) {
    heading += (rand() - .5) * .5; x += Math.cos(heading) * 1.3; y += Math.sin(heading) * 1.3
    const r = size * (.03 + rand() * rand() * .16), ox = x + (rand() - .5) * 30, oy = y + (rand() - .5) * 22
    const grad = g.createRadialGradient(ox, oy, 0, ox, oy, r), h = hue + (rand() - .5) * 50
    grad.addColorStop(0, `hsla(${h},75%,${40 + rand() * 25}%,${.04 + rand() * .05})`); grad.addColorStop(1, 'hsla(0,0%,0%,0)')
    g.fillStyle = grad; g.fillRect(0, 0, size, size)
  }
  const fade = g.createRadialGradient(size / 2, size / 2, size * .25, size / 2, size / 2, size / 2)
  fade.addColorStop(0, '#000f'); fade.addColorStop(1, '#0000'); g.globalCompositeOperation = 'destination-in'; g.fillStyle = fade; g.fillRect(0, 0, size, size)
  return new THREE.CanvasTexture(canvas)
}

// The hull: one lathed fuselage flattened into a blade, swept wings, two engine pods. Clean surfaces, few seams.
function buildShip(hull: THREE.Material, trim: THREE.Material, accent: THREE.Material) {
  const ship = new THREE.Group()
  const lathe = (profile: [number, number][], segments = 48) => {
    const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments)
    g.rotateX(-Math.PI / 2); return g // lathe axis +Y becomes the nose direction -Z
  }
  const body = new THREE.Mesh(lathe([[0, 360], [8, 330], [26, 240], [44, 130], [56, 20], [58, -90], [54, -190], [46, -238], [40, -244], [0, -244]]), hull)
  body.scale.set(1, .34, 1); ship.add(body)
  // A raised spine and bridge, the only things breaking the dorsal line.
  const spine = new THREE.Mesh(lathe([[0, 120], [10, 60], [16, -40], [16, -150], [12, -210], [0, -214]], 32), trim)
  spine.scale.set(1, .7, 1); spine.position.y = 18; ship.add(spine)

  const wingShape = (side: number) => {
    const s = new THREE.Shape()
    s.moveTo(side * 20, -170); s.lineTo(side * 196, 160); s.lineTo(side * 200, 200); s.lineTo(side * 170, 206); s.lineTo(side * 20, 214); s.closePath()
    const g = new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: true, bevelThickness: 3, bevelSize: 4, bevelSegments: 3 })
    g.rotateX(Math.PI / 2); return g // shape y maps to Z, thickness hangs downward
  }
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(wingShape(side), hull); wing.position.y = -2; wing.rotation.z = side * -.03; ship.add(wing)
    // Engine pod at the wing root, with a lit leading-edge strip.
    const pod = new THREE.Mesh(lathe([[0, 120], [10, 100], [20, 50], [22, -40], [20, -84], [18, -90], [0, -90]], 32), trim)
    pod.position.set(side * 92, -26, 150); ship.add(pod)
    const edge = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 390), accent)
    edge.position.set(side * 108, 2, -5); edge.rotation.y = side * Math.atan2(176, 330); ship.add(edge)
    const trail = new THREE.Mesh(new THREE.BoxGeometry(150, 1.2, 1.2), accent); trail.position.set(side * 105, -1, 210); ship.add(trail)
    const seam = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 260), accent); seam.position.set(side * 59.5, 0, -40); ship.add(seam)
  }
  return ship
}

export function createMothership(canvas: HTMLCanvasElement, reduced: boolean): MothershipController {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(48, 1, 1, 9000)
  const rand = random(11), phone = Math.min(innerWidth, innerHeight) < 700

  scene.add(new THREE.Mesh(new THREE.SphereGeometry(6000, 32, 16), new THREE.ShaderMaterial({ vertexShader: skyVertex, fragmentShader: skyFragment, uniforms: { sun: { value: SUN } }, side: THREE.BackSide, depthWrite: false })))

  // Distant stars: fixed points on the sky, too far away to move.
  const farCount = phone ? 1400 : 2600, far = new Float32Array(farCount * 3), farColor = new Float32Array(farCount * 3)
  for (let i = 0; i < farCount; i++) {
    const v = new THREE.Vector3(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1).normalize().multiplyScalar(5200)
    far.set([v.x, v.y, v.z], i * 3); const b = .25 + rand() * rand() * .9
    farColor.set(rand() < .2 ? [b, b * .85, b * .7] : [b * .8, b * .9, b], i * 3)
  }
  const starTexture = softDot(32, [[0, '#fff'], [.25, '#ffffffaa'], [1, '#fff0']])
  const farGeometry = new THREE.BufferGeometry(); farGeometry.setAttribute('position', new THREE.BufferAttribute(far, 3)); farGeometry.setAttribute('color', new THREE.BufferAttribute(farColor, 3))
  scene.add(new THREE.Points(farGeometry, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, map: starTexture, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })))

  // Near stars and dust stream past as lines, which is what sells the speed.
  const streakCount = phone ? 450 : 800, seeds = new Float32Array(streakCount * 8)
  for (let i = 0; i < streakCount; i++) {
    const a = rand() * Math.PI * 2, r = 90 + Math.pow(rand(), .7) * 1500, z = FAR + rand() * SPAN
    seeds.set([Math.cos(a) * r, Math.sin(a) * r * .8 + 60, z, 0, Math.cos(a) * r, Math.sin(a) * r * .8 + 60, z, 1], i * 8)
  }
  const streakGeometry = new THREE.BufferGeometry()
  streakGeometry.setAttribute('seed', new THREE.BufferAttribute(seeds, 4)); streakGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(streakCount * 6), 3))
  const streakMaterial = new THREE.ShaderMaterial({ vertexShader: streakVertex, fragmentShader: streakFragment, uniforms: { time: { value: 0 }, speed: { value: SPEED }, len: { value: 150 }, near: { value: NEAR }, span: { value: SPAN }, glow: { value: .7 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  const streaks = new THREE.LineSegments(streakGeometry, streakMaterial); streaks.frustumCulled = false; scene.add(streaks)

  // Nebula banks drift by on either side, slower than the stars because they are vast and far.
  const tints = [195, 215, 260].map(h => nebulaTexture(rand, h))
  const clouds: THREE.Sprite[] = []
  for (let i = 0; i < 7; i++) {
    const cloud = new THREE.Sprite(new THREE.SpriteMaterial({ map: tints[i % 3], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }))
    const side = i % 2 ? 1 : -1, s = 1400 + rand() * 1600
    cloud.scale.set(s * 1.6, s, 1); cloud.position.set(side * (900 + rand() * 1400), -500 + rand() * 1100, 0)
    cloud.material.rotation = rand() * Math.PI; scene.add(cloud); clouds.push(cloud)
  }

  // Lights: a cold star ahead rims the hull's top edges, nebula glow fills from below.
  const key = new THREE.DirectionalLight(0xeaf3ff, 1.9); key.position.copy(SUN).multiplyScalar(800); scene.add(key)
  const fill = new THREE.DirectionalLight(0x4f7cc8, 1.2); fill.position.set(.6, -.8, .4).multiplyScalar(800); scene.add(fill)
  const back = new THREE.DirectionalLight(0x9ad8ff, .9); back.position.set(.2, .3, 1).multiplyScalar(800); scene.add(back)
  scene.add(new THREE.HemisphereLight(0x22344f, 0x0b1220, .5))

  const panels = document.createElement('canvas'); panels.width = panels.height = 256
  const pg = panels.getContext('2d')!; pg.fillStyle = '#c4cad4'; pg.fillRect(0, 0, 256, 256); pg.strokeStyle = '#5d6470'; pg.lineWidth = 1.5
  for (let y = 0; y < 256; y += 64) { pg.beginPath(); pg.moveTo(0, y + .5); pg.lineTo(256, y + .5); pg.stroke(); for (let x = (y / 64) % 2 * 48; x < 256; x += 96) { pg.beginPath(); pg.moveTo(x + .5, y); pg.lineTo(x + .5, y + 64); pg.stroke() } }
  const panelTexture = new THREE.CanvasTexture(panels); panelTexture.wrapS = panelTexture.wrapT = THREE.RepeatWrapping; panelTexture.repeat.set(6, 3); panelTexture.colorSpace = THREE.SRGBColorSpace
  const hull = new THREE.MeshStandardMaterial({ color: 0x2e343d, map: panelTexture, metalness: .85, roughness: .46 })
  const trim = new THREE.MeshStandardMaterial({ color: 0x262b33, metalness: .85, roughness: .35 })
  const accent = new THREE.MeshBasicMaterial({ color: 0x7fe3ff })
  const ship = buildShip(hull, trim, accent); scene.add(ship)

  // Engines: hot rings at the stern and pods, each trailing a flickering cone of exhaust.
  const plumeMaterial = new THREE.ShaderMaterial({ vertexShader: plumeVertex, fragmentShader: plumeFragment, uniforms: { strength: { value: 1 }, tint: { value: new THREE.Color(0x52c8ff) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
  const nozzleMaterial = new THREE.MeshBasicMaterial({ color: 0x8fdcff })
  const glowTexture = softDot(64, [[0, '#e8fbff'], [.15, '#9fe4ff99'], [.45, '#3fb6ff22'], [1, '#3fb6ff00']])
  const plumes: THREE.Mesh[] = [], glows: THREE.Sprite[] = []
  for (const [x, y, z, r, len] of [[0, 0, 244, 30, 420], [-92, -26, 240, 15, 260], [92, -26, 240, 15, 260]] as const) {
    const nozzle = new THREE.Mesh(new THREE.CircleGeometry(r * .9, 32), nozzleMaterial); nozzle.position.set(x, y, z + .5); nozzle.scale.y = x ? 1 : .34; ship.add(nozzle)
    const cone = new THREE.CylinderGeometry(r * .9, r * .15, len, 24, 1, true); cone.translate(0, -len / 2, 0); cone.rotateX(-Math.PI / 2)
    const plume = new THREE.Mesh(cone, plumeMaterial); plume.position.set(x, y, z); plume.scale.y = x ? 1 : .34; ship.add(plume); plumes.push(plume)
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
    glow.scale.setScalar(r * 2.4); glow.position.set(x, y, z + 6); ship.add(glow); glows.push(glow)
  }
  // Navigation lights: wingtips and nose, blinking slowly.
  const navs: [THREE.Sprite, number][] = []
  for (const [x, y, z, color, phase] of [[-200, -4, 192, 0xff6a5c, 0], [200, -4, 192, 0x66ffc2, 0], [0, 4, -356, 0xffffff, .5]] as const) {
    const nav = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
    nav.scale.setScalar(26); nav.position.set(x, y, z); ship.add(nav); navs.push([nav, phase])
  }

  const composer = new EffectComposer(renderer)
  composer.addPass(new RenderPass(scene, camera))
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), .6, .4, .86); composer.addPass(bloom)
  composer.addPass(new OutputPass())

  let width = 1, height = 1, visible = true, quiet = reduced, frame = 0, previous = 0, elapsed = 0, disposed = false, portrait = false
  function resize() {
    width = canvas.clientWidth || innerWidth; height = canvas.clientHeight || innerHeight
    const dpr = Math.min(devicePixelRatio || 1, width < 700 ? 1.5 : 1.25)
    renderer.setPixelRatio(dpr); renderer.setSize(width, height, false); composer.setPixelRatio(dpr); composer.setSize(width, height)
    bloom.resolution.set(width / 2, height / 2)
    camera.aspect = width / height; portrait = width < height
  }
  // One camera shot per chapter (hero, about, experience, skills, projects, education, contact). Scrolling
  // blends between them, so the ship swings away from the copy and the voyage carries on behind every page.
  // [camera x, y, z, look x, y, z, frame shift x, y]
  const SHOTS: number[][] = [
    [380, 190, 720, -170, -60, -160, -.16, .12],
    [300, 240, 1700, -160, -120, -200, -.3, .3],
    [-380, 150, 1500, 160, -100, -200, .3, .3],
    [0, 460, 1900, 0, -220, -300, 0, .34],
    [120, 120, 3000, 0, 0, -400, 0, .3],
    [420, -160, 1400, -160, 120, -200, -.3, .3],
    [0, 80, 2400, 0, 30, -700, 0, .26],
  ]
  // Each region of space has its own nebula colour.
  const REGIONS = [0x9fdcff, 0x7fe0d0, 0x8fb4ff, 0xb59cff, 0x6f87b8, 0xffc98a, 0xa9d8ff].map(c => new THREE.Color(c))
  const look = new THREE.Vector3(), shot = new Array(8).fill(0), region = new THREE.Color()
  let target = 0, progress = 0, velocity = 0, surge = 0, travel = 0, hold = false, pointerX = 0, pointerY = 0, leanX = 0, leanY = 0
  const blend = (p: number) => {
    const i = Math.max(0, Math.min(SHOTS.length - 1, Math.floor(p))), j = Math.min(SHOTS.length - 1, i + 1), f = p - i, e = f * f * (3 - 2 * f)
    for (let k = 0; k < 8; k++) shot[k] = SHOTS[i][k] + (SHOTS[j][k] - SHOTS[i][k]) * e
    region.copy(REGIONS[i]).lerp(REGIONS[j], e)
  }
  function paint(dt = 0) {
    const t = quiet ? 0 : elapsed
    // Follow the scroll with a little lag; how fast it moves becomes a burst of speed.
    const previousProgress = progress
    progress = quiet || !dt ? target : progress + (target - progress) * Math.min(1, dt * 4.5)
    if (dt) velocity += ((progress - previousProgress) / dt - velocity) * Math.min(1, dt * 8)
    surge += (Math.min(1, Math.abs(velocity) * .9) - surge) * Math.min(1, dt * 5)
    travel += dt * SPEED * (1 + surge * 5)
    leanX += (pointerX - leanX) * Math.min(1, dt * 2); leanY += (pointerY - leanY) * Math.min(1, dt * 2)
    blend(progress)
    const narrow = portrait ? .45 : 1
    ship.position.set(Math.sin(t * .23) * 10, Math.sin(t * .31) * 6, 0)
    ship.rotation.set(Math.sin(t * .27) * .02 + .05 - surge * .06, Math.sin(t * .19) * .03, Math.sin(t * .21) * .06 - Math.max(-1, Math.min(1, velocity)) * .35)
    camera.position.set(shot[0] * narrow + Math.sin(t * .13) * 14 + leanX * 60, shot[1] + Math.sin(t * .17) * 8 - leanY * 40, shot[2] * (portrait ? 1.35 : 1))
    look.set(shot[3] * narrow, shot[4], shot[5]); camera.lookAt(look)
    camera.fov = (portrait ? 68 : 44) + surge * 10
    camera.setViewOffset(width, height, portrait ? 0 : shot[6] * width, (portrait ? shot[7] + .08 : shot[7]) * height, width, height)
    camera.updateProjectionMatrix()
    streakMaterial.uniforms.time.value = travel / SPEED; streakMaterial.uniforms.len.value = 150 * (1 + surge * 4); streakMaterial.uniforms.glow.value = .7 + surge * .5
    clouds.forEach((c, i) => {
      const z = c.position.z = CLOUD_FAR + ((i / clouds.length) * CLOUD_SPAN + travel * .6) % CLOUD_SPAN
      c.material.opacity = .5 * Math.min(1, (z - CLOUD_FAR) / 2500, (CLOUD_FAR + CLOUD_SPAN - z) / 1200)
      c.material.color.copy(region)
    })
    const flicker = .92 + Math.sin(t * 31) * .04 + Math.sin(t * 17.3) * .04
    plumeMaterial.uniforms.strength.value = (.8 + surge * .6) * flicker
    for (const glow of glows) glow.material.opacity = flicker
    for (const [nav, phase] of navs) nav.material.opacity = quiet ? 1 : .25 + .75 * Math.max(0, Math.sin((t * .9 + phase) * Math.PI * 2)) ** 8
    composer.render()
    document.documentElement.dataset.skyReady = 'true'
  }
  const interval = 1000 / (phone ? 30 : 60)
  function tick(now: number) {
    frame = 0; if (disposed || !visible || quiet || document.hidden) return
    if (now - previous < interval - 2) { frame = requestAnimationFrame(tick); return }
    const dt = Math.min(.08, (now - previous) / 1000); elapsed += dt; previous = now
    // Behind the Projects chapter's own 3D scene the voyage idles rather than draw unseen frames.
    if (hold && surge < .01 && Math.abs(target - progress) < .01) { frame = requestAnimationFrame(tick); return }
    paint(dt); frame = requestAnimationFrame(tick)
  }
  function schedule() { if (frame) cancelAnimationFrame(frame); frame = 0; previous = performance.now(); if (visible && !quiet && !document.hidden) frame = requestAnimationFrame(tick) }
  const onPointer = (event: PointerEvent) => { if (event.pointerType === 'mouse') { pointerX = event.clientX / innerWidth * 2 - 1; pointerY = event.clientY / innerHeight * 2 - 1 } }
  window.addEventListener('pointermove', onPointer, { passive: true })
  const onResize = () => { resize(); paint() }
  window.addEventListener('resize', onResize); document.addEventListener('visibilitychange', schedule)
  resize(); paint(); schedule()
  return {
    setVisible(next) { visible = next; schedule() },
    setReduced(next) { quiet = next; paint(); schedule() },
    setScroll(next, idle) { target = next; hold = idle; if (quiet) paint() },
    destroy() {
      disposed = true; if (frame) cancelAnimationFrame(frame)
      window.removeEventListener('resize', onResize); window.removeEventListener('pointermove', onPointer); document.removeEventListener('visibilitychange', schedule)
      scene.traverse(o => { if (o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.Sprite || o instanceof THREE.LineSegments) { o.geometry?.dispose(); (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose()) } })
      for (const texture of [starTexture, glowTexture, panelTexture, ...tints]) texture.dispose()
      composer.dispose(); renderer.dispose()
    },
  }
}
