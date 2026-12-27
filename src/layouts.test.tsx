import { cleanup } from '@testing-library/react'
import { expect, test } from 'vitest'
import type { LayoutName } from './book.ts'
import { locale, pages } from './fixture.ts'
import { changeTexts, openBook, openPage, outlineOf, setUpBook } from './testing.ts'

setUpBook()

type Outline = [place: string, text: string][]

/** A chapter: the header and the buttons that all chapters share, around the texts of its layout. */
const chapter = (header: string, label: string, opening: Outline, end: string, reading: Outline, next: string, arrow = '>'): Outline => [
  [`${header} span`, label],
  [`${header} button`, 'To the contents'],
  ...opening,
  ['.endline .scroll-more', 'v'],
  ...reading,
  [`${end} .chapter-link`, `${next} `],
  ['.chapter-link span', arrow],
]

// Where every single text of fixture.ts belongs: the element that shows it, in reading order.
const EXPECTED: { [Layout in LayoutName]: Outline } = {
  cover: [
    ['.cover-opening .cover-date', 'Start date'],
    ['.cover-content h1', 'Start\nheading'],
    ['.cover-meta p', 'Start subtitle'],
    ['.open-book span', 'Open the first page'],
    ['.open-book span', '>'],
    ['.cover-bottom span', 'Start label'],
    ['.cover-bottom .scroll-more', 'v'],
    ['.contents-left h2', 'List\nheading'],
    ['.contents-left p', 'List introduction'],
    ...['Spring', 'Archive', 'People', 'Reports', 'Meadow', 'Summer', 'Plans'].flatMap((name): Outline => [
      ['.contents-index span', `${name} label`],
      ['.contents-index span', `${name} bookmark`],
      ['.contents-index span', '>'],
    ]),
  ],
  origin: chapter(
    '.folio',
    'Spring label',
    [
      ['.origin-copy h1', 'Spring\nheading'],
      ['.origin-copy .lead', 'Spring introduction'],
      ['.origin-copy .body-placeholder', 'Spring paragraph 1'],
      ['.origin-copy .body-placeholder', 'Spring paragraph 2'],
      ['.media .landscape', 'Spring frame'],
      ['.media figcaption', 'Spring caption'],
    ],
    '.origin-reading',
    [
      ['.reading-title h2', 'Section 1\nheading'],
      ['.reading-title p', 'Section 1 byline'],
      ['.reading-detail p', 'Section 1 paragraph 1'],
      ['.reading-detail p', 'Section 1 paragraph 2'],
      ['.media .wide', 'Section 1 frame'],
      ['.media figcaption', 'Section 1 caption'],
      ['.reading-title h2', 'Section 2\nheading'],
      ['.reading-detail p', 'Section 2 paragraph'],
    ],
    'Archive label',
  ),
  foundation: chapter(
    '.archive-masthead',
    'Archive label',
    [
      ['.archive-title h1', 'Archive\nheading'],
      ['.archive-title p', 'Archive introduction'],
      ['.archive-index time', 'Event 1 date'],
      ['.archive-index h2', 'Event 1\nname'],
      ['.archive-index p', 'Event 1 description'],
      ['.archive-index time', 'Event 2 date'],
      ['.archive-index h2', 'Event 2\nname'],
      ['.archive-index p', 'Event 2 description'],
    ],
    '.archive-reading',
    [
      ['.archive-detail h2', 'Document\nheading'],
      ['.archive-detail p', 'Document description'],
      ['.archive-detail .document', 'Document frame'],
    ],
    'People label',
  ),
  family: chapter(
    '.folio',
    'People label',
    [
      ['.family-heading h1', 'People\nheading'],
      ['.family-heading p', 'People introduction'],
      ['.family-composition .family-media', 'People frame'],
      ['.family-aside h2', 'Aside\nheading'],
      ['.family-aside p', 'Aside text'],
    ],
    '.family-reading',
    [
      ['.family-reading h2', 'Cards\nheading'],
      ['.family-columns .portrait', 'Card 1 frame'],
      ['.family-columns h3', 'Card 1\nname'],
      ['.family-columns p', 'Card 1 text'],
      ['.family-columns .portrait', 'Card 2 frame'],
      ['.family-columns h3', 'Card 2\nname'],
      ['.family-columns p', 'Card 2 text'],
    ],
    'Reports label',
  ),
  voices: chapter(
    '.folio',
    'Reports label',
    [
      ['.journal-opening h1', 'Reports\nheading'],
      ['.media .journal-media', 'Reports frame'],
      ['.media figcaption', 'Reports caption'],
      ['.journal-copy h2', 'Reports\nsubheading'],
      ['.journal-copy p', 'Reports introduction'],
      ['.journal-note p', 'Note text'],
      ['.journal-note span', 'Note attribution'],
    ],
    '.journal-reading',
    [
      ['.journal-reading h2', 'Articles\nheading'],
      ['.journal-list time', 'Article 1 date'],
      ['.journal-list h3', 'Article 1\nname'],
      ['.journal-list p', 'Article 1 abstract'],
      ['.journal-list time', 'Article 2 date'],
      ['.journal-list h3', 'Article 2\nname'],
      ['.journal-list p', 'Article 2 abstract'],
    ],
    'Meadow label',
  ),
  campus: chapter(
    '.folio',
    'Meadow label',
    [
      ['.campus-title h1', 'Meadow\nheading'],
      ['.campus-title p', 'Meadow introduction'],
      ['.media .panorama', 'Meadow frame'],
      ['.media figcaption', 'Meadow caption'],
    ],
    '.campus-reading',
    [
      ['.campus-reading h2', 'Plants\nheading'],
      ['.campus-columns p', 'Plants paragraph 1'],
      ['.campus-columns p', 'Plants paragraph 2'],
      ['.media .landscape', 'Plants frame'],
      ['.media figcaption', 'Plants caption'],
    ],
    'Summer label',
  ),
  today: chapter(
    '.folio',
    'Summer label',
    [
      ['.today-copy h1', 'Summer\nheading'],
      ['.today-copy p', 'Summer introduction'],
      ['.today-copy dt', 'Metric 1 name'],
      ['.today-copy dd', 'Metric 1 value'],
      ['.today-copy dt', 'Metric 2 name'],
      ['.today-copy dd', 'Metric 2 value'],
      ['.media .portrait', 'Summer frame'],
      ['.media figcaption', 'Summer caption'],
    ],
    '.today-reading',
    [
      ['.today-reading h2', 'Persons\nheading'],
      ['.today-list h3', 'Person 1\nname'],
      ['.today-list p', 'Person 1 story'],
      ['.today-list h3', 'Person 2\nname'],
      ['.today-list p', 'Person 2 story'],
    ],
    'Plans label',
  ),
  future: chapter(
    '.folio',
    'Plans label',
    [
      ['.future-center h1', 'Plans\nheading'],
      ['.future-center p', 'Plans introduction'],
      ['.future-quote p', 'Quote text'],
      ['.future-quote span', 'Quote attribution'],
    ],
    '.future-reading',
    [
      ['.future-reading h2', 'Ideas\nheading'],
      ['.future-reading p', 'Ideas paragraph 1'],
      ['.future-reading p', 'Ideas paragraph 2'],
      ['.future-reading p', 'Ideas caption'],
    ],
    'Start label',
    '<',
  ),
}

