import { readdirSync, readFileSync } from 'node:fs'
import { checkLocale, definePages } from '../src/book.ts'
import type { BookConfig, Locale } from '../src/book.ts'
import { chapter, cover } from './schema.ts'

function readChapter(file: string) {
  try {
    return chapter.parse(JSON.parse(readFileSync(file, 'utf8')))
  } catch (error) {
    throw new Error(`${file}: ${error}`, { cause: error })
  }
}

export function buildBook(base: BookConfig, source: Locale) {
  cover.parse(source.pages[base[0].content])
  const files = readdirSync('chapters').filter(file => file.endsWith('.json'))
  const chapters = files.map(file => readChapter('chapters/' + file)).sort((a, b) => a.order - b.order)
  const pages: [...BookConfig] = [...base]
  const ru = { ...source, pages: { ...source.pages } }

  for (const [index, { id, order, tab, tabInk, layout, ...text }] of chapters.entries()) {
    const previous = chapters[index - 1]
    if (previous?.order === order) throw new Error(`chapters: ${previous.id} and ${id} have the same order ${order}`)
    const [{ type, ...details }] = layout
    pages.push({ id, content: id, layout: type, tab, tabInk })
    ru.pages[id] = { ...text, ...details }
  }
  definePages(pages)
  checkLocale(pages, ru)
  return { pages, ru }
}
