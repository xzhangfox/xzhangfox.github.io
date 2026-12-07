'use client'

import { ArrowDown, ArrowUpRight } from 'lucide-react'
import { scrollToSection } from '@/lib/scrollToSection'
import { useLanguage } from '@/lib/i18n'

export default function Hero() {
  const { t, language } = useLanguage()
  return (
    <section data-home-hero className="sky-hero">
      <div className="sky-hero-content" data-scene-scroll>
        <p className="sky-eyebrow">{t.hero.eyebrow} <span aria-hidden="true">/</span> {language === 'zh' ? '尔湾，加州' : 'IRVINE, CA'}</p>
        <h1 className="sky-name" aria-label="Xi Zhang">
          <span data-sky-word>XI</span><span data-sky-word>ZHANG</span>
        </h1>
        {/* Galaxy only (CSS): the name and title as a scrolling projection under the mothership. */}
        <div className="holo" aria-hidden="true">
          <div className="holo-beam" />
          <div className="holo-panel">
            <div className="holo-meta"><span>{language === 'zh' ? '身份档案' : 'PERSONNEL FILE'}</span><span>XZ-0001</span></div>
            {[0, 1].map(row => (
              <div key={row} className={row ? 'holo-track holo-title' : 'holo-track holo-name'}>
                <div className="holo-run">
                  {[0, 1].map(copy => <span key={copy}>{(row ? [t.hero.eyebrow, language === 'zh' ? '尔湾，加州' : 'IRVINE, CA'] : ['XI ZHANG', '张汐']).map(text => <b key={text}>{text}</b>)}</span>)}
                </div>
              </div>
            ))}
          </div>
        </div>
        <p className="sky-intro">{t.hero.intro}</p>
        <p className="sky-description">{t.hero.description}</p>
        <div className="sky-actions">
          <button className="sky-primary" onClick={() => scrollToSection('#projects')}>
            {t.hero.viewProjects}<ArrowUpRight size={16} aria-hidden="true" />
          </button>
          <button className="sky-secondary" onClick={() => scrollToSection('#contact')}>
            {t.hero.getInTouch}
          </button>
        </div>
      </div>
      <button className="sky-scroll" onClick={() => scrollToSection('#about')} aria-label={language === 'zh' ? '了解更多' : 'Explore more'}>
        <span>{t.hero.scroll}</span><ArrowDown size={14} aria-hidden="true" />
      </button>
    </section>
  )
}
