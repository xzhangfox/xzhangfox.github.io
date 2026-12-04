import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const C = { cream: '#efe0bc', red: '#ae3c2a', teal: '#245d58', ink: '#3c352a', metal: '#b6b6a4', paper: '#c9a16c' }
const paint = (color: THREE.ColorRepresentation, roughness = .64, metalness = .05) => new THREE.MeshStandardMaterial({ color, roughness, metalness })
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
function labelTexture(title: string, subtitle: string, color: string, cream = C.cream) {
  const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 512
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = cream; ctx.fillRect(0, 0, 512, 512)
  ctx.strokeStyle = color; ctx.lineWidth = 8; ctx.strokeRect(18, 18, 476, 476)
  ctx.fillStyle = color; ctx.fillRect(30, 32, 452, 73)
  ctx.fillStyle = cream; ctx.font = '22px monospace'; ctx.textAlign = 'center'; ctx.fillText('FLUX · GENERAL STORE', 256, 78)
  ctx.fillStyle = color; ctx.font = 'bold 62px Georgia'
  const words = title.split(' '); words.forEach((word, i) => ctx.fillText(word, 256, 186 + i * 65))
  const cy = words.length > 1 ? 345 : 305
  ctx.beginPath(); ctx.ellipse(256, cy, 51, 34, -.2, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = cream; ctx.font = 'bold 36px Georgia'; ctx.fillText('F', 256, cy + 12)
  ctx.fillStyle = color; ctx.font = '20px monospace'; ctx.fillText(subtitle, 256, 430); ctx.font = '15px monospace'; ctx.fillText('EST. 2021   •   MADE WITH CARE', 256, 469)
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace
  return texture
}
function frontLabel(parent: THREE.Object3D, title: string, subtitle: string, color: string, w: number, h: number, y: number, z: number) {
  return mesh(parent, new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: labelTexture(title, subtitle, color), roughness: .86 }), 0, y, z)
}
function can(parent: THREE.Object3D, title: string, subtitle: string, color: string, radius = .27, h = .85) {
  const solid = title === 'COLA' || title === 'COFFEE'
  const body = mesh(parent, new THREE.CylinderGeometry(radius, radius, h, 32), new THREE.MeshStandardMaterial({ map: labelTexture(title, subtitle, solid ? C.cream : color, solid ? color : C.cream), roughness: .48, metalness: .15 }))
  body.rotation.y = Math.PI
  for (const side of [-1, 1]) {
    mesh(parent, new THREE.CylinderGeometry(radius * 1.02, radius * 1.02, .035, 32), paint(C.metal, .28, .45), 0, side * h / 2)
    const rim = mesh(parent, new THREE.TorusGeometry(radius * .94, .012, 6, 32), paint('#d6d0b9', .25, .4), 0, side * (h / 2 + .019)); rim.rotation.x = Math.PI / 2
  }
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
    const honey = index === 4, radius = honey ? .29 : .19, h = honey ? .58 : .8
    mesh(group, new THREE.CylinderGeometry(radius * .91, radius, h, 28), paint(honey ? '#c78525' : '#c6c067', .25, .05))
    mesh(group, new THREE.CylinderGeometry(radius * .85, radius * .96, .16, 28), paint(honey ? '#c89037' : '#ddd19d', .22), 0, h / 2 + .06)
    const glass = mesh(group, new THREE.CylinderGeometry(radius * 1.02, radius * 1.025, h * .97, 28), new THREE.MeshPhysicalMaterial({ color: '#f5e5b2', transparent: true, opacity: .18, roughness: .16, metalness: .05, depthWrite: false })); glass.castShadow = false
    mesh(group, new THREE.CylinderGeometry(radius * .9, radius * .9, .1, 28), paint(honey ? C.teal : C.red, .4, .18), 0, h / 2 + .17)
    frontLabel(group, title, subtitle, color, radius * 1.65, h * .68, -.02, radius + .008)
  } else if (index === 2) {
    const shape = new THREE.Shape(); shape.moveTo(-.24, -.45); shape.lineTo(.24, -.45); shape.lineTo(.34, .38); shape.lineTo(-.34, .38); shape.closePath()
    const body = mesh(group, new THREE.ExtrudeGeometry(shape, { depth: .43, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 1 }), paint(C.cream), 0, 0, -.215)
    body.userData.package = 'tapered-popcorn-box'
    for (const side of [-1, 1]) for (let i = 0; i < 5; i++) {
      const stripe = box(group, .052, .7, .008, C.red, (i - 2) * .11, -.02, side * .231, .002); stripe.rotation.z = -(i - 2) * .02
    }
    frontLabel(group, title, subtitle, color, .37, .42, -.02, .24)
    for (let i = 0; i < 15; i++) mesh(group, new THREE.IcosahedronGeometry(.065 + (i % 3) * .01, 1), paint(i % 3 ? '#f7e8b5' : '#d9b972'), Math.sin(i * 2.4) * .23, .38 + (i % 3) * .035, Math.cos(i * 2.4) * .15)
  } else {
    const milk = index === 5, w = milk ? .5 : .64, h = milk ? .77 : .94, d = milk ? .42 : .28
    box(group, w, h, d, C.cream)
    frontLabel(group, title, subtitle, color, w * .94, h * .94, 0, d / 2 + .005)
    frontLabel(group, title, subtitle, color, w * .94, h * .94, 0, -d / 2 - .005).rotation.y = Math.PI
    if (milk) {
      const ridge = new THREE.Shape(); ridge.moveTo(-d / 2, 0); ridge.lineTo(0, .22); ridge.lineTo(d / 2, 0); ridge.closePath()
      const roof = mesh(group, new THREE.ExtrudeGeometry(ridge, { depth: w, bevelEnabled: false }), paint(C.teal), -w / 2, h / 2, 0); roof.rotation.y = Math.PI / 2
      box(group, w, .06, .03, C.cream, 0, h / 2 + .22, 0)
    } else box(group, w * .96, .02, d * .96, color, 0, h / 2 + .012)
  }
  const bounds = new THREE.Box3().setFromObject(group), size = bounds.getSize(new THREE.Vector3()), center = bounds.getCenter(new THREE.Vector3())
  group.children.forEach(child => child.position.sub(center)); group.scale.setScalar(height / size.y)
  return group
}

