import type { BookConfig, LayoutName, Locale, PageConfig } from './types.ts'
import { quote, refuse } from './errors.ts'

const LAYOUTS: { [Layout in LayoutName]: true } = {
  cover: true,
  origin: true,
  foundation: true,
  family: true,
  voices: true,
  campus: true,
  today: true,
  future: true,
}

const RESERVED_IDS = ['root', 'track', 'chapter-status']

const isColor = (value: unknown) => typeof value === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)

const isBlank = (value: unknown) => typeof value !== 'string' || value.trim() === ''

function isLanguageTag(value: unknown) {
  if (typeof value !== 'string' || !/^[a-z]{2,3}(-|$)/i.test(value)) return false
  try {
    return Intl.getCanonicalLocales(value).length === 1
  } catch {
    return false
  }
}

const describePage = ({ id }: PageConfig, i: number) => `page ${i + 1}${id ? ` ${quote(id)}` : ''}`

type OtherTexts<Pages, Row> = {
  [Other in keyof Pages]: Other extends Row ? never : Pages[Other] extends { content: infer Text } ? Text : never
}[keyof Pages & number]

type OwnText<Pages, Row extends keyof Pages> = Pages[Row] extends { content: infer Text }
  ? string extends Text
    ? string
    : Text extends '' | OtherTexts<Pages, Row>
      ? 'the name of a text that no other page uses'
      : string
  : string

type Rows<Pages> = {
  [Row in keyof Pages]: PageConfig<Row extends '0' ? 'cover' : Exclude<LayoutName, 'cover'>, OwnText<Pages, Row>>
}

export function definePages<const Pages extends readonly unknown[]>(
  list: [Pages] extends [Rows<Pages>] ? Pages : Rows<Pages>,
): [Pages] extends [Rows<Pages> & BookConfig] ? Pages : BookConfig {
  const pages = list as unknown as BookConfig
  const mistakes: string[] = []
  const ids = new Map(RESERVED_IDS.map((id) => [id, 'the reader itself']))
  const texts = new Map<string, string>()
  if (pages.length === 0) mistakes.push('src/pages.ts: the list is empty. It needs at least the cover.')
  pages.forEach((page, i) => {
    const { id, layout, content } = page
    const report = (field: keyof PageConfig, problem: string) =>
      mistakes.push(
        `src/pages.ts, ${describePage(page, i)}, field "${field}": ${page[field] === undefined ? 'is missing.' : problem}`,
      )

    if (typeof id !== 'string' || !/^[a-z0-9-]+$/.test(id)) {
      report('id', `${quote(id)} cannot be an address. Use only a-z, 0-9 and hyphens.`)
    } else if (ids.has(id)) {
      report('id', `${quote(id)} is already taken by ${ids.get(id)}.`)
    }
    if (!Object.hasOwn(LAYOUTS, layout)) {
      report('layout', `${quote(layout)} is not a layout. Use one of ${Object.keys(LAYOUTS).join(', ')}.`)
    } else if ((layout === 'cover') !== (i === 0)) {
      report('layout', 'the first page, and only the first, must use the layout "cover".')
    }
    if (isBlank(content)) {
      report('content', 'must name an entry under `pages` in src/locales/ru.ts.')
    } else if (texts.has(content)) {
      report('content', `the text ${quote(content)} already belongs to ${texts.get(content)}.`)
    }
    for (const field of ['tab', 'tabInk'] as const) {
      if (!isColor(page[field])) {
        report(field, `${quote(page[field])} is not a color. Use # and three or six digits 0-9 or a-f, such as #cddfe0.`)
      }
    }
    if (!ids.has(id)) ids.set(id, describePage(page, i))
    if (!texts.has(content)) texts.set(content, describePage(page, i))
  })
  refuse(mistakes)
  return list as never
}

const NAMES = ['label', 'heading', 'bookmark.short', 'bookmark.long']
const COVER_NAMES = ['openBook', 'jumpToContents', 'contents.label']

const SHARED_TEXTS = ['book', 'bookmarks', 'contents', 'continueReading', 'down', 'forward', 'back'] as const

const DOCUMENT_TEXTS = ['title', 'description', 'school', 'fallbackHeading', 'summary', 'enableJS'] as const

export function checkLocale(pages: BookConfig, locale: Locale) {
  const mistakes: string[] = []
  const report = (place: string, problem: string) => mistakes.push(`src/locales/ru.ts, ${place}: ${problem}`)
  const { language } = locale.document

  if (!isLanguageTag(language)) {
    report('field "document.language"', `${quote(language)} is not a language tag. Use one such as en or en-GB.`)
  }
  for (const name of DOCUMENT_TEXTS) {
    if (isBlank(locale.document[name])) report(`field "document.${name}"`, 'must not be blank.')
  }
  for (const name of SHARED_TEXTS) {
    if (isBlank(locale.shared[name])) report(`field "shared.${name}"`, 'must not be blank.')
  }
  pages.forEach((page, i) => {
    const place = `${describePage(page, i)}, field "pages.${page.content}`
    if (!Object.hasOwn(locale.pages, page.content)) return report(`${place}"`, 'is missing.')
    for (const name of page.layout === 'cover' ? [...NAMES, ...COVER_NAMES] : NAMES) {
      const text = name.split('.').reduce<unknown>((value, key) => Object(value)[key], locale.pages[page.content])
      if (isBlank(text)) report(`${place}.${name}"`, 'must not be blank.')
    }
  })
  refuse(mistakes)
}
