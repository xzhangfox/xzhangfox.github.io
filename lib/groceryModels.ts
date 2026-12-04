import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const C = { cream: '#eee0bc', red: '#a93624', teal: '#174c48', ink: '#3c352a', metal: '#b9ac8b', paper: '#c9a16c' }
let atlas: THREE.Texture | undefined
let atlasReady = false
const pendingMaps = new Set<THREE.Texture>()
function printMap(index: number) {
  if (!atlas) {
    atlas = new THREE.TextureLoader().load('/cinema/grocery-materials.webp', () => { atlasReady = true; pendingMaps.forEach(map => { map.needsUpdate = true }); pendingMaps.clear() })
    // WebGL immutable texture storage keeps its first allocation dimensions.
    // A small placeholder would prevent the final atlas uploading correctly.
    const placeholder = document.createElement('canvas'); placeholder.width = 1448; placeholder.height = 1086
    const ctx = placeholder.getContext('2d')!
    ;['#b7432a','#b7432a','#e8d5aa','#e8d5aa','#c8994d','#e8d5aa','#24544a','#cc9b47','#e8d5aa','#e8d5aa','#24544a','#bf985d'].forEach((color, cell) => { ctx.fillStyle = color; ctx.fillRect(cell % 4 * 362, Math.floor(cell / 4) * 362, 362, 362) })
    atlas.image = placeholder; atlas.needsUpdate = true
  }
  const map = atlas.clone()
  map.colorSpace = THREE.SRGBColorSpace; map.minFilter = THREE.LinearFilter; map.generateMipmaps = false
  // Two pixels of inset prevent the adjacent printed panels bleeding into the UVs.
  map.repeat.set((1 - 4 / 362) / 4, (1 - 4 / 362) / 3)
  map.offset.set((index % 4) / 4 + 2 / 1448, 1 - (Math.floor(index / 4) + 1) / 3 + 2 / 1086)
  if (!atlasReady) pendingMaps.add(map)
  map.addEventListener('dispose', () => pendingMaps.delete(map))
  return map
}
const paint = (color: THREE.ColorRepresentation, roughness = .56, metalness = .08) => {
  const enamel = color === C.cream || color === C.teal
  return new THREE.MeshPhysicalMaterial({ color: enamel ? '#ffffff' : color, map: enamel ? printMap(color === C.cream ? 9 : 10) : null, roughness: enamel ? .42 : roughness, metalness: enamel ? .12 : metalness, clearcoat: enamel ? .5 : .12, clearcoatRoughness: .28, envMapIntensity: .8 })
}
const brass = () => new THREE.MeshStandardMaterial({ color: '#b5a38b', metalness: .9, roughness: .24, envMapIntensity: 1.35 })
function mesh(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0) {
  const result = new THREE.Mesh(geometry, material)
  result.position.set(x, y, z); result.castShadow = true; result.receiveShadow = true; parent.add(result)
  return result
}
function box(parent: THREE.Object3D, w: number, h: number, d: number, color: string, x = 0, y = 0, z = 0, radius = .025) {
  return mesh(parent, new RoundedBoxGeometry(w, h, d, 2, Math.min(radius, w / 4, h / 4, d / 4)), paint(color), x, y, z)
}
function rod(parent: THREE.Object3D, a: number[], b: number[], radius = .018, color = C.metal) {
  const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b), direction = end.clone().sub(start)
  const result = mesh(parent, new THREE.CylinderGeometry(radius, radius, direction.length(), 8), paint(color, .3, .35))
  result.position.copy(start.add(end).multiplyScalar(.5)); result.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize())
  return result
}
function frontLabel(parent: THREE.Object3D, title: string, subtitle: string, color: string, w: number, h: number, y: number, z: number) {
  const index = PRODUCTS.findIndex(product => product[0] === title)
  return mesh(parent, new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: printMap(index < 0 ? 11 : index), roughness: .78, metalness: .01 }), 0, y, z)
}
function can(parent: THREE.Object3D, title: string, subtitle: string, color: string, radius = .27, h = .85) {
  const cola = title === 'COLA'
  const profile = (cola ? [[.83,-.5],[.96,-.47],[1,-.39],[1,.29],[.96,.38],[.85,.46],[.85,.49]] : [[.97,-.5],[1,-.47],[1,.46],[.97,.5]]).map(([r,y]) => new THREE.Vector2(r * radius, y * h))
  const geometry = new THREE.LatheGeometry(profile, 48), positions = geometry.getAttribute('position'), uv = geometry.getAttribute('uv')
  for (let i = 0; i < positions.count; i++) {
    const a = Math.atan2(positions.getX(i), positions.getZ(i))
    uv.setXY(i, THREE.MathUtils.clamp(a / Math.PI + .5, .005, .995), (positions.getY(i) + h / 2) / h)
  }
  mesh(parent, geometry, new THREE.MeshPhysicalMaterial({ map: printMap(title === 'COLA' ? 1 : title === 'COFFEE' ? 6 : 0), roughness: .45, metalness: .22, clearcoat: .34, clearcoatRoughness: .3 }))
  for (const side of [-1, 1]) {
    const capR = radius * (cola && side > 0 ? .86 : 1.02)
    mesh(parent, new THREE.CylinderGeometry(capR, capR, .025, 40), brass(), 0, side * h / 2)
    for (const multiplier of [.96, .81]) {
      const rim = mesh(parent, new THREE.TorusGeometry(capR * multiplier, .008, 6, 40), brass(), 0, side * (h / 2 + .015)); rim.rotation.x = Math.PI / 2
    }
  }
}
function roundShape(w: number, h: number, r: number) {
  const shape = new THREE.Shape(), x = -w / 2, y = -h / 2
  shape.moveTo(x + r, y); shape.lineTo(x + w - r, y); shape.quadraticCurveTo(x + w, y, x + w, y + r)
  shape.lineTo(x + w, y + h - r); shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  shape.lineTo(x + r, y + h); shape.quadraticCurveTo(x, y + h, x, y + h - r)
  shape.lineTo(x, y + r); shape.quadraticCurveTo(x, y, x + r, y)
  return shape
}
function trim(parent: THREE.Object3D, w: number, h: number, r: number, thickness: number, x: number, y: number, z: number) {
  const shape = roundShape(w, h, r)
  shape.holes.push(new THREE.Path(roundShape(w - thickness * 2, h - thickness * 2, r - thickness).getPoints(10).reverse()))
  return mesh(parent, new THREE.ExtrudeGeometry(shape, { depth: .022, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 2, curveSegments: 10 }), brass(), x, y, z)
}
function panelGeometry(w: number, h: number, radius: number) {
  const geometry = new THREE.ExtrudeGeometry(roundShape(w, h, radius), { depth: .085, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 2 })
  const positions = geometry.getAttribute('position'), uv = geometry.getAttribute('uv')
  for (let i = 0; i < positions.count; i++) uv.setXY(i, THREE.MathUtils.clamp(positions.getX(i) / w + .5, 0, 1), THREE.MathUtils.clamp(positions.getY(i) / h + .5, 0, 1))
  return geometry
}
function cap(parent: THREE.Object3D, radius: number, y: number, color = '#b39858') {
  const geometry = new THREE.CylinderGeometry(radius, radius, .09, 64), positions = geometry.getAttribute('position')
  for (let i = 0; i < positions.count; i++) { const a = Math.atan2(positions.getX(i), positions.getZ(i)), factor = 1 + .012 * Math.cos(a * 32); positions.setX(i, positions.getX(i) * factor); positions.setZ(i, positions.getZ(i) * factor) }
  return mesh(parent, geometry, new THREE.MeshStandardMaterial({ color, roughness: .3, metalness: .72 }), 0, y)
}
const PRODUCTS = [
  ['TOMATO', 'GARDEN SELECT', C.red], ['COLA', 'ICE COLD', C.red], ['POP CORN', 'FRESHLY POPPED', C.red],
  ['CAKE FLOUR', 'FINE & LIGHT', C.red], ['HONEY', 'GOLDEN BLOSSOM', '#94641f'], ['MILK', 'FARM FRESH', C.teal],
  ['COFFEE', 'HOUSE BLEND', C.teal], ['CEREAL', 'GOOD MORNING', '#a26a30'], ['LEMON', 'SPARKLING SODA', '#6b7d3e'],
] as const

