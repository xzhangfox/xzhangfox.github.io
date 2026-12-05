'use client'

import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { Line2 } from 'three/addons/lines/Line2.js'
import { LineGeometry } from 'three/addons/lines/LineGeometry.js'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import { createGroceryProduct, createReceipt, createVendingMachine, disposeGroceryModel } from '@/lib/groceryModels'
import type { PlanetSite, ScreenRect, SolarSystemGalleryHandle } from './SolarSystemGallery'

type Props = {
  planets: PlanetSite[]
  onItemClick?: (index: number, rect: ScreenRect | null) => void
  onActiveIndexChange?: (index: number | null) => void
  onActivePlanetChange?: (id: string | null) => void
  onHoverChange?: (info: { localIndex: number; clientX: number; clientY: number } | null) => void
}
type Product = { site: PlanetSite; model: THREE.Group; path: Line2; angle: number; index: number; depthScale: number; target: THREE.Vector3 }
const ORIENTATIONS = [[25, -28, 8], [48, 27, -11], [65, -13, 13], [31, 42, -7], [55, -37, 9], [39, 7, -12], [68, 35, 5], [29, -49, -8], [48, 18, 10]]

class GroceryScene {
  scene = new THREE.Scene()
  store = new THREE.Group()
  camera = new THREE.PerspectiveCamera(46, 1, .1, 120)
  environment: THREE.WebGLRenderTarget
  renderer: THREE.WebGLRenderer
  products: Product[] = []
  machine = createVendingMachine()
  floor: THREE.Mesh
  carriers: THREE.Group[] = []
  receipt: THREE.Group | null = null
  raycaster = new THREE.Raycaster()
  pointer = new THREE.Vector2()
  active: Product | null = null
  selected: number | null = null
  preview = false
  warped = false
  visible = false
  raf = 0
  time = 0
  last = 0
  lastMetrics = 0
  phase = 0
  yaw = 0
  targetYaw = 0
  cameraYaw = Number.NaN
  width = 1
  height = 1
  viewWidth = 18.4
  centerY = 3.4
  compact = false
  fades = new WeakMap<THREE.Object3D, number>()
  down: { x: number; y: number; phase: number; yaw: number; moved: boolean; axis: 'x' | 'y' | null; pointerId: number } | null = null
  observer: MutationObserver
  destroyed = false
  position = new THREE.Vector3()
  rotation = new THREE.Euler()
  listeners: Array<() => void> = []

