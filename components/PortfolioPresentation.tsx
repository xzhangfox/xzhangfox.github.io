'use client'

import dynamic from 'next/dynamic'
import { usePresentation } from '@/lib/presentation'
import HeroAtmosphere from './HeroAtmosphere'
import MothershipHero from './MothershipHero'
import LiquidEtherGlobal from './LiquidEtherGlobal'
import SceneChapters from './SceneChapters'

const CinemaStage = dynamic(() => import('./CinemaStage'), { ssr: false })
export default function PortfolioPresentation() {
  const { presentation, hydrated } = usePresentation()
  if (!hydrated) return null
  return <><SceneChapters />{presentation === 'galaxy' ? <><MothershipHero /><LiquidEtherGlobal /></> : <><HeroAtmosphere /><CinemaStage /></>}</>
}
