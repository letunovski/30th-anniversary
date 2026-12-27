import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, expectTypeOf, test } from 'vitest'
import type { BookConfig, LayoutText, Locale } from './book.ts'
import { checkLocale, definePages } from './book.ts'
import { locale, pages } from './fixture.ts'
import { openBook, openPage, outlineOf, setUpBook, textOf } from './testing.ts'

// What an editor can do with pages.ts and the locale alone, tried on the book of fixture.ts.
const [cover, first, second, ...rest] = pages
const { shared } = locale

setUpBook()

const labelOf = (page: (typeof pages)[number]) => locale.pages[page.content].label
const contents = () =>
  [...document.querySelectorAll('.contents-index button')].map((row) => row.firstChild!.textContent)
const bookmarks = () => [...document.querySelectorAll('.bookmark')].map((bookmark) => bookmark.ariaLabel)

/** Follows the links from the cover until they are back there; returns the addresses on the way. */
function followLinks() {
  const coverId = openPage().id
  const visited: string[] = []
  fireEvent.click(document.querySelector('.open-book')!)
  while (openPage().id !== coverId && visited.length < 50) {
    visited.push(openPage().id)
    fireEvent.click(openPage().querySelector('.chapter-link')!)
  }
  return visited
}

describe('wording', () => {
  const leaves = (value: unknown): string[] =>
    typeof value === 'string' ? [value] : Object.values(value as object).flatMap(leaves)

  test('all text and all names for screen readers come from the locale, and every entry is used', () => {
    const book = openBook()
    const names = ['aria-label', 'title', 'alt'].flatMap((name) =>
      [...book.querySelectorAll(`[${name}]`)].map((element) => element.getAttribute(name)!),
    )
    const found = [...textOf(book), ...names].map((text) => text.trim())
    // locale.document is not here: index.html shows it, see build.test.ts
    const entries = leaves([locale.shared, locale.pages])
    expect(entries).toEqual([...new Set(entries)]) // all different, so that none can hide behind another
    expect([...new Set(found)].sort()).toEqual(entries.sort())
  })

  test.each<[string, number, (text: typeof locale) => void]>([
    ['a chapter heading', 1, (text) => (text.pages.plants.heading = 'Edited')],
    ['a section heading', 1, (text) => (text.pages.firstYears.sections[1].heading = 'Edited')],
    ['one event', 1, (text) => (text.pages.papers.events[0].name = 'Edited')],
    ['one card', 1, (text) => (text.pages.portraits.reading.cards[0].text = 'Edited')],
    ['one story', 1, (text) => (text.pages.present.reading.people[0].story = 'Edited')],
    ['a bookmark in both lists', 2, (text) => (text.pages.plants.bookmark.long = 'Edited')],
  ])('editing %s leaves the others alone', (_, places, edit) => {
    const before = outlineOf(openBook())
    cleanup()
    const edited = structuredClone(locale)
    edit(edited)
    const after = outlineOf(openBook('', { locale: edited }))
    expect(after.map(([place]) => place)).toEqual(before.map(([place]) => place))
    expect(after.filter(([, text], i) => text !== before[i][1]).map(([, text]) => text)).toEqual(
      Array(places).fill('Edited'),
    )
  })

  test('a new page name appears in the header, the contents, the bookmark, the links and the announcement', () => {
    const edited = structuredClone(locale)
    edited.pages[second.content].label = 'New name'
    openBook('', { locale: edited })
    expect(contents()[1]).toBe('New name')
    expect(bookmarks()[2]).toBe('New name')
    fireEvent.click(document.querySelector('.open-book')!)
    fireEvent.click(screen.getByRole('button', { name: `New name ${shared.forward}` }))
    const header = screen.getByRole('article', { name: 'New name' }).querySelector('header')!
    expect(header.firstChild!.textContent).toBe('New name')
    expect(screen.getByRole('status').textContent).toBe('New name')
  })

  test('a cover named like the "Contents" button is still found and opened from everywhere', () => {
    const edited = structuredClone(locale)
    edited.pages.title.label = shared.contents
    openBook('', { locale: edited })
    const tabs = within(screen.getByRole('navigation', { name: shared.bookmarks }))
    for (const area of [() => within(openPage()), () => tabs]) {
      fireEvent.click(document.querySelector('.open-book')!)
      expect(openPage().id).toBe(first.id)
      fireEvent.click(area().getByRole('button', { name: shared.contents }))
      expect(openPage().id).toBe(cover.id)
      expect(openPage().ariaLabel).toBe(shared.contents)
    }
    expect(followLinks()).toEqual(pages.slice(1).map(({ id }) => id))
  })

  test.each<[string, string, string]>([
    ['a symbol on the cover', '*', 'tab-short tab-symbol'],
    ['one letter', 'H', 'tab-short'],
    ['a short word', 'Home', 'tab-short'],
    ['a year', '1985', 'tab-short'],
    ['a long word', 'Acknowledgements', 'tab-short tab-long'],
    ['a long word among others', 'My Introduction', 'tab-short tab-long'],
  ])('a bookmark gives %s the size it needs, and keeps its full name', (_, short, className) => {
    const edited = structuredClone(locale)
    edited.pages.title.bookmark.short = short
    openBook('', { locale: edited })
    const [tab, next] = document.querySelectorAll('.bookmark')
    expect(tab.firstElementChild!.className).toBe(className)
    expect(textOf(tab)).toEqual([short, 'Start bookmark'])
    expect(tab.ariaLabel).toBe('Start label')
    expect(next.firstElementChild!.className).toBe('tab-short')
  })
})

