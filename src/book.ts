// What a book consists of: the text each layout needs, the list of pages, and the locale.
// No wording and no markup here. How to edit the book: EDITING.md.

/** Text that every page has, whatever its layout. */
interface PageText {
  /** The page's name: in its header, in the contents, on links to it, and for screen readers. */
  label: string
  /** The coloured tab. `long` is also the second column of the contents. */
  bookmark: { short: string; long: string }
  /** The main heading. In this and every other heading `\n` starts a new line. */
  heading: string
}

/** An empty frame with a caption below it. */
interface Media {
  placeholder: string
  caption: string
}

interface CoverText extends PageText {
  date: string
  subtitle: string
  /** The button that leads to the first chapter. */
  openBook: string
  /** The ↓ button, for screen readers. */
  jumpToContents: string
  contents: {
    heading: string
    introduction: string
    /** Name of the list, for screen readers. */
    label: string
  }
}

/** The most flexible layout: any number of paragraphs and sections, frames and bylines optional. */
interface OriginText extends PageText {
  introduction: string
  body: string[]
  media?: Media
  sections: {
    heading: string
    byline?: string
    body: string[]
    media?: Media
  }[]
}

interface FoundationText extends PageText {
  introduction: string
  events: { date: string; name: string; description: string }[]
  document: { heading: string; description: string; placeholder: string }
}

interface FamilyText extends PageText {
  introduction: string
  placeholder: string
  aside: { heading: string; text: string }
  reading: {
    heading: string
    cards: { placeholder: string; name: string; text: string }[]
  }
}

interface VoicesText extends PageText {
  media: Media
  subheading: string
  introduction: string
  note: { text: string; attribution: string }
  reading: {
    heading: string
    articles: { date: string; name: string; abstract: string }[]
  }
}

interface CampusText extends PageText {
  introduction: string
  media: Media
  reading: { heading: string; body: string[]; media: Media }
}

interface TodayText extends PageText {
  introduction: string
  metrics: { name: string; value: string }[]
  media: Media
  reading: {
    heading: string
    people: { name: string; story: string }[]
  }
}

interface FutureText extends PageText {
  introduction: string
  quote: { text: string; attribution: string }
  reading: { heading: string; body: string[]; caption: string }
}

/** The layouts and the text each one needs. A layout's name is also its CSS class. */
export interface LayoutText {
  cover: CoverText
  origin: OriginText
  foundation: FoundationText
  family: FamilyText
  voices: VoicesText
  campus: CampusText
  today: TodayText
  future: FutureText
}

export type LayoutName = keyof LayoutText

/** One row of pages.ts. */
export interface PageConfig<Layout extends LayoutName = LayoutName, Text extends string = string> {
  /** The page's address, `#id`. Keep it once the page is published. */
  id: string
  /** Arrangement, colours and fonts. Several pages can share a layout. */
  layout: Layout
  /** Which entry under `pages` in the locale holds the page's text. */
  content: Text
  /** Colours of the bookmark and of the text on it. */
  tab: string
  tabInk: string
}

/** All pages in reading order: the cover, then the chapters. */
export type BookConfig = readonly [PageConfig<'cover'>, ...PageConfig<Exclude<LayoutName, 'cover'>>[]]

/** All wording of a book. Every page must have the text that its layout needs. */
export interface Locale<Pages extends BookConfig = BookConfig> {
  document: {
    language: string
    title: string
    description: string
    school: string
    fallbackHeading: string
    summary: string
    enableJS: string
  }
  shared: {
    /** Names of the whole book and of the row of bookmarks, for screen readers. */
    book: string
    bookmarks: string
    /** The button at the top of every chapter. */
    contents: string
    /** The ↓ button of every chapter, for screen readers. */
    continueReading: string
    down: string
    forward: string
    back: string
  }
  pages: { [Page in Pages[number] as Page['content']]: LayoutText[Page['layout']] }
}

/** All layouts by name, to check the list while building. The type refuses a gap here. */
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

/** IDs that index.html and App.tsx already use. */
const RESERVED_IDS = ['root', 'track', 'chapter-status']

const isColor = (value: unknown) => typeof value === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)

const isBlank = (value: unknown) => typeof value !== 'string' || value.trim() === ''

/** Whether a value can stand in `<html lang>`: a language of two or three letters, then for example a region. */
function isLanguageTag(value: unknown) {
  if (typeof value !== 'string' || !/^[a-z]{2,3}(-|$)/i.test(value)) return false
  try {
    return Intl.getCanonicalLocales(value).length === 1
  } catch {
    return false
  }
}

/** A value as it stands in the file, so that stray spaces and line breaks can be seen. */
const quote = (value: unknown) => JSON.stringify(value)

const describePage = ({ id }: PageConfig, i: number) => `page ${i + 1}${id ? ` ${quote(id)}` : ''}`

