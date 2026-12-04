'use client'

import { useEffect, useState } from 'react'
import { useLanguage } from '@/lib/i18n'

// Inline SVG and CSS keep the opening independent of the sky engine.
export default function SkyStartup() {
  const { language } = useLanguage()
  const [dismissed, setDismissed] = useState(false)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const root = document.documentElement
    const content = document.querySelectorAll<HTMLElement>('.portfolio-entrance,.scene-controls')
    content.forEach(element => { element.inert = !root.hasAttribute('data-sky-ready') })
    const finish = () => {
      if (!root.hasAttribute('data-sky-ready') || timer !== undefined) return
      content.forEach(element => { element.inert = false })
      // Keep the wings moving throughout the dissolve, then remove the overlay.
      timer = setTimeout(() => setDismissed(true), 1100)
    }
    const observer = new MutationObserver(finish)
    observer.observe(root, { attributes: true, attributeFilter: ['data-sky-ready'] })
    finish()
    return () => { observer.disconnect(); clearTimeout(timer); content.forEach(element => { element.inert = false }) }
  }, [])
  if (dismissed) return null
  return (
    <div className="sky-startup" role="status" aria-live="polite">
      <span className="sr-only">{language === 'zh' ? '正在准备天空' : 'Preparing the sky'}</span>
      <div className="sky-startup-flight">
        <div className="sky-startup-drift">
        <svg className="sky-startup-morpho" viewBox="0 0 160 130" fill="none" aria-hidden="true">
          <defs>
            <radialGradient id="startup-blue" cx="0" cy="0" r="1" gradientTransform="translate(80 55) scale(72 65)" gradientUnits="userSpaceOnUse">
              <stop stopColor="#08255c" /><stop offset=".42" stopColor="#177bd9" /><stop offset=".73" stopColor="#62d9fa" /><stop offset="1" stopColor="#135bb6" />
            </radialGradient>
            <g id="startup-wing">
              <path d="M78 54C63 30 34 9 8 8C4 27 15 49 25 62C10 77 24 111 49 120C65 123 75 95 79 70Z" fill="#102342" />
              <path d="M76 54C59 32 36 17 16 15C15 31 24 48 34 59L73 65C49 60 30 67 26 77C28 91 37 108 50 112C62 109 70 87 76 66Z" fill="url(#startup-blue)" />
              <path d="M75 57L20 20M74 60L26 42M73 69L31 79M73 73L46 106" stroke="#133f79" strokeOpacity=".4" strokeWidth="1.2" />
              <g fill="#d6f1ff" opacity=".85"><circle cx="13" cy="19" r="1.7" /><circle cx="16" cy="29" r="1.5" /><circle cx="20" cy="39" r="1.3" /><circle cx="29" cy="91" r="1.2" /><circle cx="36" cy="103" r="1.3" /><circle cx="47" cy="115" r="1.4" /></g>
            </g>
          </defs>
          <g className="sky-startup-wing"><use href="#startup-wing" /></g>
          <g className="sky-startup-wing sky-startup-wing-right"><use href="#startup-wing" transform="translate(160 0) scale(-1 1)" /></g>
          <path d="M78 47Q74 26 68 23M82 47Q86 26 92 23" stroke="#182d43" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M78 60Q69 63 75 75M82 60Q91 63 85 75M78 65Q70 75 76 82M82 65Q90 75 84 82" stroke="#25364a" strokeWidth="1.1" strokeLinecap="round" />
          <g className="sky-startup-abdomen"><ellipse cx="80" cy="72" rx="2.8" ry="23" fill="#25384b" /><path d="M78 77H82M78 82H82M79 87H81" stroke="#a5bbc3" strokeWidth=".6" /></g>
          <ellipse cx="80" cy="57" rx="3.6" ry="10" fill="#172b41" /><ellipse cx="80" cy="46" rx="3.8" ry="4" fill="#172b41" />
        </svg>
        </div>
      </div>
    </div>
  )
}