/** Actual closed-volume meshes; labels are packaging surfaces, never billboard sprites. */
export function createGroceryProduct(index: number, height = .85) {
  const group = new THREE.Group(), [title, subtitle, color] = PRODUCTS[index % PRODUCTS.length]
  group.userData.kind = 'product'; group.userData.product = title
  if (index === 0 || index === 1 || index === 6) {
    can(group, title, subtitle, color, index === 1 ? .22 : .29, index === 1 ? .95 : .79)
    if (index === 1) {
      const tab = mesh(group, new THREE.TorusGeometry(.055, .017, 6, 16), paint(C.metal, .3, .4), 0, .497, .03); tab.rotation.x = Math.PI / 2
    }
  } else if (index === 4 || index === 8) {
    const honey = index === 4, r = honey ? .3 : .22
    const profile = (honey ? [[.82,-.4],[.98,-.36],[1,-.28],[1,.22],[.94,.32],[.77,.38],[.77,.46]] : [[.87,-.5],[1,-.45],[1,.1],[.96,.23],[.55,.4],[.43,.48],[.43,.72]]).map(([radius,y]) => new THREE.Vector2(radius * r, y))
    const liquid = mesh(group, new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(p.x * .93, p.y * .94)), 40), new THREE.MeshPhysicalMaterial({ color: honey ? '#a86013' : '#c6c883', roughness: .23, metalness: .02, clearcoat: .85 }))
    liquid.scale.y = .93
    const glass = mesh(group, new THREE.LatheGeometry(profile, 48), new THREE.MeshPhysicalMaterial({ color: honey ? '#ffe4a0' : '#bdd2a5', transparent: true, opacity: .26, roughness: .1, metalness: .05, clearcoat: 1, clearcoatRoughness: .12, envMapIntensity: 1.25, depthWrite: false })); glass.castShadow = false
    cap(group, r * (honey ? .82 : .46), honey ? .49 : .75)
    mesh(group, new THREE.CylinderGeometry(r * .92, r * .92, .045, 40), paint(honey ? '#a97124' : '#9ba978', .22), 0, honey ? -.36 : -.46)
    mesh(group, new THREE.CylinderGeometry(r * 1.013, r * 1.013, honey ? .48 : .57, 48, 1, true, -1.08, 2.16), new THREE.MeshStandardMaterial({ map: printMap(index), roughness: .82, polygonOffset: true, polygonOffsetFactor: -1 }), 0, honey ? -.01 : -.12)
  } else if (index === 2) {
    const shape = new THREE.Shape(); shape.moveTo(-.24, -.45); shape.lineTo(.24, -.45); shape.lineTo(.34, .38)
    for (let i = 0; i < 10; i++) shape.quadraticCurveTo(.34 - (i + .5) * .068, .43, .34 - (i + 1) * .068, .38)
    shape.closePath()
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: .43, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 2 })
    const positions = geometry.getAttribute('position'), uv = geometry.getAttribute('uv')
    for (let i = 0; i < positions.count; i++) uv.setXY(i, (positions.getX(i) + .35) / .7, (positions.getY(i) + .46) / .9)
    const body = mesh(group, geometry, new THREE.MeshStandardMaterial({ map: printMap(2), roughness: .85 }), 0, 0, -.215)
    body.userData.package = 'tapered-popcorn-box'
    for (let i = 0; i < 28; i++) {
      const kernel = mesh(group, new THREE.IcosahedronGeometry(.065 + (i % 4) * .009, 1), paint(i % 3 ? '#f1deaa' : '#d6af61', .86), Math.sin(i * 2.4) * (.13 + i % 3 * .045), .38 + Math.sin(i * 1.3) * .04 + i % 3 * .025, Math.cos(i * 2.4) * .15)
      kernel.scale.set(1, .8 + i % 3 * .14, .85); kernel.rotation.set(i, i * .3, i * .8)
    }
  } else {
    const milk = index === 5, w = milk ? .5 : .64, h = milk ? .77 : .94, d = milk ? .42 : .28
    const body = box(group, w, h, d, C.cream)
    body.material.dispose(); body.material = new THREE.MeshStandardMaterial({ map: printMap(9), roughness: .86 })
    frontLabel(group, title, subtitle, color, w * .94, h * .94, 0, d / 2 + .005)
    frontLabel(group, title, subtitle, color, w * .94, h * .94, 0, -d / 2 - .005).rotation.y = Math.PI
    if (milk) {
      const ridge = new THREE.Shape(); ridge.moveTo(-d / 2, 0); ridge.lineTo(0, .22); ridge.lineTo(d / 2, 0); ridge.closePath()
      const roof = mesh(group, new THREE.ExtrudeGeometry(ridge, { depth: w, bevelEnabled: false }), new THREE.MeshStandardMaterial({ map: printMap(10), roughness: .79 }), -w / 2, h / 2, 0); roof.rotation.y = Math.PI / 2
      box(group, w, .06, .03, C.cream, 0, h / 2 + .22, 0)
    } else box(group, w * .96, .02, d * .96, color, 0, h / 2 + .012)
  }
  const bounds = new THREE.Box3().setFromObject(group), size = bounds.getSize(new THREE.Vector3()), center = bounds.getCenter(new THREE.Vector3())
  group.children.forEach(child => child.position.sub(center)); group.scale.setScalar(height / size.y)
  return group
}

