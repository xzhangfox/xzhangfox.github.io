'use client'

import { useEffect, useState } from 'react'
import { useLanguage } from '@/lib/i18n'
import GalaxyIntro from './GalaxyIntro'

// The plain frosted pane can paint before the sky engine loads.
export default function SkyStartup() {
  const { language } = useLanguage()
  const [dismissed, setDismissed] = useState(false)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const root = document.documentElement
    const content = document.querySelectorAll<HTMLElement>('.portfolio-entrance,.scene-controls')
    content.forEach(element => { element.inert = !root.hasAttribute('data-sky-ready') })
    const finish = () => {
      // Galaxy's opening sequence holds the pane until it has warped out.
      if (!root.hasAttribute('data-sky-ready') || root.dataset.galaxyIntro === 'playing' || timer !== undefined) return
      content.forEach(element => { element.inert = false })
      // Remove the pane after the complete interface has dissolved into view.
      timer = setTimeout(() => setDismissed(true), 1100)
    }
    const observer = new MutationObserver(finish)
    observer.observe(root, { attributes: true, attributeFilter: ['data-sky-ready', 'data-galaxy-intro'] })
    finish()
    return () => { observer.disconnect(); clearTimeout(timer); content.forEach(element => { element.inert = false }) }
  }, [])
  if (dismissed) return null
  return (
    <div className="sky-startup" role="status" aria-live="polite">
      <GalaxyIntro />
      <span className="sr-only">{language === 'zh' ? '正在准备天空' : 'Preparing the sky'}</span>
    </div>
  )
}
