'use client'

import { useId, useState, type KeyboardEvent } from 'react'
import { ArrowDownRight, ArrowUpRight, ChevronDown } from 'lucide-react'
import FadeIn from './FadeIn'
import { personalInfo, experience } from '@/lib/data'
import { useLanguage } from '@/lib/i18n'
import { scrollToSection } from '@/lib/scrollToSection'

export default function About() {
  const { t } = useLanguage()
  const [selected, setSelected] = useState('fde')
  const id = useId()
  const focus = t.about.roleFocus
  const role = focus.roles.find(item => item.id === selected) || focus.roles[0]
  const onKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next = index
    if (event.key === 'ArrowRight') next = (index + 1) % focus.roles.length
    else if (event.key === 'ArrowLeft') next = (index + focus.roles.length - 1) % focus.roles.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = focus.roles.length - 1
    else return
    event.preventDefault()
    setSelected(focus.roles[next].id)
    document.getElementById(`${id}-tab-${focus.roles[next].id}`)?.focus()
  }
  return (
    <section id="about" className="relative py-24 md:py-32 px-6">
      <div className="max-w-6xl mx-auto" data-scene-scroll>
        <FadeIn><div className="section-divider"><span className="section-label">{t.about.sectionLabel}</span></div></FadeIn>
        <div className="about-overview-grid grid md:grid-cols-5 gap-10 md:gap-14 items-stretch">
          <FadeIn direction="left" className="md:col-span-2 md:h-full">
            <div className="about-identity-card md:h-full rounded-2xl border border-gold/20 bg-surface-card p-6 md:p-7">
              <div className="flex items-center justify-between gap-4 mb-6">
                <span className="w-11 h-11 flex items-center justify-center rounded-xl border border-gold/30 bg-gold/5 font-mono font-semibold text-gold">XZ</span>
                <span className="text-[10px] text-white/40 font-mono">{personalInfo.location}</span>
              </div>
              <p className="text-xl font-semibold text-white">{personalInfo.name}</p>
              <p className="text-sm text-gold mt-1">{t.about.title}</p>
              <p className="text-xs text-white/40 mt-2">Stout · {experience.period}</p>
              <div className="mt-7 border-t border-white/10 pt-5">
                <p className="text-[9px] font-mono tracking-[.15em] text-white/35 mb-5">{t.about.identityLabel}</p>
                <ol className="grid grid-cols-3 gap-3 md:block md:space-y-5">
                  {t.about.workflow.map((step, i) => <li key={step.title} className="flex flex-col md:flex-row gap-2 md:gap-3">
                    <span className="font-mono text-[10px] text-gold/60 pt-1">0{i + 1}</span>
                    <div><p className="text-xs md:text-sm text-white/85">{step.title}</p><p className="hidden md:block mt-1 text-xs leading-relaxed text-white/45">{step.desc}</p></div>
                  </li>)}
                </ol>
              </div>
            </div>
          </FadeIn>
          <div className="about-summary-card cinema-reading-panel md:col-span-3 space-y-6">
            <FadeIn><h2 className="text-3xl md:text-4xl font-bold leading-tight tracking-tight">{t.about.headingPre}<span className="gold-gradient">{t.about.headingGold}</span>{t.about.headingMid}<span className="text-white">{t.about.headingWhite}</span></h2></FadeIn>
            <FadeIn delay={.1}><p className="text-white/65 text-base leading-relaxed">{t.about.summary}</p></FadeIn>
            <FadeIn delay={.15}><p className="text-white/45 text-sm leading-relaxed">{t.about.bioPre}{' '}<span className="text-gold font-medium">{t.about.bioFlux}</span>{' '}{t.about.bioSuffix}</p></FadeIn>
            <FadeIn delay={.2}>
              <dl className="grid grid-cols-3 gap-3 pt-5 border-t border-white/10">
                {t.about.stats.map(stat => <div key={stat.label} className="min-w-0"><dd className="text-2xl md:text-3xl font-semibold gold-gradient">{stat.value}</dd><dt className="text-xs text-white/75 mt-2 leading-snug">{stat.label}</dt><dd className="text-[10px] text-white/35 mt-1.5 leading-relaxed">{stat.sub}</dd></div>)}
              </dl>
            </FadeIn>
          </div>
        </div>
        <FadeIn delay={.1}>
          <details className="role-focus group mt-6 rounded-2xl bg-surface-card border border-white/10" data-role-focus>
            <summary className="list-none cursor-pointer flex items-center justify-between gap-4 p-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold rounded-2xl [&::-webkit-details-marker]:hidden">
              <span><span className="block text-sm font-medium text-white/85">{focus.label}</span><span className="block text-xs text-white/40 mt-1.5">{focus.hint}</span></span>
              <ChevronDown size={17} aria-hidden="true" className="shrink-0 text-gold/70 transition-transform group-open:rotate-180" />
            </summary>
            <div className="role-focus-content p-5 pt-0 md:p-7 md:pt-0">
            <div className="flex justify-end mb-6">
              <div className="grid grid-cols-2 sm:flex gap-1 rounded-xl bg-black/20 p-1" role="tablist" aria-label={focus.label}>
                {focus.roles.map((item, i) => <button key={item.id} type="button" role="tab" id={`${id}-tab-${item.id}`} aria-selected={selected === item.id} aria-controls={`${id}-panel`} tabIndex={selected === item.id ? 0 : -1} onKeyDown={event => onKey(event, i)} onClick={() => setSelected(item.id)} className={`px-4 py-2.5 rounded-lg text-xs transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold ${selected === item.id ? 'bg-gold/10 text-gold shadow-[inset_0_0_0_1px_rgba(201,168,76,.25)]' : 'text-white/45 hover:text-white/80'}`}>{item.label}</button>)}
              </div>
            </div>
            <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${role.id}`} tabIndex={0} className="grid md:grid-cols-5 gap-6 md:gap-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold rounded-lg">
              <div className="md:col-span-2"><h3 className="text-xl md:text-2xl font-semibold tracking-tight text-white">{role.title}</h3><p className="text-sm text-white/55 leading-relaxed mt-3">{role.summary}</p><div className="flex flex-wrap gap-2 mt-4">{role.stack.map(skill => <span key={skill} className="text-[10px] text-gold/75 bg-gold/5 border border-gold/15 rounded-md px-2 py-1">{skill}</span>)}</div></div>
              <div className="md:col-span-3"><ul className="space-y-3">{role.evidence.map(point => <li key={point} className="flex gap-3 text-sm leading-relaxed text-white/65"><ArrowDownRight aria-hidden="true" size={15} className="shrink-0 text-gold/60 mt-1" /><span>{point}</span></li>)}</ul><button type="button" onClick={() => {
                const target = document.getElementById(`experience-${role.experienceId}`) as HTMLDetailsElement | null
                if (target) { target.open = true; target.querySelector('summary')?.focus({ preventScroll: true }) }
                scrollToSection(`#experience-${role.experienceId}`)
              }} className="inline-flex items-center gap-2 text-xs text-gold mt-5 py-2 hover:text-gold-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold">{role.linkLabel}<ArrowUpRight size={13} aria-hidden="true" /></button></div>
            </div>
            </div>
          </details>
        </FadeIn>
      </div>
    </section>
  )
}