export function createVendingMachine() {
  const group = new THREE.Group(); group.userData.kind = 'vending-machine'
  box(group, 2.62, 3.86, 1.14, C.teal, 0, 2.04, 0, .2)
  mesh(group, panelGeometry(2.48, 3.71, .17), paint(C.cream), 0, 2.04, .56)
  box(group, 2.44, 1.0, .055, C.teal, 0, .66, .66, .08)
  trim(group, 2.52, 3.75, .2, .032, 0, 2.04, .67)
  trim(group, 2.47, .53, .14, .026, 0, 3.62, .72)
  box(group, 1.83, 2.31, .045, '#15251d', -.29, 2.21, .665, .15)
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 5; col++) {
      const product = createGroceryProduct([5, 4, 1, 0][row], .36)
      product.position.set(-.95 + col * .33, 1.34 + row * .52, .77); group.add(product)
    }
    mesh(group, new THREE.BoxGeometry(1.76, .034, .36), brass(), -.29, 1.12 + row * .52, .77)
    for (let col = 0; col < 5; col++) box(group, .18, .045, .008, '#d5bd8a', -.95 + col * .33, 1.11 + row * .52, .965, .004)
  }
  const glass = mesh(group, new THREE.PlaneGeometry(1.79, 2.25), new THREE.MeshPhysicalMaterial({ color: '#e3dcc0', transparent: true, opacity: .11, roughness: .1, metalness: .06, clearcoat: 1, clearcoatRoughness: .1, envMapIntensity: 1.45, depthWrite: false }), -.29, 2.21, .995); glass.castShadow = false
  trim(group, 1.91, 2.41, .19, .05, -.29, 2.21, 1.0)
  const lamp = mesh(group, new THREE.BoxGeometry(1.5, .022, .06), new THREE.MeshStandardMaterial({ color: '#ffce7c', emissive: '#ffad46', emissiveIntensity: 1.8, roughness: .4 }), -.29, 3.29, .8); lamp.castShadow = false
  const warm = new THREE.PointLight('#ffc477', 1.1, 2.5, 2); warm.position.set(-.29, 3.15, 1.02); group.add(warm)
  const sign = document.createElement('canvas'); sign.width = 1024; sign.height = 210
  const ink = sign.getContext('2d')!; ink.fillStyle = C.red; ink.textAlign = 'center'; ink.font = 'italic bold 156px Georgia'; ink.fillText('FLUX', 512, 161)
  ink.strokeStyle = C.red; ink.lineWidth = 8; ink.beginPath(); ink.moveTo(319, 182); ink.quadraticCurveTo(520, 205, 720, 173); ink.stroke()
  for (const x of [80, 774]) { ink.fillStyle = C.teal; ink.fillRect(x, 100, 170, 5); ink.fillRect(x, 115, 170, 3) }
  const signMap = new THREE.CanvasTexture(sign); signMap.colorSpace = THREE.SRGBColorSpace
  mesh(group, new THREE.PlaneGeometry(2.28, .43), new THREE.MeshStandardMaterial({ map: signMap, transparent: true, roughness: .75, depthWrite: false }), 0, 3.62, .76)
  const controls = box(group, .43, 2.29, .045, '#8e7357', .96, 2.21, .72, .04); controls.material.dispose(); controls.material = brass()
  trim(group, .19, .34, .035, .025, .96, 3.02, .77)
  box(group, .055, .26, .02, '#211b13', .96, 3.02, .785, .008)
  for (let i = 0; i < 4; i++) {
    const y = 2.62 - i * .31
    trim(group, .35, .235, .05, .019, .96, y, .78)
    box(group, .295, .19, .05, C.cream, .96, y, .79, .025)
    mesh(group, new THREE.SphereGeometry(.022, 10, 8), paint(C.red, .25), 1.065, y, .832)
    const text = document.createElement('canvas'); text.width = 256; text.height = 100
    const ctx = text.getContext('2d')!; ctx.fillStyle = '#382b1e'; ctx.font = 'bold 28px Georgia'; ctx.textAlign = 'center'; ctx.fillText(['TOMATO','COLA','HONEY','MILK'][i], 115, 61)
    const map = new THREE.CanvasTexture(text); map.colorSpace = THREE.SRGBColorSpace
    mesh(group, new THREE.PlaneGeometry(.27, .11), new THREE.MeshStandardMaterial({ map, transparent: true, roughness: .8 }), .943, y, .827)
  }
  const lock = mesh(group, new THREE.CylinderGeometry(.072, .072, .025, 28), brass(), .96, 1.35, .77); lock.rotation.x = Math.PI / 2
  box(group, .012, .05, .01, '#2b231b', .96, 1.35, .79, .002)
  box(group, 1.86, .58, .035, '#251f18', -.19, .64, .69, .11)
  mesh(group, new THREE.BoxGeometry(1.7, .025, .36), brass(), -.19, .39, .83)
  trim(group, 1.96, .68, .14, .045, -.19, .64, .91)
  for (let i = 0; i < 8; i++) {
    const vent = box(group, .27, .018, .012, '#172e29', 1.317, .38 + i * .055, -.17, .003); vent.rotation.y = Math.PI / 2
  }
  for (const x of [-.95, .95]) for (const z of [-.33, .33]) box(group, .23, .13, .23, '#4d4538', x, .065, z, .028)
  return group
}

