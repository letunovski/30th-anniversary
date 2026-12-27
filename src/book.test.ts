// @vitest-environment node
import { describe, expect, test } from 'vitest'
import type { BookConfig } from './book.ts'
import { checkLocale, definePages } from './book.ts'
import { locale, pages } from './fixture.ts'

function mistakes(check: () => unknown) {
  try {
    check()
  } catch (error) {
    const [title, ...lines] = (error as Error).message.split('\n')
    expect(title).toBe('The book has mistakes:')
    return lines
  }
  return []
}

describe('the list of pages', () => {
  const layouts = 'cover, origin, foundation, family, voices, campus, today, future'
  const colors = 'Use # and three or six digits 0-9 or a-f, such as #cddfe0.'

  test('a correct one passes unchanged', () => {
    expect(definePages(pages)).toBe(pages)
  })

  test.each<[string, object, string]>([
    ['an unknown layout', { layout: 'archive' }, `3 "archive", field "layout": "archive" is not a layout. Use one of ${layouts}.`],
    ['a layout named like a method', { layout: 'toString' }, `3 "archive", field "layout": "toString" is not a layout. Use one of ${layouts}.`],
    ['no layout', { layout: undefined }, '3 "archive", field "layout": is missing.'],
    ['a second cover', { layout: 'cover' }, '3 "archive", field "layout": the first page, and only the first, must use the layout "cover".'],
    ['no ID', { id: undefined }, '3, field "id": is missing.'],
    ['an empty ID', { id: '' }, '3, field "id": "" cannot be an address. Use only a-z, 0-9 and hyphens.'],
    ['an invalid ID', { id: 'My page\n' }, '3 "My page\\n", field "id": "My page\\n" cannot be an address. Use only a-z, 0-9 and hyphens.'],
    ['a number as ID', { id: 1985 }, '3 1985, field "id": 1985 cannot be an address. Use only a-z, 0-9 and hyphens.'],
    ['the ID of another page', { id: 'spring' }, '3 "spring", field "id": "spring" is already taken by page 2 "spring".'],
    ['an ID in use outside the pages', { id: 'track' }, '3 "track", field "id": "track" is already taken by the reader itself.'],
    ['the text of another page', { content: 'firstYears' }, '3 "archive", field "content": the text "firstYears" already belongs to page 2 "spring".'],
    ['no text key', { content: undefined }, '3 "archive", field "content": is missing.'],
    ['a blank text key', { content: ' ' }, '3 "archive", field "content": must name an entry under `pages` in src/locales/ru.ts.'],
    ['a color without #', { tab: 'c3d6e8' }, `3 "archive", field "tab": "c3d6e8" is not a color. ${colors}`],
    ['a color with five digits', { tabInk: '#12345' }, `3 "archive", field "tabInk": "#12345" is not a color. ${colors}`],
    ['a color with a wrong letter', { tab: '#c3d6eg' }, `3 "archive", field "tab": "#c3d6eg" is not a color. ${colors}`],
    ['no color', { tabInk: undefined }, '3 "archive", field "tabInk": is missing.'],
  ])('%s is refused', (_, change, message) => {
    const list = pages.map((page, i) => (i === 2 ? { ...page, ...change } : page)) as unknown as BookConfig
    expect(mistakes(() => definePages(list))).toEqual([`- src/pages.ts, page ${message}`])
  })

  test('an empty list is refused', () => {
    expect(mistakes(() => definePages([]))).toEqual(['- src/pages.ts: the list is empty. It needs at least the cover.'])
  })

  test('a cover that is not the first page is refused, and all mistakes are reported at once', () => {
    const [cover, first, ...rest] = pages
    const list = [first, cover, ...rest.map((page) => ({ ...page, tab: 'red' }))] as unknown as BookConfig
    const place = 'the first page, and only the first, must use the layout "cover".'
    expect(mistakes(() => definePages(list))).toEqual([
      `- src/pages.ts, page 1 "spring", field "layout": ${place}`,
      `- src/pages.ts, page 2 "start", field "layout": ${place}`,
      ...rest.map(({ id }, i) => `- src/pages.ts, page ${i + 3} "${id}", field "tab": "red" is not a color. ${colors}`),
    ])
  })
})

