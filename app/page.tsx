import Navigation from '@/components/Navigation'
import Hero from '@/components/Hero'
import About from '@/components/About'
import Experience from '@/components/Experience'
import Skills from '@/components/Skills'
import Projects from '@/components/Projects'
import Education from '@/components/Education'
import Contact from '@/components/Contact'
import LiquidEtherGlobal from '@/components/LiquidEtherGlobal'
import HeroAtmosphere from '@/components/HeroAtmosphere'
import SkyStartup from '@/components/SkyStartup'

export default function Home() {
  return (
    <main className="relative bg-bg">
      <SkyStartup />
      <noscript><style>{`html:has(.sky-startup){overflow:auto!important}.sky-startup{display:none!important}.portfolio-entrance,.scene-controls{opacity:1!important;visibility:visible!important;transform:none!important}html:not([data-sky-ready]) .portfolio-entrance *{visibility:revert!important}`}</style></noscript>
      <HeroAtmosphere />
      <LiquidEtherGlobal />
      <div className="portfolio-entrance relative" style={{ zIndex: 10 }}>
        <Navigation />
        <Hero />
        <div className="relative bg-bg">
          <About />
          <Experience />
          <Skills />
          <Projects />
          <Education />
          <Contact />
        </div>
      </div>
    </main>
  )
}
