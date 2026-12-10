'use client'

import { useEffect, useRef } from 'react'
import type { MothershipController } from '@/lib/renderMothership'
import { sceneScrollTop } from '@/lib/scrollToSection'

const CHAPTERS = ['[data-home-hero]', '#about', '#experience', '#skills', '#projects', '#education', '#contact']

/** Galaxy's backdrop: the voyage runs behind every chapter, and scrolling steers it. */
export default function MothershipHero() {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const root = document.documentElement, media = matchMedia('(prefers-reduced-motion: reduce)')
    const quiet = () => { let saved: string | null = null; try { saved = localStorage.getItem('portfolio-scene-motion') } catch {} return saved === 'reduced' || (saved !== 'full' && media.matches) }
    root.dataset.skyDark = 'true'; root.dataset.skyMotion = quiet() ? 'reduced' : 'full'
    let engine: MothershipController | null = null, cancelled = false, progress = 0, frame = 0
    // Where the page is between chapters, as a float; the engine eases toward it.
    const measure = () => {
      frame = 0
      const tops = CHAPTERS.map(s => document.querySelector(s)).filter((s): s is Element => !!s).map(sceneScrollTop)
      let i = 0; while (i < tops.length - 2 && scrollY >= tops[i + 1]) i++
      progress = Math.max(0, Math.min(tops.length - 1, i + (scrollY - tops[i]) / Math.max(1, tops[i + 1] - tops[i])))
      engine?.setScroll(progress, Math.abs(progress - 4) < .02)
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(measure) }
    import('@/lib/renderMothership').then(({ createMothership }) => {
      if (cancelled || !canvas.current) return
      try { engine = createMothership(canvas.current, quiet()); measure() } catch { root.dataset.skyReady = 'fallback' }
    }).catch(() => { if (!cancelled) root.dataset.skyReady = 'fallback' })
    const hero = document.querySelector('[data-home-hero]')
    const observer = new IntersectionObserver(([entry]) => { root.dataset.heroActive = String(entry.isIntersecting) })
    if (hero) observer.observe(hero)
    const motion = () => { root.dataset.skyMotion = quiet() ? 'reduced' : 'full'; engine?.setReduced(quiet()) }
    window.addEventListener('portfolio:motion', motion); window.addEventListener('scroll', onScroll, { passive: true }); window.addEventListener('resize', onScroll)
    return () => { cancelled = true; cancelAnimationFrame(frame); observer.disconnect(); window.removeEventListener('portfolio:motion', motion); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); engine?.destroy(); delete root.dataset.skyDark; delete root.dataset.heroActive }
  }, [])
  return <div className="mothership" aria-hidden="true"><canvas ref={canvas} /></div>
}