export function createVendingMachine() {
  const group = new THREE.Group(); group.userData.kind = 'vending-machine'
  box(group, 1.86, 3.45, .94, C.teal, 0, 1.82, 0, .1)
  box(group, 1.76, 3.3, .12, C.cream, 0, 1.83, .5, .055)
  box(group, 1.22, 2.21, .035, '#172f2c', -.17, 2.1, .58)
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 3; col++) {
      const product = createGroceryProduct((row * 3 + col) % 9, .36); product.position.set(-.56 + col * .37, 1.37 + row * .48, .66); group.add(product)
    }
    box(group, 1.2, .045, .32, C.metal, -.17, 1.13 + row * .48, .64)
  }
  const glass = mesh(group, new THREE.PlaneGeometry(1.24, 2.23), new THREE.MeshPhysicalMaterial({ color: '#cde4d5', transparent: true, opacity: .12, roughness: .15, metalness: .05, depthWrite: false }), -.17, 2.1, .85); glass.castShadow = false
  for (const x of [-.81, .47]) box(group, .045, 2.33, .07, C.teal, x, 2.1, .87)
  box(group, 1.3, .045, .07, C.teal, -.17, 3.25, .87)
  const sign = document.createElement('canvas'); sign.width = 1024; sign.height = 180
  const ink = sign.getContext('2d')!; ink.fillStyle = C.cream; ink.fillRect(0, 0, 1024, 180); ink.fillStyle = C.red; ink.textAlign = 'center'; ink.font = 'bold 93px Georgia'; ink.fillText('FLUX', 512, 100); ink.font = '23px monospace'; ink.fillText('THE GENERAL STORE', 512, 148)
  const signMap = new THREE.CanvasTexture(sign); signMap.colorSpace = THREE.SRGBColorSpace
  mesh(group, new THREE.PlaneGeometry(1.41, .28), new THREE.MeshStandardMaterial({ map: signMap, roughness: .8 }), 0, 3.35, .58)
  box(group, .26, .09, .06, '#193c36', .68, 2.97, .62)
  for (let i = 0; i < 8; i++) box(group, .07, .07, .05, i === 7 ? C.red : C.teal, .62 + (i % 2) * .12, 2.68 - Math.floor(i / 2) * .14, .62)
  box(group, .21, .025, .05, C.metal, .68, 2.02, .64)
  box(group, .14, .13, .06, C.teal, .68, 1.76, .62)
  box(group, 1.27, .32, .035, '#152e2b', -.13, .67, .58)
  box(group, 1.28, .045, .22, C.teal, -.13, .49, .65)
  for (let i = 0; i < 7; i++) box(group, .8, .014, .015, '#376a60', -.13, .29 + i * .019, .57, .003)
  for (const x of [-.65, .65]) for (const z of [-.28, .28]) box(group, .16, .13, .16, '#2a332d', x, .065, z)
  return group
}

export function createShoppingCarrier(index: number) {
  const group = new THREE.Group(); group.userData.kind = index % 2 ? 'shopping-cart' : 'shopping-bag'
  if (index % 2 === 0) {
    box(group, .6, .69, .34, C.paper, 0, -.02, 0, .015)
    frontLabel(group, 'FLUX', 'TAKE SOMETHING GOOD', C.teal, .48, .5, -.04, .178)
    for (const z of [-.11, .11]) {
      const path = new THREE.CatmullRomCurve3([new THREE.Vector3(-.19, .31, z), new THREE.Vector3(-.17, .57, z), new THREE.Vector3(.17, .57, z), new THREE.Vector3(.19, .31, z)])
      mesh(group, new THREE.TubeGeometry(path, 16, .021, 6, false), paint('#6c5434'))
    }
    const fold = box(group, .025, .6, .005, '#ad8454', .29, -.01, .175, .001); fold.rotation.z = .06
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
    const positions: number[] = [], add = (a: number[], b: number[]) => positions.push(...a, ...b)
    for (let i = 0; i <= 8; i++) {
      const x = -.32 + i * .08
      add([x, .03, -.34], [x, .4, -.4]); add([x, .03, .26], [x, .4, .3]); add([x, .03, -.34], [x, .03, .26])
    }
    for (let i = 0; i <= 5; i++) {
      const y = .03 + i * .074, front = -.34 - i * .012, back = .26 + i * .008
      add([-.32, y, front], [.32, y, front]); add([-.32, y, back], [.32, y, back]); add([-.32, y, front], [-.32, y, back]); add([.32, y, front], [.32, y, back])
    }
    const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    group.add(new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: '#c6c4ad' })))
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
