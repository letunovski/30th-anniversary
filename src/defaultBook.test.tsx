import { expect, test } from 'vitest'
import type { LayoutName, LayoutText } from './book.ts'
import { checkLocale } from './book.ts'
import { ru } from './locales/ru.ts'
import { pages } from './pages.ts'
import { collapse, openBook, openPage, outlineOf, setUpBook, textOf } from './testing.ts'

// The real book of pages.ts and ru.ts. Editors change it all the time, so nothing here asks for a certain page, text
// or number of entries. How each layout shows its texts is tested on the book of fixture.ts.

setUpBook()

const entries = pages.map(({ id, layout, content }) => ({ id, layout, copy: ru.pages[content] as LayoutText[LayoutName] }))
const openReal = (hash?: string) => openBook(hash, { pages, locale: ru })
const nameOf = (selector: string) => document.querySelector(selector)!.getAttribute('aria-label')

test('the book has no mistakes', () => {
  expect(() => checkLocale(pages, ru)).not.toThrow() // pages.ts checks itself when it is loaded
})

test('the chapters follow the configured order', () => {
  const book = openReal()
  expect([...book.querySelectorAll('.chapter')].map((page) => page.id)).toEqual(pages.map(({ id }) => id))
})

test.each(entries)('#$id uses its own layout and wording', ({ id, layout, copy }) => {
  openReal(`#${id}`)
  const page = openPage()
  expect(page).toBe(document.getElementById(id))
  expect(page.className).toBe(`chapter ${layout}`)
  const main = outlineOf(page).filter(([place]) => place.endsWith(' h1'))
  expect(main.map(([, text]) => text)).toEqual([copy.heading.split('\n').map(collapse).join('\n')])
  expect(page.getAttribute('aria-label')).toBe(copy.label)
  expect(document.getElementById('chapter-status')!.textContent).toBe(copy.label)
  const current = [...document.querySelectorAll('.bookmark')].map((tab) => tab.getAttribute('aria-current'))
  expect(current).toEqual(pages.map((other) => (other.id === id ? 'page' : null)))
})

test('bookmarks use the configured labels', () => {
  openReal()
  const bookmarks = [...document.querySelectorAll('.bookmarks > button')]
  expect(bookmarks.map((tab) => tab.getAttribute('aria-label'))).toEqual(entries.map(({ copy }) => copy.label))
  expect(bookmarks.map(textOf)).toEqual(
    entries.map(({ copy }) => [copy.bookmark.short, copy.bookmark.long].map(collapse)),
  )
})

test('the cover exposes accessible labels', () => {
  openReal()
  const cover = ru.pages[pages[0].content] as LayoutText['cover']
  expect(nameOf('main')).toBe(ru.shared.book)
  expect(nameOf('.bookmarks')).toBe(ru.shared.bookmarks)
  expect(nameOf('.contents-index')).toBe(cover.contents.label)
  expect(nameOf('.open-book')).toBe(cover.openBook)
  expect(nameOf('.cover-bottom .scroll-more')).toBe(cover.jumpToContents)
})

test.each(entries.slice(1))('#$id has a reading button', ({ id }) => {
  openReal(`#${id}`)
  const button = openPage().querySelector('.endline .scroll-more')!
  expect(button.getAttribute('aria-label')).toBe(ru.shared.continueReading)
  expect(button.textContent).toBe(ru.shared.down)
})
