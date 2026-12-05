const NAV_H = 64 // the fixed header (h-16)

export function sceneScrollTop(target: Element) {
  const section = target.closest('section') || target, box = section.getBoundingClientRect()
  return Math.max(0, scrollY + box.top + (box.height - innerHeight) / 2)
}

export function revealSceneTarget(target: Element) {
  const section = target.closest('section') || target
  const panel = target === section ? section.querySelector<HTMLElement>('[data-scene-scroll]') : target.closest<HTMLElement>('[data-scene-scroll]')
  if (panel) panel.scrollTo({ top: target === section ? 0 : panel.scrollTop + target.getBoundingClientRect().top - panel.getBoundingClientRect().top - 16, behavior: 'instant' })
}

/** Smooth-scrolls to a page section. #projects is framed around the Flux
 *  Galaxy itself — its bottom edge on the viewport's bottom edge, as long as
 *  that still leaves the section heading visible below the fixed header —
 *  rather than the section's top padding, which left the galaxy cut off. */
export function scrollToSection(href: string) {
  if (document.documentElement.dataset.presentation === 'depends' || document.documentElement.dataset.sceneSnap === 'true') {
    const event = new CustomEvent('portfolio:navigate', { cancelable: true, detail: { href } })
    if (!window.dispatchEvent(event)) return
  }
  const el = document.querySelector(href)
  if (!el) return
  if (document.documentElement.dataset.sceneSnap === 'true') {
    window.scrollTo({ top: sceneScrollTop(el), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
    revealSceneTarget(el)
    return
  }
  const galaxy = href === '#projects' ? document.getElementById('flux-galaxy') : null
  const heading = el.querySelector('h2')
  if (!galaxy || !heading) {
    el.scrollIntoView({ behavior: 'smooth' })
    return
  }
  const fitGalaxy = galaxy.getBoundingClientRect().bottom - window.innerHeight
  const keepHeading = heading.getBoundingClientRect().top - NAV_H - 12
  window.scrollTo({ top: window.scrollY + Math.min(fitGalaxy, keepHeading), behavior: 'smooth' })
}
