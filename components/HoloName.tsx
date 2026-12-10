'use client'

import { useEffect, useRef } from 'react'

/** The Galaxy name plate: the name rasterised into a drifting field of light pixels that scrolls by. */
export default function HoloName({ text }: { text: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!, ctx = canvas.getContext('2d')!
    let cells: { x: number; y: number; seed: number }[] = [], period = 1, cell = 4, width = 0, height = 0, frame = 0, visible = true, last = 0
    const motes: { x: number; y: number; vx: number; vy: number; life: number }[] = []
    const quiet = () => document.documentElement.dataset.skyMotion === 'reduced'
    function layout() {
      const dpr = Math.min(devicePixelRatio || 1, 2)
      width = canvas.clientWidth; height = canvas.clientHeight
      if (!width || !height) return
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      cell = Math.max(3, Math.round(height / 23))
      // Rasterise one period of the scrolling text, then keep only the lit grid cells.
      const label = `${text}  ✦  `, probe = document.createElement('canvas'), p = probe.getContext('2d')!
      const font = `900 ${Math.round(height * .82)}px ${getComputedStyle(canvas).fontFamily}`
      p.font = font; period = Math.ceil(p.measureText(label).width / cell) * cell
      probe.width = period; probe.height = Math.ceil(height)
      p.font = font; p.textBaseline = 'middle'; p.fillStyle = '#fff'; p.fillText(label, 0, height * .54)
      const data = p.getImageData(0, 0, probe.width, probe.height).data
      cells = []
      for (let y = cell / 2; y < height; y += cell) for (let x = cell / 2; x < period; x += cell) {
        if (data[(Math.floor(y) * probe.width + Math.floor(x)) * 4 + 3] > 110) cells.push({ x: x - cell / 2, y: y - cell / 2, seed: Math.random() })
      }
    }
    function draw(t: number) {
      ctx.clearRect(0, 0, width, height)
      const offset = quiet() ? 0 : (t * .045) % period, size = cell * .74
      ctx.globalCompositeOperation = 'lighter'
      for (let copy = -1; copy * period - offset < width; copy++) {
        const base = copy * period - offset
        for (const c of cells) {
          const x = base + c.x
          if (x < -cell || x > width) continue
          // Each pixel breathes on its own; a few flare, a few drop out entirely.
          const flicker = .55 + .45 * Math.sin(t * .004 + c.seed * 40)
          let a = c.seed > .97 ? 1 : c.seed < .05 ? .08 : flicker * .85
          const edge = Math.min(1, x / (width * .12), (width - x) / (width * .12))
          a *= Math.max(0, edge)
          if (a <= 0) continue
          const band = Math.sin(c.y * .9 + t * .002) > .985 ? cell * .6 : 0 // occasional scanline tear
          ctx.fillStyle = `rgba(${c.seed > .97 ? '255,240,200' : c.seed > .88 ? '130,200,255' : '232,193,90'},${a.toFixed(3)})`
          ctx.fillRect(x + band, c.y, size, size)
          if (!quiet() && motes.length < 140 && Math.random() < .0009) motes.push({ x: x + band, y: c.y, vx: .2 + Math.random() * .6, vy: -.15 - Math.random() * .5, life: 1 })
        }
      }
      for (let i = motes.length - 1; i >= 0; i--) {
        const m = motes[i]; m.x += m.vx; m.y += m.vy; m.life -= .012
        if (m.life <= 0) { motes.splice(i, 1); continue }
        ctx.fillStyle = `rgba(240,208,128,${(m.life * .8).toFixed(3)})`; ctx.fillRect(m.x, m.y, cell * .4 * m.life + 1, cell * .4 * m.life + 1)
      }
      ctx.globalCompositeOperation = 'source-over'
    }
    function tick(now: number) {
      frame = 0
      if (!visible) return
      if (now - last > 33) { last = now; draw(now) }
      if (!quiet()) frame = requestAnimationFrame(tick)
    }
    const start = () => { if (!frame && visible) frame = requestAnimationFrame(tick) }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; start() }); observer.observe(canvas)
    const resize = new ResizeObserver(() => { layout(); draw(performance.now()) }); resize.observe(canvas)
    document.fonts?.ready.then(() => { layout(); draw(performance.now()) })
    window.addEventListener('portfolio:motion', start)
    return () => { cancelAnimationFrame(frame); observer.disconnect(); resize.disconnect(); window.removeEventListener('portfolio:motion', start) }
  }, [text])
  return <canvas ref={ref} className="holo-name" />
}