export function createShoppingCarrier(index: number) {
  const group = new THREE.Group(); group.userData.kind = index % 2 ? 'shopping-cart' : 'shopping-bag'
  if (index % 2 === 0) {
    const paper = new THREE.MeshStandardMaterial({ map: printMap(11), roughness: .88, side: THREE.DoubleSide })
    const open = new THREE.MeshStandardMaterial({ transparent: true, opacity: 0, depthWrite: false })
    const geometry = new THREE.BoxGeometry(.6, .69, .34, 6, 8, 3), positions = geometry.getAttribute('position')
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i), fold = Math.sin(x * 39 + y * 21 + z * 13)
      positions.setXYZ(i, x + .007 * fold, y + (y > .3 ? .008 * Math.sin(x * 70 + z * 30) : 0), z + .006 * Math.sin(y * 35 + x * 17))
    }
    geometry.computeVertexNormals()
    const bag = new THREE.Mesh(geometry, [paper, paper, open, paper, paper, paper]); bag.position.y = -.02; bag.castShadow = true; bag.receiveShadow = true; group.add(bag)
    for (const z of [-.11, .11]) {
      const path = new THREE.CatmullRomCurve3([new THREE.Vector3(-.19, .31, z), new THREE.Vector3(-.17, .57, z), new THREE.Vector3(.17, .57, z), new THREE.Vector3(.19, .31, z)])
      mesh(group, new THREE.TubeGeometry(path, 16, .021, 6, false), paint('#6c5434'))
    }
    const bread = mesh(group, new THREE.CapsuleGeometry(.078, .4, 6, 14), paint('#bd853e', .88), .06, .49, -.015); bread.rotation.z = -.24
    for (let i = 0; i < 9; i++) {
      const leaf = mesh(group, new THREE.IcosahedronGeometry(.08 + i % 3 * .012, 1), paint(i % 2 ? '#5e793a' : '#738448', .86), -.13 + Math.sin(i * 2.4) * .08, .37 + i % 3 * .03, .02 + Math.cos(i * 2.4) * .065)
      leaf.scale.set(1.3, .5, 1); leaf.rotation.set(i * .4, i, i * .7)
    }
    mesh(group, new THREE.SphereGeometry(.07, 14, 10), paint('#b84427', .45), .16, .345, .075)
  } else {
    for (const x of [-.26, .26]) {
      rod(group, [x, -.32, -.3], [x, .22, .22], .025)
      rod(group, [x, .22, .22], [x, .53, .35], .025)
      rod(group, [x, -.32, -.3], [x, -.32, .37], .025)
      for (const z of [-.29, .3]) {
        const wheel = mesh(group, new THREE.CylinderGeometry(.09, .09, .05, 14), paint('#343b34'), x, -.4, z); wheel.rotation.z = Math.PI / 2
      }
    }
    rod(group, [-.29, .53, .35], [.29, .53, .35], .046, C.red)
    const wires: THREE.BufferGeometry[] = [], add = (a: number[], b: number[]) => {
      const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b), direction = end.clone().sub(start)
      const geometry = new THREE.CylinderGeometry(.009, .009, direction.length(), 6)
      geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize())); geometry.translate(...start.add(end).multiplyScalar(.5).toArray() as [number, number, number]); wires.push(geometry)
    }
    for (let i = 0; i <= 8; i++) {
      const x = -.32 + i * .08
      add([x, .03, -.34], [x, .4, -.4]); add([x, .03, .26], [x, .4, .3]); add([x, .03, -.34], [x, .03, .26])
    }
    for (let i = 0; i <= 5; i++) {
      const y = .03 + i * .074, front = -.34 - i * .012, back = .26 + i * .008
      add([-.32, y, front], [.32, y, front]); add([-.32, y, back], [.32, y, back]); add([-.32, y, front], [-.32, y, back]); add([.32, y, front], [.32, y, back])
    }
    const combined = mergeGeometries(wires); wires.forEach(wire => wire.dispose())
    mesh(group, combined, new THREE.MeshStandardMaterial({ color: '#bab5a2', roughness: .24, metalness: .85, envMapIntensity: 1.1 }))
    const tin = createGroceryProduct(0, .28); tin.position.set(.06, .17, -.02); group.add(tin)
  }
  return group
}

