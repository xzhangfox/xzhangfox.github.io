import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'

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
attribute vec4 seed;uniform float time,speed,len,near,span;varying float fade;varying vec3 tone;
void main(){
  float z=near-mod(near-seed.z-time*speed,span);
  z-=seed.w*len*(.4+.6*fract(seed.x*.013));
  fade=(.25+.75*fract(seed.y*.0371))*smoothstep(near-span,near-span+900.,z)*(1.-smoothstep(near-300.,near,z));
  tone=fract(seed.x*.0173+seed.y*.031)<.42?vec3(1.,.8,.42):vec3(.7,.85,1.);
  gl_Position=projectionMatrix*viewMatrix*vec4(seed.xy,z,1.);
}`
const streakFragment = 'varying float fade;varying vec3 tone;uniform float glow;void main(){gl_FragColor=vec4(tone*fade*glow,1.);}'
// Engine exhaust: brightest at the nozzle, fading down the cone and at its silhouette, with a flicker.
const plumeVertex = 'varying vec2 vUv;varying float edge;void main(){vUv=uv;vec3 n=normalize(normalMatrix*normal);vec3 v=normalize(-(modelViewMatrix*vec4(position,1.)).xyz);edge=abs(dot(n,v));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
const plumeFragment = 'varying vec2 vUv;varying float edge;uniform float strength;uniform vec3 tint;void main(){float a=pow(vUv.y,2.4)*pow(edge,1.2)*strength;gl_FragColor=vec4(mix(tint,vec3(1.),pow(vUv.y,6.))*a,1.);}'

// Accretion disk: hot gold at the inner edge cooling to amber, spiralling inward, brighter on the side turning toward us.
const diskVertex = 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
const diskFragment = `varying vec2 p;uniform float time,inner,outer,boost;
void main(){
  float r=length(p),a=atan(p.y,p.x),t=clamp((r-inner)/(outer-inner),0.,1.);
  float swirl=a*3.+time*1.6/(.25+t)-log(r)*9.;
  float n=.55+.25*sin(swirl)+.2*sin(swirl*2.3+t*14.);
  float lum=pow(1.-t,2.)*smoothstep(0.,.05,t)*n*(1.+.6*cos(a))*boost;
  gl_FragColor=vec4(mix(vec3(1.,.46,.1),vec3(1.,.9,.66),pow(1.-t,3.))*lum*1.7,1.);
}`
// Matter falling in: points on decaying orbits that speed up as they near the horizon.
const infallVertex = `attribute vec3 seed;uniform float time,inner,outer;varying float fade;
void main(){
  float k=fract(seed.y-time*seed.z*.05),r=mix(inner*.9,outer*1.3,k*k);
  float a=seed.x+time*seed.z*2.2*pow(inner/r,1.5)*6.;
  fade=smoothstep(0.,.08,k)*(1.-k);
  vec4 mv=modelViewMatrix*vec4(cos(a)*r,sin(a)*r,(fract(seed.y*7.)-.5)*r*.06,1.);
  gl_PointSize=clamp(2600./-mv.z,1.,4.);gl_Position=projectionMatrix*mv;
}`
const infallFragment = 'varying float fade;void main(){vec2 c=gl_PointCoord-.5;gl_FragColor=vec4(vec3(1.,.78,.4)*fade*(1.-smoothstep(.2,.5,length(c))),1.);}'
// Gravitational lensing: the picture around the hole is pulled toward it, so stars smear into arcs and the shadow grows.
const HOLES = 7
const lensFragment = `uniform sampler2D tDiffuse;uniform vec3 holes[${HOLES}];uniform float aspect;varying vec2 vUv;
void main(){
  vec2 uv=vUv;
  for(int i=0;i<${HOLES};i++){
    float radius=holes[i].z;if(radius<=0.)continue;
    vec2 d=(vUv-holes[i].xy)*vec2(aspect,1.);float r=length(d);
    float bend=min(r,radius*radius*1.5/max(r,1e-4))*smoothstep(radius*10.,radius*1.5,r);uv-=d/max(r,1e-4)*bend/vec2(aspect,1.);
  }
  gl_FragColor=texture2D(tDiffuse,uv);
}`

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

// A heavy deep-space cruiser: a faceted armoured core and four engine nacelles on swept pylons, engines facing aft.
function buildShip(hull: THREE.Material, trim: THREE.Material, accent: THREE.Material) {
  const ship = new THREE.Group(), engines: [number, number, number, number][] = []
  const lathe = (profile: [number, number][], segments: number) => {
    const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments)
    g.rotateX(-Math.PI / 2); return g // lathe axis +Y becomes the nose direction -Z
  }
  const ring = (radius: number, tube: number, z: number, material: THREE.Material, squash = .78, sides = 8) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 4, sides), material); m.position.z = z; m.scale.y = squash; m.rotation.z = Math.PI / sides; ship.add(m); return m
  }
  const core = new THREE.Mesh(lathe([[0, 330], [14, 300], [34, 220], [46, 120], [50, 0], [50, -150], [44, -220], [32, -240], [0, -240]], 8), hull)
  core.rotation.z = Math.PI / 8; core.scale.y = .78; ship.add(core)
  const bridge = new THREE.Mesh(lathe([[0, 70], [14, 34], [18, -20], [12, -60], [0, -64]], 8), trim)
  bridge.scale.set(1.4, .6, 1); bridge.position.set(0, 36, -70); ship.add(bridge)
  for (const z of [-40, 70, 170]) ring(51, 3.2, z, trim)
  for (const z of [-34, 76]) ring(52, .8, z, accent)
  const mast = new THREE.Mesh(new THREE.BoxGeometry(1.6, 44, 1.6), trim); mast.position.set(0, 66, -60); ship.add(mast)
  const nacelle = lathe([[0, 92], [16, 80], [30, 50], [36, 12], [36, -60], [33, -80], [29, -85], [0, -85]], 12)
  for (const [sx, sy] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const tx = sx * 132, ty = sy * (sy > 0 ? 80 : 62), rx = sx * 30, ry = sy * 22, len = Math.hypot(tx - rx, ty - ry)
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(len, 12, 96), hull)
    pylon.position.set((tx + rx) / 2, (ty + ry) / 2, 128); pylon.rotation.z = Math.atan2(ty - ry, tx - rx); ship.add(pylon)
    const edge = new THREE.Mesh(new THREE.BoxGeometry(len, 1.2, 1.2), accent); edge.position.copy(pylon.position).setZ(86); edge.rotation.z = pylon.rotation.z; ship.add(edge)
    const pod = new THREE.Mesh(nacelle, hull); pod.position.set(tx, ty, 160); pod.scale.set(1.15, 1.15, 1); ship.add(pod)
    for (const [r, tube, z, m] of [[37, 4, 242, trim], [43, 3, 190, trim]] as const) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 4, 12), m); band.position.set(tx, ty, z); band.rotation.z = Math.PI / 12; ship.add(band)
    }
    engines.push([tx, ty, 245, 31])
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(30, 36, 20, 8), trim); hub.rotation.x = Math.PI / 2; hub.position.z = 242; hub.scale.z = .78; ship.add(hub)
  engines.push([0, 0, 253, 20])
  return { ship, engines }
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
  const tints = [38, 215, 28].map(h => nebulaTexture(rand, h))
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
  const hull = new THREE.MeshStandardMaterial({ color: 0x3b3e45, map: panelTexture, metalness: .85, roughness: .46 })
  const trim = new THREE.MeshStandardMaterial({ color: 0x262b33, metalness: .85, roughness: .35 })
  const accent = new THREE.MeshBasicMaterial({ color: 0xf0c060 })
  const { ship, engines } = buildShip(hull, trim, accent); ship.scale.setScalar(.62); scene.add(ship)

  // Engines: hot rings at the stern and pods, each trailing a flickering cone of exhaust.
  const plumeMaterial = new THREE.ShaderMaterial({ vertexShader: plumeVertex, fragmentShader: plumeFragment, uniforms: { strength: { value: 1 }, tint: { value: new THREE.Color(0x52c8ff) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
  const nozzleMaterial = new THREE.MeshBasicMaterial({ color: 0xcdeeff })
  const glowTexture = softDot(64, [[0, '#e8fbff'], [.15, '#9fe4ff99'], [.45, '#3fb6ff22'], [1, '#3fb6ff00']])
  const plumes: THREE.Mesh[] = [], glows: THREE.Sprite[] = []
  for (const [x, y, z, r] of engines) {
    const len = r * 9
    const nozzle = new THREE.Mesh(new THREE.CircleGeometry(r * .95, 24), nozzleMaterial); nozzle.position.set(x, y, z + .5); ship.add(nozzle)
    const cone = new THREE.CylinderGeometry(r * .9, r * .15, len, 24, 1, true); cone.translate(0, -len / 2, 0); cone.rotateX(-Math.PI / 2)
    const plume = new THREE.Mesh(cone, plumeMaterial); plume.position.set(x, y, z); ship.add(plume); plumes.push(plume)
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
    glow.scale.setScalar(r * 2.6); glow.position.set(x, y, z + 6); ship.add(glow); glows.push(glow)
  }
  // Navigation lights: wingtips and nose, blinking slowly.
  const navs: [THREE.Sprite, number][] = []
  for (const [x, y, z, color, phase] of [[-132, 124, 150, 0xff6a5c, 0], [132, 124, 150, 0x66ffc2, 0], [0, 90, -60, 0xffd27a, .5]] as const) {
    const nav = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
    nav.scale.setScalar(22); nav.position.set(x, y, z); ship.add(nav); navs.push([nav, phase])
  }

  // Black holes, far away and scattered: horizon, accretion disk, lensed halo, photon ring, infalling matter.
  // One sits in every shot (placed per chapter); a few smaller ones hang at fixed points in the sky.
  const HOLE_R = 300, HOLE_DISTANCE = 5200
  const warm = new THREE.DirectionalLight(0xffb45a, 1.1); warm.position.set(.6, .5, -.6).multiplyScalar(800); scene.add(warm)
  const diskMaterial = (inner: number, outer: number, boost: number) => new THREE.ShaderMaterial({ vertexShader: diskVertex, fragmentShader: diskFragment, uniforms: { time: { value: 0 }, inner: { value: inner }, outer: { value: outer }, boost: { value: boost } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
  const horizonGeometry = new THREE.SphereGeometry(HOLE_R, 40, 20), horizonMaterial = new THREE.MeshBasicMaterial({ color: 0 })
  const diskGeometry = new THREE.RingGeometry(HOLE_R * 1.5, HOLE_R * 5.5, 128, 1), diskShader = diskMaterial(HOLE_R * 1.5, HOLE_R * 5.5, 1)
  const haloGeometry = new THREE.RingGeometry(HOLE_R * 1.06, HOLE_R * 2.3, 128, 1), haloShader = diskMaterial(HOLE_R * 1.06, HOLE_R * 2.3, .5)
  const photonGeometry = new THREE.RingGeometry(HOLE_R, HOLE_R * 1.05, 128, 1), photonMaterial = new THREE.MeshBasicMaterial({ color: 0xffe2a8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  const infallCount = phone ? 300 : 700, infall = new Float32Array(infallCount * 3)
  for (let i = 0; i < infallCount; i++) infall.set([rand() * Math.PI * 2, rand(), .4 + rand()], i * 3)
  const infallGeometry = new THREE.BufferGeometry(); infallGeometry.setAttribute('seed', new THREE.BufferAttribute(infall, 3)); infallGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(infallCount * 3), 3))
  const infallMaterial = new THREE.ShaderMaterial({ vertexShader: infallVertex, fragmentShader: infallFragment, uniforms: { time: { value: 0 }, inner: { value: HOLE_R * 1.1 }, outer: { value: HOLE_R * 6 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  // [world direction x, y, z (main hole: unused), size, disk tilt]
  const HOLE_SPECS: number[][] = [[0, 0, 0, .4, .2], [-.796, -.027, -.604, .16, .5], [-.884, -.338, -.322, .12, -.3], [.782, -.391, -.485, .2, .35], [-.411, -.595, -.691, .1, .9], [-.495, .207, -.844, .17, -.15], [-.785, -.406, -.467, .08, .6]]
  const holes = HOLE_SPECS.map(([x, y, z, size, tilt], i) => {
    const group = new THREE.Group(); group.scale.setScalar(size); scene.add(group)
    group.add(new THREE.Mesh(horizonGeometry, horizonMaterial))
    const disk = new THREE.Mesh(diskGeometry, diskShader); disk.rotation.set(-Math.PI / 2 + tilt, 0, .12 + i * .7); group.add(disk)
    if (!phone || i < 4) { const points = new THREE.Points(infallGeometry, infallMaterial); points.frustumCulled = false; disk.add(points) }
    const halo = new THREE.Mesh(haloGeometry, haloShader), photon = new THREE.Mesh(photonGeometry, photonMaterial); group.add(halo, photon)
    return { group, faces: [halo, photon], direction: new THREE.Vector3(x, y, z) }
  })
  const diskMaterials = [diskShader, haloShader]

  const composer = new EffectComposer(renderer)
  composer.addPass(new RenderPass(scene, camera))
  const lens = new ShaderPass({ uniforms: { tDiffuse: { value: null }, holes: { value: Array.from({ length: HOLES }, () => new THREE.Vector3()) }, aspect: { value: 1 } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: lensFragment })
  composer.addPass(lens)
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
  // [camera x, y, z, look x, y, z, frame shift x, y, black hole screen x, y (0-1), black hole size]
  // The main hole is so far away it moves with the sky, so each shot simply says where on screen it hangs
  // and how big; it is largest, though still distant, at the end of the voyage.
  const SHOTS: number[][] = [
    [380, 190, 720, -170, -60, -160, -.16, .12, .76, .27, .34],
    [300, 240, 1700, -160, -120, -200, -.3, .3, .86, .26, .34],
    [-380, 150, 1500, 160, -100, -200, .3, .3, .14, .24, .34],
    [0, 460, 1900, 0, -220, -300, 0, .34, .84, .2, .3],
    [120, 120, 3000, 0, 0, -400, 0, .3, .5, .18, .28],
    [420, -160, 1400, -160, 120, -200, -.3, .3, .16, .22, .36],
    [0, 80, 2400, 0, 30, -700, 0, .26, .5, .3, .45],
  ]
  // Each region of space has its own nebula colour.
  const REGIONS = [0xffd890, 0x9fc4ff, 0xffc878, 0x8fb0ff, 0x6f87b8, 0xffb868, 0xffd8a0].map(c => new THREE.Color(c))
  const projected = new THREE.Vector3(), look = new THREE.Vector3(), shot = new Array(11).fill(0), region = new THREE.Color()
  let target = 0, progress = 0, velocity = 0, surge = 0, travel = 0, hold = false, pointerX = 0, pointerY = 0, leanX = 0, leanY = 0
  const blend = (p: number) => {
    const i = Math.max(0, Math.min(SHOTS.length - 1, Math.floor(p))), j = Math.min(SHOTS.length - 1, i + 1), f = p - i, e = f * f * (3 - 2 * f)
    for (let k = 0; k < 11; k++) shot[k] = SHOTS[i][k] + (SHOTS[j][k] - SHOTS[i][k]) * e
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
    plumeMaterial.uniforms.strength.value = (.6 + surge * .6) * flicker
    for (const glow of glows) glow.material.opacity = flicker
    for (const [nav, phase] of navs) nav.material.opacity = quiet ? 1 : .25 + .75 * Math.max(0, Math.sin((t * .9 + phase) * Math.PI * 2)) ** 8
    for (const m of diskMaterials) m.uniforms.time.value = t
    infallMaterial.uniforms.time.value = t
    camera.updateMatrixWorld()
    const anchorX = portrait ? .5 + (shot[8] - .5) * .55 : shot[8], anchorY = portrait ? shot[9] * .7 : shot[9]
    holes[0].direction.set(anchorX * 2 - 1, 1 - anchorY * 2, .5).unproject(camera).sub(camera.position).normalize()
    holes[0].group.scale.setScalar(shot[10])
    const angular = HOLE_R / (HOLE_DISTANCE * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * .5
    holes.forEach(({ group, faces, direction }, i) => {
      group.position.copy(camera.position).addScaledVector(direction, HOLE_DISTANCE)
      for (const face of faces) face.quaternion.copy(camera.quaternion)
      projected.copy(group.position).project(camera)
      const onScreen = projected.z < 1 && Math.abs(projected.x) < 1.3 && Math.abs(projected.y) < 1.3
      lens.uniforms.holes.value[i].set(projected.x * .5 + .5, projected.y * .5 + .5, onScreen ? angular * group.scale.x : 0)
    })
    lens.uniforms.aspect.value = width / height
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
