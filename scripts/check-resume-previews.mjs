import { readFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
const publicRoot = new URL('../public/', import.meta.url)
const manifest = JSON.parse(readFileSync(new URL('resume/manifest.json', publicRoot), 'utf8'))
for (const language of ['en', 'zh']) {
  const doc = manifest[language]
  const hash = createHash('sha256').update(readFileSync(new URL(doc.pdf.slice(1), publicRoot))).digest('hex')
  if (hash !== doc.sha256 || !doc.pages.length || doc.pages.some(page => !existsSync(fileURLToPath(new URL(page.src.slice(1), publicRoot))))) {
    throw new Error(`Resume preview is stale (${language}). Run: python scripts/build_resume_previews.py`)
  }
  for (const page of doc.pages) {
    if (createHash('sha256').update(readFileSync(new URL(page.src.slice(1), publicRoot))).digest('hex') !== page.sha256) throw new Error(`Resume page asset changed (${language}). Run: python scripts/build_resume_previews.py`)
  }
}
console.log('Resume previews match the original PDFs.')
