import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'

/** Galaxy hero: a procedurally greebled mothership drifting under a hard, backlit haze. */
export interface MothershipController { setVisible(visible: boolean): void; setReduced(reduced: boolean): void; destroy(): void }

// Deterministic randomness keeps the silhouette identical on every visit.
function random(seed: number) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 } }

const SUN = new THREE.Vector3(.55, .42, -.72).normalize()

const skyVertex = 'varying vec3 dir; void main(){dir=normalize((modelMatrix*vec4(position,1.)).xyz-cameraPosition);gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}'
const skyFragment = `
varying vec3 dir;
uniform vec3 sun;
void main(){
  float d=max(0.,dot(normalize(dir),sun));
  vec3 deep=vec3(.004,.010,.022),mid=vec3(.07,.18,.32),haze=vec3(.70,.86,1.);
  vec3 c=mix(deep,mid,pow(d,4.));
  c=mix(c,haze,pow(d,14.));
  c+=vec3(1.,.98,.95)*pow(d,120.)*3.;
  c+=vec3(.05,.09,.14)*(1.-abs(dir.y))*.6;
  gl_FragColor=vec4(c,1.);
}`
// A cone of light that is brightest at its source and fades with distance and at its rim.
const beamVertex = 'varying vec2 vUv;varying float edge;void main(){vUv=uv;vec3 n=normalize(normalMatrix*normal);vec3 v=normalize(-(modelViewMatrix*vec4(position,1.)).xyz);edge=abs(dot(n,v));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
const beamFragment = 'varying vec2 vUv;varying float edge;uniform float strength;void main(){float a=pow(vUv.y,2.2)*pow(edge,1.6)*strength;gl_FragColor=vec4(vec3(.72,.86,1.)*a,a);}'