function refuse(mistakes: string[]) {
  if (mistakes.length > 0) throw new Error(`The book has mistakes:\n${mistakes.map((text) => `- ${text}`).join('\n')}`)
}

/** The names of the texts in all rows but one. */
type OtherTexts<Pages, Row> = {
  [Other in keyof Pages]: Other extends Row ? never : Pages[Other] extends { content: infer Text } ? Text : never
}[keyof Pages & number]

/** What a row can have as `content`: any name, but not a blank one, nor the name in another row. */
type OwnText<Pages, Row extends keyof Pages> = Pages[Row] extends { content: infer Text }
  ? string extends Text
    ? string
    : Text extends '' | OtherTexts<Pages, Row>
      ? 'the name of a text that no other page uses'
      : string
  : string

/** The rules for each row by itself. */
type Rows<Pages> = {
  [Row in keyof Pages]: PageConfig<Row extends '0' ? 'cover' : Exclude<LayoutName, 'cover'>, OwnText<Pages, Row>>
}

/**
 * Refuses a list with a mistake in it, and names the page and the field. Its type does the same for the type check:
 * it compares a wrong list row by row, because the error for the whole list would not tell which row it is.
 */
export function definePages<const Pages extends readonly unknown[]>(
  list: [Pages] extends [Rows<Pages>] ? Pages : Rows<Pages>, // [ ] keep the exact names, on which Locale relies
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
    ids.set(id, describePage(page, i))
    texts.set(content, describePage(page, i))
  })
  refuse(mistakes)
  return list as never
}

/** Texts that are the name of a page or of something to press. Without them a reader meets a nameless page or button. */
const NAMES = ['label', 'heading', 'bookmark.short', 'bookmark.long']
const COVER_NAMES = ['openBook', 'jumpToContents', 'contents.label']

/** The texts of `document`. index.html shows every one of them, in its metadata or to readers without JavaScript. */
const DOCUMENT_TEXTS = ['title', 'description', 'school', 'fallbackHeading', 'summary', 'enableJS'] as const

/** Refuses a locale that lacks a page's text, a name or a text of `document`, or has no usable language. Called by vite.config.ts. */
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
  for (const [name, text] of Object.entries(locale.shared)) {
    if (isBlank(text)) report(`field "shared.${name}"`, 'must not be blank.')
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

/** The public address of the edition. It stands in the canonical link of index.html and nowhere else in that file. */
const addressOf = (html: string) => /<link rel="canonical" href="([^"]*)"/.exec(html)?.[1] ?? ''

/** Refuses robots.txt and sitemap.xml with another address than index.html. Called by vite.config.ts with the three texts. */
export function checkAddress(html: string, robots: string, sitemap: string) {
  const address = addressOf(html)
  if (!/^https?:\/\/[^\s/"&<>?#]+\/([^\s"&<>?#]*\/)?$/.test(address)) {
    refuse([`index.html, canonical link: ${quote(address)} is not a complete web address that ends with /.`])
  }
  const find = (text: string, pattern: RegExp) => [...text.matchAll(pattern)].map((match) => match[1])
  const places: [place: string, found: string[], expected: string][] = [
    ['public/robots.txt, Sitemap', find(robots, /^sitemap:\s*(\S*)/gim), `${address}sitemap.xml`],
    ['public/sitemap.xml, <loc>', find(sitemap, /<loc>\s*([^<]*?)\s*<\/loc>/g), address],
  ]
  refuse(
    places
      .filter(([, found, expected]) => found.length === 0 || found.some((other) => other !== expected))
      .map(([place, found, expected]) => {
        const problem = found.length === 0 ? 'is missing' : found.map(quote).join(', ')
        return `${place}: ${problem}. The canonical link in index.html asks for ${quote(expected)}.`
      }),
  )
}

/** HTML text and JSON-LD need different escaping, including for a literal </script>. */
export function fillDocument(html: string, copy: Locale['document']) {
  const escape = (text: string) => text.replace(/[&<>"]/g, (char) => `&#${char.charCodeAt(0)};`)
  const json = (text: string) => JSON.stringify(text).replaceAll('<', '\\u003c')
  const { language, region } = new Intl.Locale(copy.language).maximize()
  const address = addressOf(html)
  const values: Record<string, string> = {
    ADDRESS: address,
    LANGUAGE: escape(copy.language),
    TITLE: escape(copy.title),
    DESCRIPTION: escape(copy.description),
    FALLBACKHEADING: escape(copy.fallbackHeading),
    SUMMARY: escape(copy.summary),
    ENABLEJS: escape(copy.enableJS),
    OG_LOCALE: escape(region ? `${language}_${region}` : language),
    JSON_ADDRESS: json(address),
    JSON_LANGUAGE: json(copy.language),
    JSON_TITLE: json(copy.title),
    JSON_SCHOOL: json(copy.school),
  }
  return html.replace(/%([A-Z_]+)%/g, (token, key) => values[key] ?? token)
}
