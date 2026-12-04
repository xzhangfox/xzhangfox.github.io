'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

export type Presentation = 'galaxy' | 'cinema'
const KEY = 'portfolio-presentation'
const Context = createContext<{ presentation: Presentation; hydrated: boolean; setPresentation(value: Presentation): void } | null>(null)
export function PresentationProvider({ children }: { children: ReactNode }) {
  const [presentation, setValue] = useState<Presentation>('cinema')
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => {
    const preview = new URLSearchParams(location.search).get('style')
    let value: Presentation = 'cinema'
    try { const saved = localStorage.getItem(KEY); if (saved === 'galaxy' || saved === 'cinema') value = saved } catch {}
    if (preview === 'galaxy' || preview === 'cinema') value = preview
    document.documentElement.dataset.presentation = value
    setValue(value); setHydrated(true)
  }, [])
  const setPresentation = (value: Presentation) => {
    document.documentElement.dataset.presentation = value
    setValue(value)
    try { localStorage.setItem(KEY, value) } catch {}
    const url = new URL(location.href)
    if (url.searchParams.has('style')) { url.searchParams.delete('style'); history.replaceState(null, '', url) }
  }
  return <Context.Provider value={{ presentation, hydrated, setPresentation }}>{children}</Context.Provider>
}
export function usePresentation() {
  const value = useContext(Context)
  if (!value) throw new Error('PresentationProvider is required')
  return value
}