  constructor(readonly container: HTMLDivElement, readonly props: Props) {
    this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' })
    this.renderer.setClearColor(0, 0); this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5))
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.04
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFShadowMap
    const pmrem = new THREE.PMREMGenerator(this.renderer), room = new RoomEnvironment()
    this.environment = pmrem.fromScene(room, .035); this.scene.environment = this.environment.texture; this.scene.environmentIntensity = .62
    room.dispose(); pmrem.dispose()
    this.renderer.domElement.className = 'grocery-world-canvas'
    container.appendChild(this.renderer.domElement)
    this.scene.add(new THREE.HemisphereLight('#fff0d2', '#a16e48', 1.35))
    const key = new THREE.DirectionalLight('#ffe9bf', 2.7); key.position.set(-5, 10, 7); key.castShadow = true
    key.shadow.mapSize.set(1024, 1024); key.shadow.camera.left = -10; key.shadow.camera.right = 10; key.shadow.camera.top = 10; key.shadow.camera.bottom = -10; key.shadow.normalBias = .025; key.shadow.bias = -.0002; key.shadow.radius = 4
    this.scene.add(key)
    const fill = new THREE.DirectionalLight('#c3e0dc', .9); fill.position.set(5, 5, -2); this.scene.add(fill)
    this.scene.add(this.store)
    this.machine.rotation.set(.035, -Math.PI / 12, -.045); this.machine.scale.setScalar(1.4); this.store.add(this.machine)
    container.dataset.machineHeight = new THREE.Box3().setFromObject(this.machine).getSize(new THREE.Vector3()).y.toFixed(3)
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(36, 24), new THREE.ShadowMaterial({ color: '#403021', opacity: .18 }))
    floor.rotation.x = -Math.PI / 2; floor.position.y = -.006; floor.receiveShadow = true; floor.userData.kind = 'ground'; this.scene.add(floor)
    this.floor = floor
    props.planets.filter(site => site.id !== 'sun').forEach((site, index) => {
      const model = createGroceryProduct(site.groceryIndex ?? index, [.9, .94, 1.08, 1.05, .9, 1.02, 1.04, 1.08, 1.07][site.groceryIndex ?? index])
      model.userData.planetId = site.id; model.rotation.y = -.35 + Math.sin(index * 1.3) * .5
      const path = new Line2(new LineGeometry(), new LineMaterial({ color: '#b33b2c', transparent: true, opacity: site.items?.length ? .45 : .14, linewidth: 2, dashed: true, dashSize: .28, gapSize: .12, depthWrite: false }))
      path.userData.kind = 'red-dashed-orbit'; this.store.add(model, path)
      this.products.push({ site, model, path, angle: site.orbitPhase ?? index * 2.399963, index, depthScale: 1, target: new THREE.Vector3() })
    })
    this.resize()
    const listen = (target: EventTarget, type: string, callback: EventListener, options?: AddEventListenerOptions) => {
      target.addEventListener(type, callback, options); this.listeners.push(() => target.removeEventListener(type, callback, options))
    }
    listen(window, 'resize', this.resize)
    listen(window, 'pointerdown', this.pointerDown as EventListener, { passive: true })
    listen(window, 'pointermove', this.pointerMove as EventListener, { passive: true })
    listen(window, 'pointerup', this.pointerUp as EventListener, { passive: true })
    listen(window, 'pointercancel', (() => { this.down = null; delete this.container.dataset.dragging }) as EventListener)
    listen(window, 'blur', (() => { this.down = null; delete this.container.dataset.dragging }) as EventListener)
    listen(document, 'visibilitychange', this.visibility)
    this.observer = new MutationObserver(this.visibility)
    this.observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-cinema-scene', 'data-cinema-motion'] })
    let meshes = 0, sprites = 0
    this.scene.traverse(object => { if (object instanceof THREE.Mesh) meshes++; if (object instanceof THREE.Sprite) sprites++ })
    container.dataset.renderer = 'mesh-3d'; container.dataset.meshes = String(meshes); container.dataset.sprites = String(sprites)
    this.visibility()
  }

  orbitPoint(product: Product, angle: number, result: THREE.Vector3) {
    const radius = 2.05 + product.index * .48, [tilt, node, roll] = ORIENTATIONS[product.index % 9]
    this.rotation.set(THREE.MathUtils.degToRad(tilt), THREE.MathUtils.degToRad(node), THREE.MathUtils.degToRad(roll))
    result.set(radius * Math.cos(angle), 0, radius * .8 * Math.sin(angle)).applyEuler(this.rotation)
    const horizontal = this.compact ? .4 : this.width < 1000 ? .7 : 1
    result.x *= horizontal; result.z *= product.depthScale; result.y *= this.compact ? .52 : .56; result.y += this.centerY + .35
    return result
  }

  resize = () => {
    this.width = innerWidth; this.height = innerHeight; this.compact = this.width < 700
    this.camera.aspect = this.width / this.height
    this.viewWidth = this.compact ? 7.4 : this.width < 1000 ? 12.2 : 18.4
    const viewHeight = this.viewWidth / this.camera.aspect
    this.centerY = Math.max(3.2, viewHeight * .245)
    this.frameCamera(this.viewWidth)
    this.renderer.setSize(this.width, this.height)
    this.products.forEach(product => {
      const radius = 2.05 + product.index * .48, [tilt, node, roll] = ORIENTATIONS[product.index % 9]
      this.rotation.set(THREE.MathUtils.degToRad(tilt), THREE.MathUtils.degToRad(node), THREE.MathUtils.degToRad(roll))
      const u = new THREE.Vector3(radius, 0, 0).applyEuler(this.rotation), v = new THREE.Vector3(0, 0, radius * .8).applyEuler(this.rotation)
      product.depthScale = Math.min(this.compact ? 2.05 : 1.65, this.camera.position.z * .35 / Math.hypot(u.z, v.z))
      const positions: number[] = []
      for (let i = 0; i <= 200; i++) { this.orbitPoint(product, i / 200 * Math.PI * 2, this.position); positions.push(...this.position.toArray()) }
      product.path.geometry.dispose(); product.path.geometry = new LineGeometry().setPositions(positions); product.path.computeLineDistances()
      product.path.material.resolution.set(this.width, this.height)
      if (product !== this.active) this.orbitPoint(product, product.angle, product.model.position)
    })
    this.cameraYaw = Number.NaN
    if (!this.active) this.fitOverview()
    this.draw(performance.now())
  }

  frameCamera(viewWidth: number) {
    const viewHeight = viewWidth / this.camera.aspect, distance = viewHeight / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)))
    const floorNdc = -.66 + .46 * Math.max(0, 1 - this.viewWidth / viewWidth)
    let targetY = viewHeight * .31
    for (let i = 0; i < 3; i++) {
      this.camera.position.set(0, targetY + viewHeight * .18, distance)
      this.camera.lookAt(0, targetY, 0); this.camera.updateProjectionMatrix(); this.camera.updateMatrixWorld()
      const foot = new THREE.Vector3(0, 0, .2).project(this.camera)
      targetY += (foot.y - floorNdc) * viewHeight * .5
    }
    const foot = new THREE.Vector3(0, 0, .2).project(this.camera)
    this.container.dataset.groundX = String((foot.x + 1) * this.width / 2)
    this.container.dataset.groundY = String((1 - foot.y) * this.height / 2)
    this.container.dataset.machineBase = String(this.machine.position.y)
  }

  fitOverview() {
    // A side view reveals the deeper orbits; pull the camera back instead
    // of squeezing individual objects or changing their relative positions.
    this.store.updateMatrix()
    let width = this.viewWidth
    for (let pass = 0; pass < 4; pass++) {
      this.frameCamera(width)
      let extent = 1
      for (const product of this.products) {
        const points = product.path.geometry.getAttribute('instanceStart')
        for (let i = 0; i < points.count; i += 5) {
          this.position.fromBufferAttribute(points, i).applyMatrix4(this.store.matrix)
          const depth = -this.position.clone().applyMatrix4(this.camera.matrixWorldInverse).z
          this.position.project(this.camera)
          extent = Math.max(extent, (Math.abs(this.position.x) + this.camera.projectionMatrix.elements[0] * .7 / depth) / .97, (Math.abs(this.position.y) + this.camera.projectionMatrix.elements[5] * .7 / depth) / .97)
        }
      }
      if (extent <= 1.005) break
      width *= Math.min(2.5, extent)
    }
    this.cameraYaw = this.yaw
  }

  visibility = () => {
    this.visible = document.documentElement.dataset.cinemaScene === 'projects' && !document.hidden && !this.warped
    this.container.dataset.active = String(this.visible)
    this.container.tabIndex = this.visible && !this.preview ? 0 : -1
    this.renderer.domElement.style.visibility = this.visible ? 'visible' : 'hidden'
    if (this.visible && !this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame(this.draw) }
    if (!this.visible) { cancelAnimationFrame(this.raf); this.raf = 0; this.down = null; delete this.container.dataset.dragging; this.props.onHoverChange?.(null) }
  }

  enter = (id: string) => {
    const product = this.products.find(item => item.site.id === id && item.site.items?.length)
    if (!product) return
    if (this.active) this.store.attach(this.active.model)
    this.clearCarriers(); this.active = product; this.selected = null; this.phase = .7
    this.scene.attach(product.model)
    product.site.items!.forEach((item, index) => {
      const carrier = createReceipt(item, document.documentElement.lang.startsWith('zh'))
      carrier.userData.index = index; carrier.position.copy(product.model.position); carrier.scale.setScalar(.12)
      this.fades.set(carrier, 0); this.fade(carrier, 0, 1)
      this.carriers.push(carrier); this.scene.add(carrier)
    })
    this.container.dataset.carriers = this.carriers.map(carrier => carrier.userData.kind).join(',')
    this.props.onActivePlanetChange?.(id); this.props.onActiveIndexChange?.(null)
  }
  leave = () => {
    if (this.active) this.store.attach(this.active.model)
    this.clearCarriers(); this.active = null; this.selected = null; this.props.onActivePlanetChange?.(null); this.props.onActiveIndexChange?.(null)
  }
  goTo = (index: number) => {
    const item = this.active?.site.items?.[index]
    if (!item) return
    this.receipt = this.carriers[index]
    this.selected = index; this.props.onActiveIndexChange?.(index)
  }
  closeSelection = () => {
    this.selected = null; this.props.onActiveIndexChange?.(null)
    this.receipt = null
  }
  clearCarriers() {
    this.closeSelection(); this.carriers.forEach(carrier => { this.scene.remove(carrier); disposeGroceryModel(carrier) }); this.carriers = []
    delete this.container.dataset.carriers
  }

  setPointer(x: number, y: number) { this.pointer.set(x / this.width * 2 - 1, 1 - y / this.height * 2); this.raycaster.setFromCamera(this.pointer, this.camera) }
  hit(x: number, y: number) {
    this.setPointer(x, y)
    const candidates = this.active ? this.receipt ? [this.receipt] : this.carriers : this.products.filter(p => p.site.items?.length).map(p => p.model)
    const hit = this.raycaster.intersectObjects(candidates, true)[0]
    if (!hit) return null
    let object = hit.object
    while (object.parent && !candidates.includes(object as THREE.Group)) object = object.parent
    return object
  }
  usableTarget(target: EventTarget | null) {
    return this.visible && !this.preview && target instanceof Element && !!target.closest('#projects') && !target.closest('button,a,[role=button],dialog,.project-preview')
  }
  pointerDown = (event: PointerEvent) => {
    if (!this.usableTarget(event.target) || this.down || event.button !== 0) return
    this.down = { x: event.clientX, y: event.clientY, phase: this.phase, yaw: this.targetYaw, moved: false, axis: null, pointerId: event.pointerId }
    this.container.setPointerCapture(event.pointerId)
  }
  pointerMove = (event: PointerEvent) => {
    if (this.down) {
      if (event.pointerId !== this.down.pointerId) return
      const dx = event.clientX - this.down.x, dy = event.clientY - this.down.y
      if (Math.abs(dx) + Math.abs(dy) > 8 && !this.down.moved) { this.down.moved = true; this.down.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y' }
      // Same direction lock as SceneChapters: once sideways, keep rotating however the finger drifts.
      const sideways = this.down.axis === 'x'
      if (!this.active && sideways) { this.targetYaw = this.down.yaw + dx / this.width * Math.PI * 2; this.container.dataset.dragging = 'true' }
      if (this.active && this.selected === null && sideways) this.phase = this.down.phase + dx / this.width * Math.PI * 2
    }
    if (!this.usableTarget(event.target) || event.pointerType === 'touch') return
    const hit = this.hit(event.clientX, event.clientY)
    this.container.style.cursor = this.down?.moved ? 'grabbing' : hit ? 'pointer' : this.selected === null ? 'grab' : ''
  }
  pointerUp = (event: PointerEvent) => {
    if (this.down && event.pointerId !== this.down.pointerId) return
    const down = this.down; this.down = null
    delete this.container.dataset.dragging
    this.container.style.cursor = 'grab'
    if (!down || down.moved || !this.usableTarget(event.target)) return
    const hit = this.hit(event.clientX, event.clientY)
    if (!hit) { if (this.selected !== null) this.closeSelection(); return }
    if (!this.active && hit.userData.planetId) this.enter(hit.userData.planetId)
    else if (hit === this.receipt && this.selected !== null) this.props.onItemClick?.(this.selected, this.getRect())
    else if (typeof hit.userData.index === 'number') {
      if (this.selected === hit.userData.index) this.props.onItemClick?.(this.selected!, this.getRect())
      else this.goTo(hit.userData.index)
    }
  }

  getRect = (): ScreenRect | null => {
    if (!this.receipt || this.preview) return null
    this.receipt.updateMatrixWorld(true)
    const points = [[-.85, .78], [.85, .78], [-.85, -.23], [.85, -.23]].map(([x, y]) => this.receipt!.localToWorld(new THREE.Vector3(x, y, .04)).project(this.camera))
    const xs = points.map(p => (p.x + 1) * this.width / 2), ys = points.map(p => (1 - p.y) * this.height / 2)
    return { left: Math.min(...xs), top: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) }
  }

  // Place an object at a stable screen position using real camera depth.
  screenPoint(x: number, y: number, depth: number, target = new THREE.Vector3()) {
    const halfHeight = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * depth
    return target.set(x * halfHeight * this.camera.aspect, y * halfHeight, -depth).applyMatrix4(this.camera.matrixWorld)
  }
  depthForHeight(height: number, pixels: number) {
    return height * this.height / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * pixels)
  }
  fade(root: THREE.Object3D, target: number, amount: number, foreground = false) {
    const value = THREE.MathUtils.lerp(this.fades.get(root) ?? 1, target, amount)
    this.fades.set(root, value); root.visible = value > .008
    root.traverse(object => {
      if (!(object instanceof THREE.Mesh || object instanceof THREE.Line)) return
      object.renderOrder = foreground ? 20 : 0
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        const base = material.userData.fadeBase ?? (material.userData.fadeBase = { opacity: material.opacity, transparent: material.transparent, depthWrite: material.depthWrite, depthTest: material.depthTest })
        const transparent = foreground || base.transparent || value < .999
        if (material.transparent !== transparent) { material.transparent = transparent; material.needsUpdate = true }
        material.opacity = base.opacity * value; material.depthWrite = base.depthWrite && value > .98 && !foreground; material.depthTest = base.depthTest && !foreground
      }
    })
  }

  draw = (now: number) => {
    cancelAnimationFrame(this.raf); this.raf = 0
    if (this.destroyed) return
    const dt = Math.min(.05, Math.max(0, (now - this.last) / 1000)); this.last = now
    const quiet = document.documentElement.dataset.cinemaMotion === 'reduced'
    if (!quiet && !this.down) { this.time += dt; if (this.selected === null) this.phase += dt * .2 }
    const lerp = quiet ? 1 : 1 - Math.exp(-dt * 4.2), fade = quiet ? 1 : 1 - Math.exp(-dt * 6)
    if (!this.active) {
      this.yaw = THREE.MathUtils.lerp(this.yaw, this.targetYaw, lerp)
      this.store.rotation.y = this.yaw
      if (!Number.isFinite(this.cameraYaw) || Math.abs(this.cameraYaw - this.yaw) > .001) this.fitOverview()
    }
    this.machine.rotation.set(.035 + .008 * Math.sin(this.time * .33), -Math.PI / 12 + .018 * Math.sin(this.time * .25), -.045 + .012 * Math.sin(this.time * .4))
    const lowestFoot = new THREE.Vector3(1.065, 0, .445).multiplyScalar(1.4).applyEuler(this.machine.rotation)
    const clearance = .14 * Math.pow((1 + Math.sin(this.time * .55)) / 2, 2)
    this.machine.position.y = -lowestFoot.y + clearance
    this.fade(this.machine, !this.active && !this.preview ? 1 : 0, fade)
    this.fade(this.floor, !this.active && !this.preview ? 1 : 0, fade)
    const activeHeight = this.active ? [.9, .94, 1.08, 1.05, .9, 1.02, 1.04, 1.08, 1.07][this.active.site.groceryIndex ?? this.active.index] : 1
    const productDepth = this.depthForHeight(activeHeight, Math.min(this.width * .38, this.height * .29))
    this.products.forEach(product => {
      this.fade(product.path, !this.active && !this.preview ? 1 : 0, fade)
      this.fade(product.model, !this.preview && (!this.active || product === this.active && this.selected === null) ? 1 : 0, fade)
      if (this.down && !this.active) return
      if (this.active === product) this.screenPoint(0, -.08, productDepth, product.target)
      else {
        if (!quiet && !this.down) product.angle += dt * (.045 + product.index * .003)
        this.orbitPoint(product, product.angle, product.target)
        const seed = product.index * 2.399963
        product.target.x += .055 * Math.sin(this.time * .29 + seed)
        product.target.y += .10 * Math.sin(this.time * .43 + seed * 1.3)
        product.target.z += .12 * Math.sin(this.time * .31 + seed * .7)
      }
      product.model.position.lerp(product.target, lerp)
      const seed = product.index * 2.399963, t = this.time
      const idleRotation = new THREE.Euler(
        .18 * Math.sin(seed * 1.4) + .19 * Math.sin(t * (.19 + product.index * .009) + seed),
        -.35 + Math.sin(product.index * 1.3) * .5 + t * (.052 + product.index * .003) + .12 * Math.sin(t * .17 + seed),
        .17 * Math.cos(seed) + .17 * Math.sin(t * (.15 + product.index * .007) + seed * .8),
      )
      const rotation = this.active === product ? this.camera.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.04 * Math.sin(this.time * .4), -.16 + .07 * Math.sin(this.time * .3), .025 * Math.sin(this.time * .35)))) : new THREE.Quaternion().setFromEuler(idleRotation)
      product.model.quaternion.slerp(rotation, lerp)
    })
    if (this.active) this.carriers.forEach((carrier, index) => {
      const a = this.phase + index / this.carriers.length * Math.PI * 2
      const orbitDepth = productDepth
      const scale = orbitDepth / this.depthForHeight(3.9, Math.min(this.width * .29, this.height * .19))
      const selected = this.selected === index
      if (selected) this.screenPoint(0, -.08, this.depthForHeight(3.9 * scale, Math.min(this.height * .59, this.width * 1.38)), this.position)
      else this.screenPoint(Math.cos(a) * (this.compact ? .53 : .46), -.08 + Math.sin(a) * .29, orbitDepth * (1 + Math.sin(a) * .3), this.position)
      carrier.position.lerp(this.position, lerp)
      const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(selected ? .015 : .14 * Math.sin(this.time * .35 + index), selected ? -.025 : .20 * Math.sin(a), selected ? .012 * Math.sin(this.time * .3) : .12 * Math.sin(this.time * .3 + index)))
      carrier.quaternion.slerp(this.camera.quaternion.clone().multiply(turn), lerp)
      carrier.scale.setScalar(THREE.MathUtils.lerp(carrier.scale.x, scale, lerp))
      // A picked paper is a foreground UI surface throughout its flight;
      // fading transparent goods must never composite over its printed face.
      this.fade(carrier, !this.preview && (this.selected === null || selected) ? 1 : 0, fade, selected)
    })
    this.renderer.render(this.scene, this.camera)
    if (now - this.lastMetrics > 500) {
      this.lastMetrics = now
      const depths = this.products.filter(product => product.model.visible).map(product => -product.model.getWorldPosition(this.position).applyMatrix4(this.camera.matrixWorldInverse).z)
      this.container.dataset.perspectiveRange = (depths.length ? Math.max(...depths) / Math.min(...depths) : 1).toFixed(3)
      this.container.dataset.orientationSample = this.products[0].model.rotation.toArray().slice(0, 3).map(value => Number(value).toFixed(5)).join(',')
      this.container.dataset.machineClearance = clearance.toFixed(4)
      this.container.dataset.machineBase = this.machine.position.y.toFixed(4)
      this.container.dataset.storeYaw = this.yaw.toFixed(4)
    }
    this.container.dataset.receipt = this.receipt ? 'paper-3d' : 'none'
    this.container.dataset.focus = this.preview ? 'detail' : this.receipt ? 'receipt' : this.active ? 'product' : 'overview'
    if (this.visible) this.raf = requestAnimationFrame(this.draw)
  }
  destroy() {
    this.destroyed = true; cancelAnimationFrame(this.raf); this.observer.disconnect(); this.listeners.forEach(remove => remove())
    disposeGroceryModel(this.scene); this.environment.dispose(); this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove()
  }
}

