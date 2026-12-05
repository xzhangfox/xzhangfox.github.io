'use client'

import { useEffect, useRef } from 'react'
import type { CinemaScene } from '@/lib/cinema'
import { FIREWORK_MOUTHS, imagePointToViewport } from '@/lib/cinemaFraming'

type Particle = { x: number; y: number; vx: number; vy: number; age: number; life: number; kind: 'dust' | 'spark'; size: number }
export default function CinemaEffects({ scene, reduced }: { scene: CinemaScene; reduced: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null), current = useRef(scene), wake = useRef<() => void>(() => {})
  current.current = scene
  useEffect(() => { wake.current() }, [scene.id])
  useEffect(() => {
    const element = canvas.current, ctx = element?.getContext('2d')
    if (!element || !ctx) return
    let width = 1, height = 1, frame = 0, previous = performance.now(), elapsed = 0, spawn = 0
    let particles: Particle[] = [], lastScene = ''
    const fine = matchMedia('(pointer:fine)').matches
    const resize = () => { width = innerWidth; height = innerHeight; particles = []; const dpr = Math.min(devicePixelRatio || 1, 1.5); element.width = width * dpr; element.height = height * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0) }
    resize()
    const draw = (time: number) => {
      frame = 0
      if (document.hidden || reduced) { ctx.clearRect(0, 0, width, height); return }
      const dt = Math.min(.05, Math.max(0, (time - previous) / 1000)); previous = time; elapsed += dt
      const finale = current.current.id === 'contact'
      if (lastScene !== current.current.id) { particles = particles.filter(p => p.kind === 'dust'); elapsed = 0; lastScene = current.current.id }
      if (finale && elapsed % 12 < 8) {
        const image = document.querySelector<HTMLImageElement>('.cinema-finale-backdrop')
        const mouths = image?.naturalWidth ? FIREWORK_MOUTHS.map(([x, y]) => imagePointToViewport(x, y, image.naturalWidth, image.naturalHeight, image.getBoundingClientRect())).filter(p => p.x >= 0 && p.x <= width && p.y >= 0 && p.y <= height) : []
        element.dataset.emitters = JSON.stringify(mouths)
        spawn += dt * (width < 600 ? 125 : 250)
        while (mouths.length && spawn >= 1 && particles.length < 440) {
          spawn--
          const origin = mouths[Math.floor(Math.random() * mouths.length)]
          particles.push({ x: origin.x, y: origin.y, vx: (Math.random() - .5) * width * .095, vy: -height * (.9 + Math.random() * .65), age: 0, life: .7 + Math.random() * .85, kind: 'spark', size: .6 + Math.random() * 1.2 })
        }
      } else spawn = 0
      ctx.clearRect(0, 0, width, height)
      for (const p of particles) {
        p.age += dt; const oldX = p.x, oldY = p.y
        if (p.kind === 'spark') p.vy += height * 1.35 * dt
        else { p.vx *= Math.exp(-dt * 2); p.vy -= dt * 3 }
        p.x += p.vx * dt; p.y += p.vy * dt
        const alpha = Math.max(0, 1 - p.age / p.life)
        ctx.globalAlpha = alpha * (p.kind === 'spark' ? .83 : .5)
        if (p.kind === 'spark') {
          ctx.strokeStyle = '#ffdb9e'; ctx.lineWidth = p.size; ctx.shadowColor = '#ffb351'; ctx.shadowBlur = 5
          ctx.beginPath(); ctx.moveTo(oldX, oldY); ctx.lineTo(p.x, p.y); ctx.stroke()
        } else { ctx.shadowBlur = 0; ctx.fillStyle = current.current.dust; ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size) }
      }
      ctx.shadowBlur = 0; ctx.globalAlpha = 1
      particles = particles.filter(p => p.age < p.life && p.y < height + 20)
      element.dataset.particles = String(particles.length); element.dataset.fireworks = String(finale)
      if (particles.length || finale) frame = requestAnimationFrame(draw)
    }
    const start = () => { if (!frame && !document.hidden && !reduced) { previous = performance.now(); frame = requestAnimationFrame(draw) } }
    wake.current = start
    let lastPointer = 0
    const pointer = (event: PointerEvent) => {
      if (!fine || reduced || event.pointerType === 'touch' || performance.now() - lastPointer < 16) return
      lastPointer = performance.now()
      const dust = particles.filter(p => p.kind === 'dust').length
      if (dust < 42) particles.push({ x: event.clientX, y: event.clientY, vx: (Math.random() - .5) * 17, vy: -5 - Math.random() * 10, age: 0, life: .45 + Math.random() * .6, kind: 'dust', size: Math.random() < .8 ? 1 : 2 })
      start()
    }
    const visibility = () => { if (document.hidden) { cancelAnimationFrame(frame); frame = 0 } else start() }
    window.addEventListener('resize', resize); window.addEventListener('pointermove', pointer, { passive: true }); document.addEventListener('visibilitychange', visibility)
    start()
    return () => { cancelAnimationFrame(frame); wake.current = () => {}; window.removeEventListener('resize', resize); window.removeEventListener('pointermove', pointer); document.removeEventListener('visibilitychange', visibility) }
  }, [reduced])
  return <canvas ref={canvas} className="cinema-effects" aria-hidden="true" data-reduced={reduced} />
}
