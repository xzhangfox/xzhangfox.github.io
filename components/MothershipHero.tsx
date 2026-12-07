'use client'

import { useEffect, useRef } from 'react'
import type { MothershipController } from '@/lib/renderMothership'

/** Galaxy's backdrop: the mothership replaces the frosted sky for the whole page. */
export default function MothershipHero() {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const root = document.documentElement, media = matchMedia('(prefers-reduced-motion: reduce)')
    const quiet = () => { let saved: string | null = null; try { saved = localStorage.getItem('portfolio-scene-motion') } catch {} return saved === 'reduced' || (saved !== 'full' && media.matches) }
    root.dataset.skyDark = 'true'; root.dataset.skyMotion = quiet() ? 'reduced' : 'full'
    let engine: MothershipController | null = null, cancelled = false, visible = true
    import('@/lib/renderMothership').then(({ createMothership }) => {
      if (cancelled || !canvas.current) return
      try { engine = createMothership(canvas.current, quiet()); engine.setVisible(visible) } catch { root.dataset.skyReady = 'fallback' }
    }).catch(() => { if (!cancelled) root.dataset.skyReady = 'fallback' })
    const hero = document.querySelector('[data-home-hero]')
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; engine?.setVisible(visible); root.dataset.heroActive = String(visible) })
    if (hero) observer.observe(hero)
    const motion = () => { root.dataset.skyMotion = quiet() ? 'reduced' : 'full'; engine?.setReduced(quiet()) }
    window.addEventListener('portfolio:motion', motion)
    return () => { cancelled = true; observer.disconnect(); window.removeEventListener('portfolio:motion', motion); engine?.destroy(); delete root.dataset.skyDark; delete root.dataset.heroActive }
  }, [])
  return <div className="mothership" aria-hidden="true"><canvas ref={canvas} /></div>
}