describe('the locale', () => {
  function check(change: (text: typeof locale) => unknown) {
    const edited = structuredClone(locale)
    change(edited)
    return mistakes(() => checkLocale(pages, edited))
  }

  test('a correct one passes', () => {
    expect(check(() => {})).toEqual([])
  })

  test.each(['en', 'en-GB', 'EN-gb', 'de', 'fil', 'es-419', 'sr-Latn', 'zh-Hant-TW'])('the language "%s" is accepted', (tag) => {
    expect(check((text) => (text.document.language = tag))).toEqual([])
  })

  test.each(['', ' ', 'e', 'English', 'en_GB', 'en-', 'en GB', 'en-GB ', '%LANGUAGE%'])('the language "%s" is refused', (tag) => {
    expect(check((text) => (text.document.language = tag))).toEqual([
      `- src/locales/ru.ts, field "document.language": "${tag}" is not a language tag. Use one such as en or en-GB.`,
    ])
  })

  const everyPage = pages.flatMap(({ id, content }, i) =>
    ['label', 'heading', 'bookmark.short', 'bookmark.long'].map((name) => [`pages.${content}.${name}`, `page ${i + 1} "${id}", `]),
  )
  const coverOnly = ['openBook', 'jumpToContents', 'contents.label'].map((name) => [`pages.title.${name}`, 'page 1 "start", '])
  const shared = Object.keys(locale.shared).map((name) => [`shared.${name}`, ''])

  const document = ['title', 'description', 'school', 'fallbackHeading', 'summary', 'enableJS'].map((name) => [`document.${name}`, ''])

  test.each([...document, ...shared, ...everyPage, ...coverOnly])('%s must be there and not blank', (path, page) => {
    const message = [`- src/locales/ru.ts, ${page}field "${path}": must not be blank.`]
    for (const value of ['', ' \n', undefined]) {
      const parents = path.split('.')
      const name = parents.pop()!
      const set = (text: unknown) => (parents.reduce((part, key) => (part as never)[key], text) as Record<string, unknown>)[name] = value
      expect(check(set)).toEqual(message)
    }
  })

  test.each(Object.keys(locale.shared))('a deleted shared label %s is refused', (name) => {
    expect(check(({ shared }) => Reflect.deleteProperty(shared, name))).toEqual([
      `- src/locales/ru.ts, field "shared.${name}": must not be blank.`,
    ])
  })

  test('a page without its text is refused', () => {
    expect(check(({ pages }) => Reflect.deleteProperty(pages, 'plants'))).toEqual([
      '- src/locales/ru.ts, page 6 "meadow", field "pages.plants": is missing.',
    ])
  })

  test('a page without its bookmark texts is refused', () => {
    expect(check(({ pages }) => Reflect.deleteProperty(pages.plants, 'bookmark'))).toEqual([
      '- src/locales/ru.ts, page 6 "meadow", field "pages.plants.bookmark.short": must not be blank.',
      '- src/locales/ru.ts, page 6 "meadow", field "pages.plants.bookmark.long": must not be blank.',
    ])
  })

  test('all mistakes in the texts of the document are reported at once', () => {
    const blank = check((text) => Object.assign(text.document, { language: 'x', summary: ' ', enableJS: '' }))
    expect(blank).toHaveLength(3)
  })

  test('all other texts of a page may be blank, and lists may be empty', () => {
    const { firstYears, papers, present } = locale.pages
    expect(
      check(({ pages }) => {
        Object.assign(pages.firstYears, { introduction: '', body: [], sections: [{ ...firstYears.sections[0], heading: '' }] })
        Object.assign(pages.papers, { events: [], document: { ...papers.document, heading: '' } })
        Object.assign(pages.present, { reading: { ...present.reading, heading: '', people: [] } })
      }),
    ).toEqual([])
  })
})