const GroceryGallery = forwardRef<SolarSystemGalleryHandle, Props>(function GroceryGallery(props, ref) {
  const container = useRef<HTMLDivElement>(null), app = useRef<GroceryScene | null>(null), latest = useRef(props)
  latest.current = props
  useImperativeHandle(ref, () => ({
    enterPlanet: id => app.current?.enter(id), leavePlanet: () => app.current?.leave(), goTo: index => app.current?.goTo(index),
    closeSelection: () => app.current?.closeSelection(), getFocusedScreenRect: () => app.current?.getRect() ?? null,
    getFlybyLabels: () => [], getFocusScreenWidth: () => Math.min(680, innerWidth - 32),
    setPreviewOpen: open => { if (app.current) app.current.preview = open },
    setWarp: on => { if (app.current) { app.current.warped = on; app.current.visibility() } },
    // The store camera and floor share the fixed background's perspective.
    setScrollTilt: () => {},
  }), [])
  useEffect(() => {
    if (!container.current) return
    try {
      app.current = new GroceryScene(container.current, {
        planets: props.planets,
        onItemClick: (...args) => latest.current.onItemClick?.(...args), onActiveIndexChange: index => latest.current.onActiveIndexChange?.(index),
        onActivePlanetChange: id => latest.current.onActivePlanetChange?.(id), onHoverChange: info => latest.current.onHoverChange?.(info),
      })
    } catch (error) {
      if (!(error instanceof Error) || !/webgl/i.test(error.message)) throw error
      container.current.dataset.renderer = 'cards-fallback'
    }
    return () => { app.current?.destroy(); app.current = null }
  }, [props.planets])
  return <div ref={container} className="grocery-world h-full w-full touch-none" role="region" aria-label="3D general store project gallery. Drag horizontally or use left and right arrow keys to rotate the store together. Choose a product, then a project receipt. All projects are also available as cards." onKeyDown={event => {
    if (app.current && !app.current.active && ['ArrowLeft', 'ArrowRight'].includes(event.key)) { event.preventDefault(); app.current.targetYaw += event.key === 'ArrowLeft' ? -.2 : .2 }
  }} />
})
export default GroceryGallery