export function createMothership(canvas: HTMLCanvasElement, reduced: boolean): MothershipController {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1
  const scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(0x122236, .0012)
  const camera = new THREE.PerspectiveCamera(48, 1, 1, 6000)
  const rand = random(7)

  const sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 16), new THREE.ShaderMaterial({ vertexShader: skyVertex, fragmentShader: skyFragment, uniforms: { sun: { value: SUN } }, side: THREE.BackSide, depthWrite: false, fog: false }))
  scene.add(sky)

  // Hard backlight from the haze: faces turned to it catch the arc of light, the rest stays near black.
  const key = new THREE.DirectionalLight(0xe6f2ff, 8); key.position.copy(SUN).multiplyScalar(600)
  const rim = new THREE.DirectionalLight(0x9fc8ff, 2.4); rim.position.set(1, .25, -.3).multiplyScalar(500); scene.add(rim)
  scene.add(new THREE.HemisphereLight(0x2a4566, 0x16263a, .42))

  const ship = new THREE.Group(); scene.add(ship)
  // The light rides with the ship, so its shadows (the hull shading its own underside) are baked once.
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = 1.2
  Object.assign(key.shadow.camera, { left: -480, right: 480, top: 480, bottom: -480, near: 10, far: 1400 })
  ship.add(key, key.target)
  const hullMaterial = new THREE.MeshStandardMaterial({ color: 0x343a43, metalness: .55, roughness: .5 })
  const darkMaterial = new THREE.MeshStandardMaterial({ color: 0x15191f, metalness: .4, roughness: .7 })
  const boxes: THREE.Matrix4[] = [], dark: THREE.Matrix4[] = []
  const tint: THREE.Color[] = []
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, list = boxes) => {
    list.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(w, h, d)))
    if (list === boxes) tint.push(new THREE.Color().setHSL(.6, .08, .07 + rand() * .11))
  }
  const lights: number[] = [], lightColors: number[] = []
  const light = (x: number, y: number, z: number, warm = rand() < .35) => {
    lights.push(x, y, z)
    const c = warm ? new THREE.Color(1, .72, .38) : new THREE.Color(.75, .88, 1)
    lightColors.push(c.r, c.g, c.b)
  }
  // Scatter panels, vents and lights over one face of a slab (y = underside or z = front).
  const greeble = (x0: number, x1: number, y: number, z0: number, z1: number, count: number, face: 'under' | 'front') => {
    for (let i = 0; i < count; i++) {
      const x = x0 + rand() * (x1 - x0), z = z0 + rand() * (z1 - z0), w = 2 + rand() * rand() * 26, d = 2 + rand() * rand() * 22, h = .6 + rand() * rand() * 7
      if (face === 'under') box(x, y - h / 2, z, w, h, d, rand() < .3 ? dark : boxes)
      else box(x, z, y + h / 2, w, d, h, rand() < .3 ? dark : boxes)
      if (rand() < .2) face === 'under' ? light(x + (rand() - .5) * w, y - h - .3, z + (rand() - .5) * d) : light(x + (rand() - .5) * w, z + (rand() - .5) * d, y + h + .3)
    }
  }

  // Stepped main hull, widest at the top, so the underside reads as terraces from below.
  const decks = [
    { x0: -330, x1: 250, y: 0, h: 70, z0: -170, z1: 60 },
    { x0: -300, x1: 210, y: -60, h: 50, z0: -150, z1: 40 },
    { x0: -250, x1: 150, y: -105, h: 40, z0: -120, z1: 20 },
    { x0: -180, x1: 80, y: -140, h: 30, z0: -90, z1: 0 },
  ]
  for (const d of decks) {
    box((d.x0 + d.x1) / 2, d.y - d.h / 2 + 35, (d.z0 + d.z1) / 2, d.x1 - d.x0, d.h, d.z1 - d.z0)
    const bottom = d.y - d.h + 35
    greeble(d.x0 + 6, d.x1 - 6, bottom, d.z0 + 6, d.z1 - 6, 360, 'under')
    greeble(d.x0 + 6, d.x1 - 6, d.z1, bottom + 4, d.y + 31, 220, 'front')
    // Ribbed trim along the front edge.
    for (let x = d.x0; x < d.x1; x += 5 + rand() * 6) box(x, bottom + 2, d.z1 + 1.5, 2.2, 4, 3, dark)
  }
  // Starboard end faces catch the light: break them up with plates and ribs.
  for (const d of decks) for (let i = 0; i < 90; i++) {
    const y = d.y - d.h + 35 + rand() * d.h, z = d.z0 + rand() * (d.z1 - d.z0), depth = 1 + rand() * rand() * 10
    box(d.x1 + depth / 2, y, z, depth, 1 + rand() * 12, 2 + rand() * 30, rand() < .3 ? dark : boxes)
  }
  // Vertical pipe bundles on the front faces.
  const pipeGeometry = new THREE.CylinderGeometry(1, 1, 1, 10)
  const pipes: THREE.Matrix4[] = []
  const bundle = (x: number, yTop: number, yBottom: number, z: number, n: number) => {
    for (let i = 0; i < n; i++) pipes.push(new THREE.Matrix4().compose(new THREE.Vector3(x + i * 4.6, (yTop + yBottom) / 2, z + 2.4 + (i % 2)), new THREE.Quaternion(), new THREE.Vector3(1.9, yTop - yBottom, 1.9)))
  }
  bundle(-60, 34, -70, 60, 10); bundle(-20, -40, -128, 40, 7); bundle(120, 20, -50, 60, 6); bundle(-210, -10, -100, 40, 5)

  // Two giant drums on the dorsal side, their open faces turned toward us.
  const drumMaterial = new THREE.MeshStandardMaterial({ color: 0x2b3038, metalness: .6, roughness: .45, side: THREE.DoubleSide })
  const drums = new THREE.Group(); ship.add(drums)
  for (const [x, r] of [[-190, 112], [95, 120]] as const) {
    const drum = new THREE.Group(); drum.position.set(x, 120, -40)
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 150, 72, 1, true), drumMaterial); shell.rotation.x = Math.PI / 2; drum.add(shell)
    const cap = new THREE.Mesh(new THREE.CircleGeometry(r * .985, 72), darkMaterial); cap.position.z = 40; drum.add(cap)
    for (let i = 0; i < 6; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r + 1.5, 2.2 + (i % 2) * 1.5, 6, 96), hullMaterial); ring.position.z = 75 - i * 24; drum.add(ring)
    }
    const inner = new THREE.Mesh(new THREE.TorusGeometry(r * .82, 3, 6, 96), hullMaterial); inner.position.z = 40.5; drum.add(inner)
    for (let a = 0; a < Math.PI * 2; a += .045) {
      const c = Math.cos(a), s = Math.sin(a), len = 6 + rand() * 18
      box(x + c * (r + 3), s * (r + 3) + 120, 35 - rand() * 150, 3 + rand() * 4, 3 + rand() * 4, len)
      if (rand() < .4) light(x + c * (r + 6), s * (r + 6) + 120, 35 - rand() * 60)
    }
    drums.add(drum)
  }
  // Dorsal superstructure and antenna masts, silhouetted against the haze.
  for (let i = 0; i < 70; i++) {
    const x = -90 + (rand() - .5) * 120, z = -60 + (rand() - .5) * 140, h = 10 + rand() * rand() * 90
    box(x, 35 + h / 2, z, 4 + rand() * 22, h, 4 + rand() * 22)
    if (rand() < .6) light(x, 35 + h + 1, z)
  }
  for (let i = 0; i < 16; i++) {
    const x = -130 + rand() * 90, z = -120 + rand() * 120, h = 60 + rand() * 120
    box(x, 35 + h / 2, z, 1.4, h, 1.4, dark)
    for (let k = 0; k < 4; k++) box(x, 35 + h * (.45 + k * .13), z, 6 + rand() * 18, .8, .8, dark)
  }
  // Starboard docking arms reaching into the light.
  for (const [y, len] of [[-20, 140], [-80, 110], [10, 90]] as const) {
    box(250 + len / 2, y, -50, len, 8, 26)
    greeble(252, 250 + len, y - 4, -62, -38, 40, 'under')
    for (let k = 0; k < 8; k++) box(250 + rand() * len, y + 4 + rand() * 18, -50 + (rand() - .5) * 20, 2 + rand() * 6, 4 + rand() * 30, 2 + rand() * 6)
  }

  // Service cables sagging from the starboard arms.
  const cableMaterial = new THREE.MeshStandardMaterial({ color: 0x111418, metalness: .3, roughness: .8 })
  for (let i = 0; i < 9; i++) {
    const x0 = 230 + rand() * 120, y0 = -70 + rand() * 80, z0 = -50 + (rand() - .5) * 40, x1 = x0 + 40 + rand() * 120, sag = 30 + rand() * 70
    const curve = new THREE.CatmullRomCurve3([0, .25, .5, .75, 1].map(t => new THREE.Vector3(x0 + (x1 - x0) * t, y0 - Math.sin(t * Math.PI) * sag, z0 + t * 20)))
    ship.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, .5 + rand() * .7, 5), cableMaterial))
  }
  const addInstanced = (geometry: THREE.BufferGeometry, material: THREE.Material, list: THREE.Matrix4[], colors?: THREE.Color[]) => {
    const mesh = new THREE.InstancedMesh(geometry, material, list.length)
    list.forEach((m, i) => { mesh.setMatrixAt(i, m); if (colors) mesh.setColorAt(i, colors[i]) })
    mesh.castShadow = mesh.receiveShadow = true; ship.add(mesh); return mesh
  }
  const unit = new THREE.BoxGeometry(1, 1, 1)
  ship.traverse(o => { if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true })
  addInstanced(unit, new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: .55, roughness: .5 }), boxes, tint)
  addInstanced(unit, darkMaterial, dark)
  addInstanced(pipeGeometry, hullMaterial, pipes)

  // Running lights: soft sprites that the bloom pass turns into sparkles.
  const dot = document.createElement('canvas'); dot.width = dot.height = 64
  const g = dot.getContext('2d')!, grad = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  grad.addColorStop(0, '#fff'); grad.addColorStop(.18, '#ffffffcc'); grad.addColorStop(.5, '#ffffff22'); grad.addColorStop(1, '#fff0')
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64)
  const dotTexture = new THREE.CanvasTexture(dot)
  const lightGeometry = new THREE.BufferGeometry()
  lightGeometry.setAttribute('position', new THREE.Float32BufferAttribute(lights, 3)); lightGeometry.setAttribute('color', new THREE.Float32BufferAttribute(lightColors, 3))
  const lightMaterial = new THREE.PointsMaterial({ size: 5, map: dotTexture, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })
  ship.add(new THREE.Points(lightGeometry, lightMaterial))

  // Searchlight beams falling from the drums and hull.
  const beamMaterial = new THREE.ShaderMaterial({ vertexShader: beamVertex, fragmentShader: beamFragment, uniforms: { strength: { value: .6 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })
  const beams: THREE.Mesh[] = []
  for (const [x, y, z, rx, rz] of [[-150, 30, 40, -.5, -.4], [130, 40, 40, -.35, .5], [-40, -110, 20, -.9, .1]] as const) {
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.5, 26, 260, 32, 1, true), beamMaterial)
    beam.geometry.translate(0, -130, 0); beam.position.set(x, y, z); beam.rotation.set(rx, 0, rz); ship.add(beam); beams.push(beam)
  }

  // Escort craft: little greebled hulls with their own lights, crossing slowly.
  const escorts: { group: THREE.Group; speed: number; phase: number }[] = []
  for (let i = 0; i < 7; i++) {
    const craft = new THREE.Group(), s = 1.2 + rand() * 2.6
    const body = new THREE.Mesh(unit, hullMaterial); body.scale.set(8 * s, 2.2 * s, 4 * s); craft.add(body)
    const wing = new THREE.Mesh(unit, darkMaterial); wing.scale.set(3 * s, .8 * s, 10 * s); wing.position.x = -2 * s; craft.add(wing)
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture, color: i === 0 ? 0xffc46b : 0xbfe0ff, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))
    glow.scale.setScalar((i === 0 ? 14 : 7) * s); glow.position.x = -4.5 * s; craft.add(glow)
    craft.position.set(120 + rand() * 260, -260 + rand() * 200, 60 + rand() * 160)
    scene.add(craft); escorts.push({ group: craft, speed: 2 + rand() * 4, phase: rand() * 9 })
  }

  // Dust in the light, close to the lens.
  const dustCount = 900, dust = new Float32Array(dustCount * 3)
  for (let i = 0; i < dustCount; i++) { dust[i * 3] = (rand() - .5) * 900; dust[i * 3 + 1] = (rand() - .5) * 700; dust[i * 3 + 2] = 120 + rand() * 300 }
  const dustGeometry = new THREE.BufferGeometry(); dustGeometry.setAttribute('position', new THREE.BufferAttribute(dust, 3))
  const dustMaterial = new THREE.PointsMaterial({ size: 1.6, map: dotTexture, color: 0x9cc4e8, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })
  const dustPoints = new THREE.Points(dustGeometry, dustMaterial); scene.add(dustPoints)

  const composer = new EffectComposer(renderer)
  composer.addPass(new RenderPass(scene, camera))
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), .7, .5, .82); composer.addPass(bloom)
  // Lens falloff: the shadowed port side softens into a hazy blur, like a shallow-focus film frame.
  const soften = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, texel: { value: new THREE.Vector2() } },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D tDiffuse;uniform vec2 texel;varying vec2 vUv;
      void main(){
        float w=smoothstep(.62,0.,vUv.x)*(.55+.45*smoothstep(.9,.2,vUv.y));
        vec3 c=texture2D(tDiffuse,vUv).rgb;
        if(w>.01){
          vec3 sum=c;float r=w*11.;
          for(int i=0;i<12;i++){float a=float(i)*2.39996;vec2 o=vec2(cos(a),sin(a))*r*sqrt(float(i+1)/12.)*texel;sum+=texture2D(tDiffuse,vUv+o).rgb;}
          c=mix(c,sum/13.,clamp(w*1.4,0.,1.));
          c=mix(c,vec3(.07,.12,.19),w*.22);
        }
        gl_FragColor=vec4(c,1.);
      }`,
  })
  composer.addPass(soften)
  composer.addPass(new OutputPass())

  let width = 1, height = 1, visible = true, quiet = reduced, frame = 0, previous = 0, elapsed = 0, disposed = false
  function resize() {
    width = canvas.clientWidth || innerWidth; height = canvas.clientHeight || innerHeight
    const dpr = Math.min(devicePixelRatio || 1, width < 700 ? 1.5 : 1.25)
    renderer.setPixelRatio(dpr); renderer.setSize(width, height, false); composer.setPixelRatio(dpr); composer.setSize(width, height)
    bloom.resolution.set(width / 2, height / 2); soften.uniforms.texel.value.set(1 / width, 1 / height)
    camera.aspect = width / height
    // Portrait screens see the ship from further below so both drums stay in frame.
    const portrait = width < height
    camera.fov = portrait ? 70 : 50
    camera.position.set(portrait ? -20 : 20, portrait ? -260 : -230, portrait ? 380 : 330)
    camera.lookAt(portrait ? -60 : -30, portrait ? 110 : 30, -60)
    camera.updateProjectionMatrix()
  }
  function paint() {
    const t = quiet ? 0 : elapsed
    ship.position.set(Math.sin(t * .05) * 8, Math.sin(t * .11) * 4, 0)
    ship.rotation.set(Math.sin(t * .07) * .012, -.18 + Math.sin(t * .045) * .02, Math.sin(t * .06) * .01)
    for (const e of escorts) { e.group.position.x -= quiet ? 0 : e.speed * .033; if (e.group.position.x < -520) e.group.position.x = 520; e.group.position.y += Math.sin(t * .4 + e.phase) * .02 }
    dustPoints.position.y = (t * 2.2) % 40 - 20; dustPoints.rotation.z = t * .002
    beamMaterial.uniforms.strength.value = .55 + Math.sin(t * .9) * .05
    composer.render()
    document.documentElement.dataset.skyReady = 'true'
  }
  function tick(now: number) {
    frame = 0; if (disposed || !visible || quiet || document.hidden) return
    if (now - previous < 1000 / 30) { frame = requestAnimationFrame(tick); return }
    elapsed += Math.min(.08, (now - previous) / 1000); previous = now
    paint(); frame = requestAnimationFrame(tick)
  }
  function schedule() { if (frame) cancelAnimationFrame(frame); frame = 0; previous = performance.now(); if (visible && !quiet && !document.hidden) frame = requestAnimationFrame(tick) }
  const onResize = () => { resize(); paint() }
  window.addEventListener('resize', onResize); document.addEventListener('visibilitychange', schedule)
  renderer.shadowMap.needsUpdate = true; resize(); paint(); schedule()
  return {
    setVisible(next) { visible = next; schedule() },
    setReduced(next) { quiet = next; paint(); schedule() },
    destroy() {
      disposed = true; if (frame) cancelAnimationFrame(frame)
      window.removeEventListener('resize', onResize); document.removeEventListener('visibilitychange', schedule)
      scene.traverse(o => { if (o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.Sprite) { o.geometry?.dispose(); (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose()) } })
      dotTexture.dispose(); composer.dispose(); renderer.dispose()
    },
  }
}
