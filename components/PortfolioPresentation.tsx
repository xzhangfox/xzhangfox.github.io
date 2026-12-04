'use client'

import dynamic from 'next/dynamic'
import { usePresentation } from '@/lib/presentation'
import HeroAtmosphere from './HeroAtmosphere'
import LiquidEtherGlobal from './LiquidEtherGlobal'

const CinemaStage = dynamic(() => import('./CinemaStage'), { ssr: false })
export default function PortfolioPresentation() {
  const { presentation, hydrated } = usePresentation()
  if (!hydrated) return null
  return <><HeroAtmosphere controls={presentation === 'galaxy'} />{presentation === 'galaxy' ? <LiquidEtherGlobal /> : <CinemaStage />}</>
}
