import {themeBootstrap} from '../flux-ui/bootstrap';
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { JetBrains_Mono } from 'next/font/google'
import { LanguageProvider } from '@/lib/i18n'
import { PresentationProvider } from '@/lib/presentation'
import './globals.css'
import './cinema.css'
import './resume.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Xi Zhang — Full-stack Data Scientist & AI Engineer',
  description: 'Full-stack Data Scientist at Stout. Manufacturing optimization, governed AI, reliable data pipelines and reproducible modeling. Explore experience relevant to FDE, DS, DE and AI Engineering.',
  keywords: ['Xi Zhang', 'Full-stack Data Scientist', 'Forward Deployed Engineer', 'Data Engineer', 'AI Engineer', 'RAG', 'MCP', 'Python', 'SQL', 'Gurobi', 'DuckDB'],
  authors: [{ name: 'Xi Zhang' }],
  openGraph: {
    title: 'Xi Zhang — Full-stack Data Scientist & AI Engineer',
    description: 'Business workflows, applied models and governed AI—delivered as working systems.',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" data-theme="sky" suppressHydrationWarning className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <head><script dangerouslySetInnerHTML={{__html:themeBootstrap + `;try{var ps=new URLSearchParams(location.search).get('style')||localStorage.getItem('portfolio-presentation');document.documentElement.dataset.presentation=ps==='galaxy'?'galaxy':'depends'}catch(e){document.documentElement.dataset.presentation='depends'}`}} /></head>
      <body className="font-sans bg-bg text-white antialiased">
        <LanguageProvider><PresentationProvider>{children}</PresentationProvider></LanguageProvider>
      </body>
    </html>
  )
}
