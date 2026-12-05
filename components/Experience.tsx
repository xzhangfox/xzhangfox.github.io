'use client'

import { ChevronDown, Factory, Gauge, Network, Files, LineChart, Rocket } from 'lucide-react'
import FadeIn from './FadeIn'
import { experience } from '@/lib/data'
import { useLanguage } from '@/lib/i18n'

const icons = { manufacturing: Factory, performance: Gauge, analytics: Network, documents: Files, valuation: LineChart, delivery: Rocket }

export default function Experience() {
  const { t, language } = useLanguage()
  const bullets = experience.bullets.map((item, i) => ({ ...item, ...t.experience.bullets[i] }))
  return (
    <section id="experience" className="relative py-24 md:py-32 px-6">
      <div className="max-w-6xl mx-auto" data-scene-scroll>
        <FadeIn><div className="section-divider"><span className="section-label">{t.experience.sectionLabel}</span></div></FadeIn>
        <div className="grid md:grid-cols-5 gap-10 md:gap-14 items-start">
          <FadeIn direction="left" className="md:col-span-2">
            <h2 className="text-3xl md:text-4xl font-bold leading-tight tracking-tight mb-5">{t.experience.headingLine1}<br /><span className="gold-gradient">{t.experience.headingGold}</span></h2>
            <p className="text-white/45 text-sm leading-relaxed">{t.experience.subDesc}</p>
            <div className="mt-7 rounded-xl bg-surface-card border border-gold/20 p-5">
              <div className="flex items-center justify-between gap-3"><p className="text-white font-semibold flex items-center gap-3"><img src="/logos/stout.svg" alt="" width="25" height="31" className="shrink-0" />{experience.company}</p><span className="text-[10px] text-green-300/80 bg-green-500/5 border border-green-500/15 px-2 py-1 rounded-md">{t.experience.currentBadge}</span></div>
              <p className="text-sm text-gold mt-3">{t.experience.role}</p>
              <p className="text-xs text-white/45 mt-3">{experience.period}</p>
              <p className="text-xs text-white/35 mt-1">{experience.location}</p>
            </div>
          </FadeIn>
          <div className="md:col-span-3 space-y-3">
            {bullets.map((bullet, i) => { const Icon = icons[bullet.id as keyof typeof icons] || Rocket; return (
              <FadeIn key={bullet.id} delay={Math.min(i * .035, .15)}>
                <details id={`experience-${bullet.id}`} name="enterprise-work" className="group scroll-mt-24 rounded-xl border border-white/10 bg-surface-card overflow-hidden open:border-gold/25">
                  <summary className="list-none cursor-pointer p-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-[-3px] [&::-webkit-details-marker]:hidden">
                    <span className="flex items-center justify-between gap-4"><span className="flex items-center gap-3"><span className="experience-icon text-gold shrink-0" aria-hidden="true"><Icon size={18} strokeWidth={1.5} /></span><span className="text-[15px] leading-snug font-medium text-white/90">{bullet.title}</span></span><ChevronDown aria-hidden="true" size={16} className="shrink-0 text-gold/60 transition-transform group-open:rotate-180" /></span>
                  </summary>
                  <div className="px-5 pb-5 pt-4 border-t border-white/5">
                    <p className="text-xs leading-relaxed text-gold/80 mb-3">{bullet.impact}</p>
                    <p className="text-[9px] font-mono tracking-wide text-white/30 mb-3">{bullet.roles.join(' / ')} · {t.experience.detailsLabel}</p>
                    <p className="text-sm leading-[1.85] text-white/55">{bullet.desc}</p>
                    <ul aria-label={language === 'zh' ? '相关技术' : 'Technologies'} className="mt-4 flex flex-wrap gap-2">{bullet.tech.map(tech => <li key={tech} className="text-[10px] text-white/45 border border-white/10 rounded-md px-2 py-1">{tech}</li>)}</ul>
                  </div>
                </details>
              </FadeIn>
            )})}
          </div>
        </div>
      </div>
    </section>
  )
}