test.each(pages)('$layout shows each text in its own element, in reading order', ({ id, layout }) => {
  openBook(`#${id}`)
  expect(outlineOf(openPage())).toEqual(EXPECTED[layout])
})

// The two parts of a page. book.css arranges the texts by these classes.
const PARTS: { [Layout in LayoutName]: string[] } = {
  cover: ['spread opening cover-opening', 'spread cover-contents'],
  origin: ['spread opening origin-opening', 'spread origin-reading'],
  foundation: ['spread opening archive-opening', 'spread archive-reading'],
  family: ['spread opening family-opening', 'spread family-reading'],
  voices: ['spread opening journal-opening', 'spread journal-reading'],
  campus: ['spread opening campus-opening', 'spread campus-reading'],
  today: ['spread opening today-opening', 'spread today-reading'],
  future: ['spread opening future-opening', 'spread future-reading'],
}

test.each(pages)('$layout has its two parts, each with its styling', ({ id, layout }) => {
  openBook(`#${id}`)
  expect([...openPage().children].map((part) => part.className)).toEqual(PARTS[layout])
})

test('every list can be empty, and the rest of the page stays as it is', () => {
  const short = structuredClone(locale)
  const { firstYears, papers, portraits, articles, plants, present, outlook } = short.pages
  firstYears.body = []
  firstYears.sections = []
  papers.events = []
  portraits.reading.cards = []
  articles.reading.articles = []
  plants.reading.body = []
  present.metrics = []
  present.reading.people = []
  outlook.reading.body = []
  const entry = /^(Spring paragraph|Section|Event|Card|Article|Plants paragraph|Metric|Person|Ideas paragraph) \d/
  for (const { id, layout } of pages) {
    openBook(`#${id}`, { locale: short })
    expect(outlineOf(openPage())).toEqual(EXPECTED[layout].filter(([, text]) => !entry.test(text)))
    cleanup()
  }
})

test('\\n starts a new line in every heading; in all other texts it is a space', () => {
  const book = openBook('', { locale: changeTexts(locale, () => 'one\ntwo') })
  const texts = outlineOf(book)
  expect(texts.filter(([, text]) => text.includes('\n')).map(([place]) => place)).toEqual(
    texts.filter(([place]) => /h[1-6]$/.test(place)).map(([place]) => place),
  )
  expect(new Set(texts.map(([, text]) => text.trim()))).toEqual(new Set(['one\ntwo', 'one two']))
})

test('pages, lists and buttons have their names for screen readers', () => {
  const book = openBook()
  const names = (selector: string) =>
    [...book.querySelectorAll(selector)].map((element) => element.getAttribute('aria-label'))
  const labels = ['Start', 'Spring', 'Archive', 'People', 'Reports', 'Meadow', 'Summer', 'Plans'].map((name) => `${name} label`)
  expect(names('main')).toEqual(['The whole book'])
  expect(names('.chapter')).toEqual(labels)
  expect(names('.open-book')).toEqual(['Open the first page'])
  expect(names('.contents-index')).toEqual(['List of pages'])
  expect(names('.scroll-more')).toEqual(['Go down to the contents', ...Array(7).fill('Read on')])
  expect(names('.bookmarks')).toEqual(['Row of bookmarks'])
  expect(names('.bookmark')).toEqual(labels)
})