describe('a page inserted between two others', () => {
  const longer = definePages([
    cover,
    first,
    { id: 'inserted-page', layout: 'origin', content: 'inserted', tab: '#112233', tabInk: '#ffeedd' },
    second,
    ...rest,
  ])
  const longerLocale: Locale<typeof longer> = {
    ...locale,
    pages: {
      ...locale.pages,
      inserted: {
        label: 'Inserted page',
        bookmark: { short: 'New', long: 'A page in between' },
        heading: 'Two\nlines',
        introduction: 'Introduction',
        body: ['Paragraph 1', 'Paragraph 2'],
        sections: [
          { heading: 'Section 1', body: ['Paragraph 3'] },
          {
            heading: 'Section\n2',
            byline: 'Byline',
            body: ['Paragraph 4', 'Paragraph 5'],
            media: { placeholder: 'Frame', caption: 'Caption' },
          },
        ],
      },
    },
  }
  const props = { pages: longer, locale: longerLocale }
  const labels = [labelOf(first), 'Inserted page', labelOf(second), ...rest.map(labelOf)]

  test('stands at its place in the book, the contents and the bookmarks', () => {
    const book = openBook('', props)
    expect([...book.querySelectorAll('.chapter')].map((page) => page.id)).toEqual(longer.map(({ id }) => id))
    expect(contents()).toEqual(labels)
    expect(bookmarks()).toEqual([labelOf(cover), ...labels])
    const bookmark = screen.getByRole('button', { name: 'Inserted page' })
    expect(textOf(bookmark)).toEqual(['New', 'A page in between'])
    expect(bookmark.style.getPropertyValue('--tab')).toBe('#112233')
    expect(bookmark.style.getPropertyValue('--tab-ink')).toBe('#ffeedd')
  })

  test('opens at its own address with its text, in the chosen layout, without a trace of parts left out', () => {
    openBook('#inserted-page', props)
    const page = openPage()
    expect(page.id).toBe('inserted-page')
    expect(page.className).toBe('chapter origin')
    expect(textOf(page)).toEqual([
      'Inserted page', shared.contents, 'Two\nlines', 'Introduction', 'Paragraph 1', 'Paragraph 2', shared.down,
      'Section 1', 'Paragraph 3',
      'Section\n2', 'Byline', 'Paragraph 4', 'Paragraph 5', 'Frame', 'Caption',
      `${labelOf(second)} `, shared.forward,
    ])
    expect(page.querySelectorAll('figure')).toHaveLength(1)
    expect(page.querySelectorAll(':empty:not(br)')).toHaveLength(0)
    expect(screen.getByRole('status').textContent).toBe('Inserted page')
  })

  test('is part of the chain of links, which still ends at the cover', () => {
    openBook('', props)
    expect(followLinks()).toEqual(longer.slice(1).map(({ id }) => id))
  })

  test('is reached from its bookmark, its row in the contents, the arrow keys and a changed address', async () => {
    openBook('', props)
    const inserted = 'inserted-page'
    const back = () => fireEvent.click(screen.getByRole('button', { name: labelOf(cover) }))

    fireEvent.click(screen.getByRole('button', { name: 'Inserted page' }))
    expect(openPage().id).toBe(inserted)
    back()
    fireEvent.click(openPage().querySelectorAll('.contents-index button')[1])
    expect(openPage().id).toBe(inserted)
    back()
    fireEvent.keyDown(document.body, { key: 'ArrowRight' })
    fireEvent.keyDown(document.body, { key: 'ArrowRight' })
    expect(openPage().id).toBe(inserted)
    fireEvent.keyDown(document.body, { key: 'ArrowRight' })
    expect(openPage().id).toBe(second.id)
    await act(async () => {
      const arrived = new Promise((resolve) => window.addEventListener('hashchange', resolve, { once: true }))
      location.hash = inserted
      await arrived
    })
    expect(openPage().id).toBe(inserted)
  })

  test('must have the text its layout needs, or the type check fails (npm run typecheck)', () => {
    expectTypeOf(longerLocale.pages.inserted).toEqualTypeOf<LayoutText['origin']>()
    expectTypeOf(locale).not.toExtend<Locale<typeof longer>>() // it lacks the text of the inserted page
  })

  test('leaves the text of all other pages alone', () => {
    const chapters = (book: HTMLElement) =>
      [...book.querySelectorAll('.chapter')]
        .filter((page) => page.id !== 'inserted-page' && page.id !== cover.id)
        .map((page) => outlineOf(page).slice(0, -2)) // without the link to the next page
    const after = chapters(openBook('', props))
    cleanup()
    expect(after).toEqual(chapters(openBook()))
  })
})

