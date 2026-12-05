'use client'

import { useEffect } from 'react'
import { usePresentation } from '@/lib/presentation'
import { sceneScrollTop, scrollToSection } from '@/lib/scrollToSection'

const SELECTORS = ['[data-home-hero]', '#about', '#experience', '#skills', '#projects', '#education', '#contact']

/** Keep the page on complete scenes, while long articles scroll inside their scene. */
export default function SceneChapters() {
  const { presentation } = usePresentation()
  useEffect(() => {
    const root = document.documentElement, sections = SELECTORS.map(s => document.querySelector<HTMLElement>(s)).filter((s): s is HTMLElement => !!s)
    root.dataset.sceneSnap = 'true'
    let current = 0, lockedUntil = 0, wheelTotal = 0, lastWheel = 0, settleTimer = 0, resizeFrame = 0
    let touch: { x: number; y: number; lastX: number; lastY: number; axis: 'x' | 'y' | null; index: number; outer: number; panel: HTMLElement | null; panelTop: number; panelMax: number } | null = null
    const blocked = () => document.body.style.overflow === 'hidden' || !!document.querySelector('dialog[open],.project-preview,[aria-modal=true]')
    const quiet = () => root.dataset.skyMotion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches
    const nearest = () => sections.reduce((best, section, i) => Math.abs(sceneScrollTop(section) - scrollY) < Math.abs(sceneScrollTop(sections[best]) - scrollY) ? i : best, 0)
    const panelAt = (target: EventTarget | null) => {
      let element = target instanceof Element ? target : null
      while (element && element.tagName !== 'SECTION') {
        if (element instanceof HTMLElement && element.scrollHeight > element.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(element).overflowY)) return element
        element = element.parentElement
      }
      return null
    }
    const mark = (index: number) => { current = index; root.dataset.activeChapter = sections[index]?.id || 'home' }
    const align = (index: number, transition = false) => {
      clearTimeout(settleTimer)
      index = Math.max(0, Math.min(sections.length - 1, index))
      const changed = index !== current
      mark(index); wheelTotal = 0
      lockedUntil = performance.now() + (quiet() ? 220 : 780)
      if (transition && changed) scrollToSection(SELECTORS[index])
      else window.scrollTo({ top: sceneScrollTop(sections[index]), behavior: quiet() ? 'instant' : 'smooth' })
    }
    const settle = () => {
      clearTimeout(settleTimer)
      settleTimer = window.setTimeout(() => {
        if (blocked() || touch || performance.now() < lockedUntil) return
        const index = nearest()
        mark(index)
        if (Math.abs(scrollY - sceneScrollTop(sections[index])) > 1) align(index)
      }, Math.max(180, lockedUntil - performance.now() + 32))
    }
    const wheel = (event: WheelEvent) => {
      if (blocked() || event.ctrlKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1)
      const panel = panelAt(event.target)
      if (panel && (delta > 0 ? panel.scrollTop < panel.scrollHeight - panel.clientHeight - 2 : panel.scrollTop > 2)) {
        event.preventDefault(); panel.scrollTop += delta; wheelTotal = 0; return
      }
      event.preventDefault()
      const now = performance.now(), gap = now - lastWheel
      lastWheel = now
      if (now < lockedUntil) return
      if (gap > 220) { wheelTotal = 0; mark(nearest()) }
      wheelTotal += delta
      const threshold = Math.min(160, Math.max(72, innerHeight * .13))
      if (Math.abs(wheelTotal) >= threshold) align(current + Math.sign(wheelTotal), true)
      else {
        window.scrollTo({ top: sceneScrollTop(sections[current]) + Math.sign(wheelTotal) * Math.min(36, Math.abs(wheelTotal) * .3), behavior: 'instant' })
        clearTimeout(settleTimer)
        settleTimer = window.setTimeout(() => { if (!blocked()) align(current) }, 180)
      }
    }
    const startTouch = (event: TouchEvent) => {
      if (blocked() || event.touches.length !== 1) { touch = null; return }
      clearTimeout(settleTimer)
      const p = event.touches[0], panel = panelAt(event.target)
      touch = { x: p.clientX, y: p.clientY, lastX: p.clientX, lastY: p.clientY, axis: null, index: performance.now() < lockedUntil ? current : nearest(), outer: scrollY, panel, panelTop: panel?.scrollTop || 0, panelMax: panel ? panel.scrollHeight - panel.clientHeight : 0 }
    }
    const moveTouch = (event: TouchEvent) => {
      if (!touch || event.touches.length !== 1) return
      touch.lastX = event.touches[0].clientX; touch.lastY = event.touches[0].clientY
      const dy = touch.y - touch.lastY, dx = touch.x - touch.lastX
      // The first clear direction owns the whole gesture, so a drag that starts sideways (rotating the
      // 3D store) never becomes a chapter change when the finger drifts diagonally. Native panning on
      // the store itself is already off (touch-action: none); sideways gestures elsewhere stay native.
      if (!touch.axis && Math.abs(dx) + Math.abs(dy) > 8) touch.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
      if (touch.axis === 'x') return
      const canRead = touch.panel && (dy > 0 ? touch.panelTop < touch.panelMax - 2 : touch.panelTop > 2)
      // Leave article scrolling native; stop page inertia at chapter edges.
      if (!canRead && Math.abs(dy) > 8 && event.cancelable) event.preventDefault()
    }
    const endTouch = (event: TouchEvent) => {
      const gesture = touch; touch = null
      if (!gesture || blocked() || event.touches.length) return
      const last = event.changedTouches[0]
      if (last) { gesture.lastX = last.clientX; gesture.lastY = last.clientY }
      const dy = gesture.y - gesture.lastY, dx = gesture.x - gesture.lastX
      if ((gesture.axis ?? (Math.abs(dx) > Math.abs(dy) ? 'x' : 'y')) === 'x' || Math.abs(dy) < 8) { settle(); return }
      const readingRoom = gesture.panel ? Math.max(0, dy > 0 ? gesture.panelMax - gesture.panelTop : gesture.panelTop) : 0
      const cross = Math.abs(dy) - readingRoom >= 48
      if (readingRoom > 2 && !cross) { if (Math.abs(scrollY - gesture.outer) > 2) align(gesture.index); return }
      if (cross && gesture.panel) gesture.panel.scrollTop = dy > 0 ? gesture.panel.scrollHeight : 0
      window.scrollTo({ top: scrollY, behavior: 'instant' })
      mark(gesture.index); align(gesture.index + (cross ? Math.sign(dy) : 0), cross)
    }
    const cancelTouch = () => { touch = null; settle() }
    const key = (event: KeyboardEvent) => {
      if (blocked() || event.altKey || event.ctrlKey || event.metaKey || event.target instanceof Element && event.target.closest('input,textarea,select,button,a,summary,[role=tab],[contenteditable=true]')) return
      const direction = event.key === ' ' && event.shiftKey ? -1 : ['PageDown', 'ArrowDown', ' '].includes(event.key) ? 1 : ['PageUp', 'ArrowUp'].includes(event.key) ? -1 : 0
      if (!direction && !['Home', 'End'].includes(event.key)) return
      const panel = panelAt(event.target) || sections[current].querySelector<HTMLElement>('[data-scene-scroll]')
      if (panel && direction && (direction > 0 ? panel.scrollTop < panel.scrollHeight - panel.clientHeight - 2 : panel.scrollTop > 2)) { event.preventDefault(); panel.scrollTop += direction * panel.clientHeight * .7; return }
      event.preventDefault()
      if (performance.now() >= lockedUntil) { mark(nearest()); align(event.key === 'Home' ? 0 : event.key === 'End' ? sections.length - 1 : current + direction, true) }
    }
    const resize = () => {
      cancelAnimationFrame(resizeFrame)
      resizeFrame = requestAnimationFrame(() => { if (!touch) window.scrollTo({ top: sceneScrollTop(sections[current]), behavior: 'instant' }) })
    }
    const navigate = (event: Event) => {
      const href = (event as CustomEvent<{ href: string }>).detail?.href
      const target = href ? document.querySelector(href)?.closest('section') : null
      const index = target ? sections.indexOf(target as HTMLElement) : -1
      if (index >= 0) { mark(index); wheelTotal = 0; clearTimeout(settleTimer); lockedUntil = performance.now() + (quiet() ? 220 : 780) }
    }
    mark(nearest()); resize()
    window.addEventListener('wheel', wheel, { passive: false })
    window.addEventListener('touchstart', startTouch, { passive: true }); window.addEventListener('touchmove', moveTouch, { passive: false })
    window.addEventListener('touchend', endTouch, { passive: true }); window.addEventListener('touchcancel', cancelTouch, { passive: true })
    window.addEventListener('scroll', settle, { passive: true }); window.addEventListener('resize', resize); window.addEventListener('keydown', key)
    window.addEventListener('portfolio:navigate', navigate)
    return () => {
      clearTimeout(settleTimer); cancelAnimationFrame(resizeFrame)
      window.removeEventListener('wheel', wheel); window.removeEventListener('touchstart', startTouch); window.removeEventListener('touchmove', moveTouch)
      window.removeEventListener('touchend', endTouch); window.removeEventListener('touchcancel', cancelTouch)
      window.removeEventListener('scroll', settle); window.removeEventListener('resize', resize); window.removeEventListener('keydown', key)
      window.removeEventListener('portfolio:navigate', navigate)
      delete root.dataset.sceneSnap; delete root.dataset.activeChapter
    }
  }, [presentation])
  return null
}
