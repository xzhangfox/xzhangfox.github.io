'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowLeft, ChevronLeft, ChevronRight, Download, Loader2, Maximize2, Minus, Plus, Printer } from 'lucide-react'
import { useLanguage } from '@/lib/i18n'

type Page = { src: string; width: number; height: number; text: string; links?: { href: string; x: number; y: number; width: number; height: number }[] }
type Resume = { pages: Page[] }

export default function ResumeViewer({ onClose }: { onClose: () => void }) {
  const { language } = useLanguage(), zh = language === 'zh'
  const pdf = zh ? '/Resume-zh.pdf' : '/Resume.pdf'
  const [doc, setDoc] = useState<Resume | null>(null), [page, setPage] = useState(0)
  const [zoom, setZoom] = useState(1), [fit, setFit] = useState<'width' | 'page' | null>('width')
  const [loading, setLoading] = useState(true), [error, setError] = useState(false), [retry, setRetry] = useState(0), [printing, setPrinting] = useState(false)
  const root = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null), paper = useRef<HTMLElement>(null), back = useRef<HTMLButtonElement>(null), printPages = useRef<HTMLDivElement>(null), alive = useRef(true)
  const close = useRef(onClose); close.current = onClose
  const current = doc?.pages[page]

  useEffect(() => {
    alive.current = true
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null, overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'; back.current?.focus({ preventScroll: true })
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); close.current(); return }
      if (event.key !== 'Tab') return
      const controls = [...(root.current?.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],[tabindex="0"]') || [])].filter(el => el.getClientRects().length)
      const first = controls[0], last = controls[controls.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
    }
    window.addEventListener('keydown', key)
    return () => {
      alive.current = false; window.removeEventListener('keydown', key); document.body.style.overflow = overflow
      const target = opener?.isConnected ? opener : document.querySelector<HTMLButtonElement>('.portfolio-glass-header button')
      target?.focus({ preventScroll: true })
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    setDoc(null); setPage(0); setError(false); setLoading(true); setFit('width')
    void fetch('/resume/manifest.json', { signal: controller.signal }).then(response => {
      if (!response.ok) throw new Error('Resume unavailable')
      return response.json()
    }).then(data => {
      const resume: Resume = data[language]
      if (!resume?.pages?.length || resume.pages.some(p => !p.src.startsWith('/resume/') || !(p.width > 0 && p.height > 0))) throw new Error('Invalid resume')
      setDoc(resume)
    }).catch(error => { if (error.name !== 'AbortError') { setError(true); setLoading(false) } })
    return () => controller.abort()
  }, [language, retry])

  useEffect(() => {
    const element = stage.current
    if (!element || !current || !fit) return
    const update = () => {
      const width = (element.clientWidth - 40) / (current.width * 4 / 3)
      const height = (element.clientHeight - 40) / (current.height * 4 / 3)
      setZoom(Math.max(.15, Math.min(fit === 'page' ? Math.min(width, height) : width, fit === 'width' ? 1 : 1.5)))
    }
    update(); const observer = new ResizeObserver(update); observer.observe(element)
    return () => observer.disconnect()
  }, [current, fit])

  const choosePage = (next: number) => {
    if (!doc || next < 0 || next >= doc.pages.length || next === page) return
    setLoading(true); setError(false); setPage(next); stage.current?.scrollTo({ top: 0, left: 0 })
  }
  const changeZoom = (next: number) => {
    next = Math.max(.15, Math.min(3, next))
    const scroll = stage.current, sheet = paper.current
    const viewport = scroll?.getBoundingClientRect(), previous = sheet?.getBoundingClientRect()
    const x = viewport && previous ? (viewport.left + viewport.width / 2 - previous.left) / zoom : 0
    const y = viewport && previous ? (viewport.top + viewport.height / 2 - previous.top) / zoom : 0
    setFit(null); setZoom(next)
    requestAnimationFrame(() => {
      if (!alive.current || !scroll || !sheet || !viewport) return
      const rect = sheet.getBoundingClientRect()
      scroll.scrollLeft += rect.left + x * next - viewport.left - viewport.width / 2
      scroll.scrollTop += rect.top + y * next - viewport.top - viewport.height / 2
    })
  }
  const print = async () => {
    setPrinting(true)
    try {
      await Promise.all([...printPages.current!.querySelectorAll('img')].map(image => image.decode()))
      if (alive.current) window.print()
    } catch { if (alive.current) setError(true) }
    finally { if (alive.current) setPrinting(false) }
  }
  const fitLabel = fit === 'page' ? (zh ? '适应宽度' : 'Fit width') : (zh ? '适应整页' : 'Fit page')

  return createPortal(<div ref={root} className="resume-viewer" role="dialog" aria-modal="true" aria-labelledby="resume-title" data-resume-language={language}>
    <div className="resume-shell">
      <header className="resume-header resume-chrome">
        <button ref={back} type="button" className="resume-back" onClick={onClose}><ArrowLeft size={17} aria-hidden="true" /><span>{zh ? '返回主页' : 'Back to portfolio'}</span></button>
        <div className="resume-heading"><span className="resume-kicker">XI ZHANG · {zh ? '个人档案' : 'PROFILE'}</span><h2 id="resume-title">{zh ? '个人简历' : 'Résumé'}</h2></div>
        <div className="resume-file-actions">
          <a href={pdf} download={`Xi-Zhang-Resume${zh ? '-zh' : ''}.pdf`} aria-label={zh ? '下载简历' : 'Download resume'}><Download size={17} aria-hidden="true" /><span>{zh ? '下载' : 'Download'}</span></a>
          <button type="button" onClick={() => void print()} disabled={!doc || error || printing} aria-label={zh ? '打印简历' : 'Print resume'}>{printing ? <Loader2 size={17} className="resume-spinner" aria-hidden="true" /> : <Printer size={17} aria-hidden="true" />}<span>{zh ? '打印' : 'Print'}</span></button>
        </div>
      </header>
      <div className="resume-toolbar resume-chrome" role="toolbar" aria-label={zh ? '简历阅读工具' : 'Resume reading tools'}>
        <div className="resume-tool-group">
          <button type="button" onClick={() => choosePage(page - 1)} disabled={!doc || page === 0} aria-label={zh ? '上一页' : 'Previous page'}><ChevronLeft size={17} aria-hidden="true" /></button>
          <output className="resume-page-count" aria-live="polite">{doc ? `${page + 1} / ${doc.pages.length}` : '— / —'}</output>
          <button type="button" onClick={() => choosePage(page + 1)} disabled={!doc || page >= doc.pages.length - 1} aria-label={zh ? '下一页' : 'Next page'}><ChevronRight size={17} aria-hidden="true" /></button>
        </div>
        <div className="resume-tool-group">
          <button type="button" onClick={() => changeZoom(zoom - .1)} disabled={!doc || zoom <= .15} aria-label={zh ? '缩小' : 'Zoom out'}><Minus size={16} aria-hidden="true" /></button>
          <button type="button" className="resume-scale" disabled={!doc} onClick={() => changeZoom(1)} title={zh ? '原始大小（100%）' : 'Actual size (100%)'} aria-label={zh ? '原始大小（100%）' : 'Actual size (100%)'}>{Math.round(zoom * 100)}%</button>
          <button type="button" onClick={() => changeZoom(zoom + .1)} disabled={!doc || zoom >= 3} aria-label={zh ? '放大' : 'Zoom in'}><Plus size={16} aria-hidden="true" /></button>
          <button type="button" onClick={() => { setFit(fit === 'page' ? 'width' : 'page'); stage.current?.scrollTo({ top: 0, left: 0 }) }} disabled={!doc} aria-label={fitLabel} title={fitLabel}><Maximize2 size={16} aria-hidden="true" /></button>
        </div>
      </div>
      <div ref={stage} className="resume-stage" tabIndex={0} role="region" aria-label={zh ? '简历页面，可缩放和滚动阅读' : 'Resume page, zoom and scroll to read'} aria-busy={loading}>
        {error ? <div className="resume-message" role="alert"><p>{zh ? '预览暂时无法加载，你仍可下载原始 PDF。' : 'The preview could not load. You can still download the original PDF.'}</p><button type="button" onClick={() => setRetry(v => v + 1)}>{zh ? '重试' : 'Try again'}</button></div> : current ? <div className="resume-paper-rail">
          <figure ref={paper} className="resume-paper" data-resume-page={page + 1} style={{ width: current.width * 4 / 3 * zoom }}>
            <img key={`${language}-${page}-${current.src}`} src={current.src} alt={zh ? `中文简历，第 ${page + 1} 页` : `English résumé, page ${page + 1}`} width={current.width} height={current.height} draggable={false} onLoad={() => setLoading(false)} onError={() => { setLoading(false); setError(true) }} />
            <div className="sr-only"><p style={{ whiteSpace: 'pre-line' }}>{current.text}</p></div>
            {current.links?.filter(link => /^(https?:|mailto:)/.test(link.href)).map((link, index) => <a className="resume-document-link" key={index} href={link.href} target="_blank" rel="noopener noreferrer" aria-label={link.href.replace(/^mailto:/, '')} style={{ left: `${link.x * 100}%`, top: `${link.y * 100}%`, width: `${link.width * 100}%`, height: `${link.height * 100}%` }} />)}
          </figure>
        </div> : null}
        {loading && !error && <div className="resume-loading" role="status"><Loader2 size={21} className="resume-spinner" aria-hidden="true" /><span>{zh ? '正在打开简历…' : 'Opening résumé…'}</span></div>}
      </div>
      <p className="resume-footnote resume-chrome">{zh ? '原始 PDF · 矢量清晰度' : 'Original PDF · Vector clarity'}<span>{zh ? 'ESC 返回' : 'ESC to return'}</span></p>
    </div>
    {doc && <>
      <style media="print">{`@page {size:${doc.pages[0].width}pt ${doc.pages[0].height}pt;margin:0}`}</style>
      <div ref={printPages} className="resume-print" aria-hidden="true">{doc.pages.map((p, i) => <div className="resume-print-page" key={i} style={{ width: `${p.width}pt`, height: `${p.height}pt` }}><img src={p.src} alt="" /></div>)}</div>
    </>}
  </div>, document.body)
}