test('a page at the end can reuse a layout of the book, and becomes the one that leads to the cover', () => {
  const longer = definePages([
    ...pages,
    { id: 'appended-page', layout: 'foundation', content: 'appended', tab: '#112233', tabInk: '#ffeedd' },
  ])
  const longerLocale: Locale<typeof longer> = {
    ...locale,
    pages: {
      ...locale.pages,
      appended: {
        label: 'Appended page',
        bookmark: { short: 'End', long: 'The last page' },
        heading: 'Heading',
        introduction: 'Introduction',
        events: [{ date: '2016', name: 'Only event', description: 'Description' }],
        document: { heading: 'Document', description: 'About it', placeholder: 'Frame' },
      },
    },
  }
  openBook(`#${pages[pages.length - 1].id}`, { pages: longer, locale: longerLocale })
  const link = () => textOf(openPage()).slice(-2).join('')
  expect(link()).toBe(`Appended page ${shared.forward}`)
  fireEvent.click(openPage().querySelector('.chapter-link')!)
  expect(openPage().id).toBe('appended-page')
  expect(openPage().className).toBe('chapter foundation')
  expect([...openPage().querySelectorAll('.archive-index h2')].map((name) => name.textContent)).toEqual(['Only event'])
  expect(link()).toBe(`${labelOf(cover)} ${shared.back}`)
})

test('contents, bookmarks and links follow a new order of the pages', () => {
  const order = [first, second, ...rest].reverse()
  openBook('', { pages: [cover, ...order] })
  expect(contents()).toEqual(order.map(labelOf))
  expect(bookmarks()).toEqual([cover, ...order].map(labelOf))
  expect(followLinks()).toEqual(order.map(({ id }) => id))
})

test.each(pages.slice(1))('the page #$id can go, together with its text', ({ id, content }) => {
  const shorter = pages.filter((page) => page.id !== id) as unknown as BookConfig
  const { [content]: removed, ...others } = locale.pages
  const shorterLocale = { ...locale, pages: others } as Locale
  expect(() => checkLocale(definePages(shorter), shorterLocale)).not.toThrow()

  const book = openBook('', { pages: shorter, locale: shorterLocale })
  const left = pages.slice(1).filter((page) => page.id !== id)
  expect(textOf(book)).not.toContain(removed.label)
  expect(contents()).toEqual(left.map(labelOf))
  expect(bookmarks()).toEqual([cover, ...left].map(labelOf))
  expect(followLinks()).toEqual(left.map((page) => page.id))
  cleanup()
  openBook(`#${id}`, { pages: shorter, locale: shorterLocale })
  expect(openPage().id).toBe(cover.id) // its old address leads to the cover
  expect(location.hash).toBe(`#${cover.id}`)
})

test('IDs that begin with a digit work, also for the cover', () => {
  const renamed = definePages([{ ...cover, id: '1985-2015' }, { ...first, id: '1985' }, second, ...rest])
  openBook('#1985', { pages: renamed })
  expect(openPage()).toBe(document.getElementById('1985'))
  fireEvent.click(within(openPage()).getByRole('button', { name: shared.contents }))
  expect(openPage()).toBe(document.getElementById('1985-2015'))
  expect(location.hash).toBe('#1985-2015')
  expect(followLinks()).toEqual(renamed.slice(1).map(({ id }) => id))
})