export function createReceipt(item: { image: string; title?: string; tech?: string[] }) {
  const group = new THREE.Group(); group.userData.kind = 'receipt'
  const w = 2.05, h = 3.9, shape = new THREE.Shape()
  shape.moveTo(-w / 2, h / 2); shape.lineTo(w / 2, h / 2); shape.lineTo(w / 2, -h / 2)
  for (let i = 0; i < 24; i++) shape.lineTo(w / 2 - (i + 1) * w / 24, -h / 2 + (i % 2 ? 0 : .045))
  shape.closePath()
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: .014, bevelEnabled: false }), pos = geometry.getAttribute('position'), uv = geometry.getAttribute('uv')
  for (let i = 0; i < pos.count; i++) { uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + h / 2) / h); pos.setZ(i, pos.getZ(i) + .055 * Math.pow((h / 2 - pos.getY(i)) / h, 3)) }
  geometry.computeVertexNormals()
  const canvas = document.createElement('canvas'); canvas.width = 768; canvas.height = 1460
  const ctx = canvas.getContext('2d')!, texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace
  const print = (image?: HTMLImageElement) => {
    ctx.fillStyle = '#f6edd7'; ctx.fillRect(0, 0, 768, 1460); ctx.fillStyle = C.ink; ctx.textAlign = 'center'
    ctx.font = 'bold 51px monospace'; ctx.fillText('FLUX', 384, 110); ctx.font = '23px monospace'; ctx.fillText('THE GENERAL STORE', 384, 155); ctx.font = '18px monospace'; ctx.fillText('A LITTLE SOMETHING I BUILT', 384, 199)
    ctx.strokeStyle = '#8d7963'; ctx.setLineDash([9, 9]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(57, 235); ctx.lineTo(711, 235); ctx.stroke()
    ctx.font = '19px monospace'; ctx.textAlign = 'left'; ctx.fillText('QTY   PROJECT', 65, 285)
    ctx.font = 'bold 33px monospace'; const title = item.title || 'SELECTED PROJECT', words = title.split(' '); let line = '', y = 345
    for (const word of words) { const next = line ? line + ' ' + word : word; if (ctx.measureText(next).width > 630) { ctx.fillText(line, 65, y); y += 42; line = word } else line = next }
    ctx.fillText(line, 65, y)
    if (image) { ctx.save(); ctx.filter = 'saturate(.35) sepia(.2)'; ctx.drawImage(image, 64, 435, 640, 365); ctx.restore() }
    else { ctx.fillStyle = '#e6d7b9'; ctx.fillRect(64, 435, 640, 365) }
    ctx.fillStyle = C.ink; ctx.font = '19px monospace'; ctx.fillText('BUILT WITH', 65, 875)
    ;(item.tech || []).slice(0, 5).forEach((tech, i) => { ctx.font = '22px monospace'; ctx.fillText(tech, 65, 925 + i * 38) })
    ctx.beginPath(); ctx.moveTo(57, 1145); ctx.lineTo(711, 1145); ctx.stroke(); ctx.setLineDash([])
    ctx.font = 'bold 28px monospace'; ctx.textAlign = 'center'; ctx.fillText('CLICK TO OPEN PROJECT', 384, 1208)
    for (let i = 0; i < 70; i++) if ((i * 7) % 11 < 6) ctx.fillRect(178 + i * 6, 1251, (i % 3) + 1, 69)
    ctx.font = '18px monospace'; ctx.fillText('THANK YOU FOR STOPPING BY', 384, 1380); texture.needsUpdate = true
  }
  print(); const image = new Image(); image.onload = () => print(image); image.src = item.image
  group.userData.cancelLoad = () => { image.onload = null }
  mesh(group, geometry, new THREE.MeshStandardMaterial({ map: texture, roughness: .94, side: THREE.DoubleSide }))
  const roll = mesh(group, new THREE.CylinderGeometry(.045, .045, w, 24, 1, true, 0, Math.PI), paint('#eadfc7'), 0, h / 2, -.025); roll.rotation.z = Math.PI / 2
  return group
}

export function disposeGroceryModel(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>(), textures = new Set<THREE.Texture>()
  root.traverse(object => {
    object.userData.cancelLoad?.()
    if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments || object instanceof THREE.Line) {
      geometries.add(object.geometry)
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) { materials.add(material); const map = (material as THREE.MeshStandardMaterial).map; if (map) textures.add(map) }
    }
  })
  geometries.forEach(g => g.dispose()); textures.forEach(t => t.dispose()); materials.forEach(m => m.dispose())
}
