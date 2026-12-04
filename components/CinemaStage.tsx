'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Settings as Gear } from 'lucide-react'
import { CINEMA_SCENES } from '@/lib/cinema'
import { useLanguage } from '@/lib/i18n'
import { Settings, SkySettings } from '@/flux-ui/Settings'
import { useStoredTheme } from '@/flux-ui/ThemeContext'
import PresentationPicker from './PresentationPicker'
import CinemaEffects from './CinemaEffects'

export default function CinemaStage() {
  const { language, toggleLanguage } = useLanguage(), zh = language === 'zh'
  const { theme, setTheme } = useStoredTheme()
  const osReduced = useReducedMotion()
  const [quiet, setQuiet] = useState(false), [open, setOpen] = useState(false)
  const [sceneIndex, setSceneIndex] = useState(0), [curtain, setCurtain] = useState(false)
  const scene = CINEMA_SCENES[sceneIndex], disposed = useRef(false), firstReady = useRef(false)
  const reduced = quiet || !!osReduced
  useEffect(() => {
    const root = document.documentElement
    const ready = () => { if (root.hasAttribute('data-sky-ready')) root.dataset.cinemaReady = 'true' }
    const observer = new MutationObserver(ready)
    observer.observe(root, { attributes: true, attributeFilter: ['data-sky-ready'] }); ready()
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    document.documentElement.dataset.cinemaMotion = reduced ? 'reduced' : 'full'
    return () => { delete document.documentElement.dataset.cinemaMotion }
  }, [reduced])
  useEffect(() => {
    disposed.current = false
    const syncMotion = () => { try { setQuiet(localStorage.getItem('portfolio-scene-motion') === 'reduced') } catch {} }; syncMotion(); window.addEventListener('portfolio:motion', syncMotion)
    const assets = [...new Set(CINEMA_SCENES.slice(1).map(s => s.image))].map(id => { const image = new Image(); image.decoding = 'async'; image.src = `/cinema/${id}.webp`; return image })
    const root = document.documentElement
    let frame = 0
    const update = () => {
      frame = 0; const y = innerHeight * .4
      let index = 0
      for (let i = 0; i < CINEMA_SCENES.length; i++) {
        const box = document.querySelector(CINEMA_SCENES[i].section)?.getBoundingClientRect()
        if (box && box.top <= y) index = i
      }
      setSceneIndex(index)
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update) }
    window.addEventListener('scroll', onScroll, { passive: true }); window.addEventListener('resize', onScroll); update()
    return () => { disposed.current = true; window.removeEventListener('portfolio:motion', syncMotion); cancelAnimationFrame(frame); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); assets.forEach(image => { image.onload = null }); delete root.dataset.cinemaScene; delete root.dataset.cinemaNight; delete root.dataset.cinemaReady; for (const key of ['--cinema-ink-rgb','--cinema-accent','--cinema-panel']) root.style.removeProperty(key) }
  }, [])
  useEffect(() => {
    const root = document.documentElement
    root.dataset.cinemaScene = scene.id; root.dataset.cinemaNight = String(scene.night)
    root.style.setProperty('--cinema-ink-rgb', scene.ink); root.style.setProperty('--cinema-accent', scene.accent); root.style.setProperty('--cinema-panel', scene.panel)
  }, [scene])
  useEffect(() => {
    let timers: ReturnType<typeof setTimeout>[] = []
    const navigate = (event: Event) => {
      const href = (event as CustomEvent<{ href: string }>).detail?.href
      if (!href) return
      const target = document.querySelector(href)
      if (!target) return
      event.preventDefault(); timers.forEach(clearTimeout); timers = []
      const arrive = () => {
        const section = target.closest('section') || target
        const index = CINEMA_SCENES.findIndex(s => section.matches(s.section))
        if (index >= 0) setSceneIndex(index)
        let top = window.scrollY + target.getBoundingClientRect().top - 88
        if (href === '#projects') {
          const gallery = document.getElementById('flux-galaxy'), heading = target.querySelector('h2')
          if (gallery && heading) top = window.scrollY + Math.min(gallery.getBoundingClientRect().bottom - innerHeight + 45, heading.getBoundingClientRect().top - 105)
        }
        window.scrollTo({ top, behavior: 'instant' })
        timers.push(setTimeout(() => setCurtain(false), reduced ? 0 : 100))
      }
      if (reduced) arrive()
      else { setCurtain(true); timers.push(setTimeout(arrive, 230)) }
    }
    window.addEventListener('portfolio:navigate', navigate)
    return () => { timers.forEach(clearTimeout); window.removeEventListener('portfolio:navigate', navigate) }
  }, [reduced])
  const ready = () => {
    if (firstReady.current) return
    firstReady.current = true
    void document.fonts.ready.then(() => requestAnimationFrame(() => {
      if (disposed.current) return
      document.documentElement.dataset.cinemaReady = 'true'
      if ((document.querySelector('[data-home-hero]')?.getBoundingClientRect().bottom ?? 1) <= 0) document.documentElement.dataset.skyReady = 'true'
    }))
  }
  return <>
    <div className="cinema-stage" aria-hidden="true" data-scene={scene.id} style={{ opacity: sceneIndex === 0 ? 0 : 1 }}>
      <AnimatePresence initial={false}>
        {sceneIndex > 0 && <motion.img key={scene.id} src={`/cinema/${scene.image}.webp`} alt="" onLoad={ready} onError={ready} className={`cinema-scene-image ${scene.id === 'projects' ? 'cinema-store-backdrop' : ''}`} style={{ objectPosition: scene.position }} initial={{ opacity: 0, scale: reduced ? 1 : 1.035 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? .15 : .85, ease: [.22, 1, .36, 1] }} />}
      </AnimatePresence>
      <div className="cinema-scene-grade" /><div className="cinema-grain" />
    </div>
    <CinemaEffects scene={scene} reduced={reduced} />
    <div className="cinema-letterbox cinema-letterbox-top" aria-hidden="true" /><div className="cinema-letterbox cinema-letterbox-bottom" aria-hidden="true" />
    <motion.div className="cinema-shutter" aria-hidden="true" initial={false} animate={{ scaleY: curtain ? 1 : 0 }} transition={{ duration: reduced ? .1 : .22, ease: [.65, 0, .35, 1] }} />
    <div className="cinema-scene-caption" aria-hidden="true"><span>{String(sceneIndex + 1).padStart(2, '0')} / 07</span><span>{zh ? scene.zh : scene.en}</span></div>
    <button type="button" className="cinema-settings" aria-label={zh ? '设置' : 'Settings'} aria-haspopup="dialog" onClick={() => setOpen(true)}><Gear size={16} aria-hidden="true" /></button>
    {open && <Settings app="portfolio" language={language} onLanguage={value => { if (value !== language) toggleLanguage() }} theme={theme} onTheme={setTheme} onClose={() => setOpen(false)} presentation={<><PresentationPicker /><SkySettings language={language} active={theme === 'sky'} onActivate={() => setTheme('sky')} /></>} hideAppearance description={zh ? '一段关于数据、产品和交付的公路电影。' : 'A road movie about data, products and delivery.'}>
      <label><input type="checkbox" checked={quiet} onChange={event => { setQuiet(event.target.checked); try { localStorage.setItem('portfolio-scene-motion', event.target.checked ? 'reduced' : 'full') } catch {} window.dispatchEvent(new Event('portfolio:motion')) }} /> {zh ? '减少动态效果' : 'Reduce motion'}</label>
    </Settings>}
  </>
}
