import { checkLocale, definePages } from './book.ts'
import type { BookConfig, Locale } from './book.ts'

function chapter(path: string, data: unknown, pages: BookConfig) {
  function field(key: string) {
    const value = (data as Record<string, unknown> | null)?.[key]
    if (typeof value !== 'string' || !value.trim()) throw new Error(`${path}: missing or invalid ${key}`)
    return value.trim()
  }
  const id = field('id')
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) || path.split('/').pop() !== id + '.json') {
    throw new Error(`${path}: invalid id or filename mismatch`)
  }
  const after = field('after')
  if (!pages.some(page => page.id === after)) throw new Error(`${path}: unknown page ${after}`)
  const label = field('label')
  const heading = field('heading')
  const paragraphs = (name: string) => field(name).split(/\r?\n\s*\r?\n/)
  return {
    after,
    page: { id, content: id, layout: 'origin', tab: '#e5cc98', tabInk: '#342d25' } as const,
    text: {
      label, heading, bookmark: { short: label, long: heading },
      introduction: field('introduction'),
      body: paragraphs('body'),
      sections: [{ heading: field('subheading'), body: paragraphs('reading') }],
    },
  }
}

export function withChapters(base: BookConfig, source: Locale, files: Record<string, unknown>) {
  const additions = Object.keys(files).sort().map(path => chapter(path, files[path], base))
  const locale = { ...source, pages: { ...source.pages } }
  const ordered: [...BookConfig] = [...base]
  for (const page of base) {
    let position = ordered.indexOf(page) + 1
    for (const entry of additions) {
      if (entry.after !== page.id) continue
      ordered.splice(position++, 0, entry.page)
      locale.pages[entry.page.content] = entry.text
    }
  }
  const pages = definePages(ordered)
  checkLocale(pages, locale)
  return { pages, locale }
}
