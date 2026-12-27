// Helpers for the tests. Not part of the built book.
import { cleanup, render } from '@testing-library/react'
import { createElement } from 'react'
import type { ComponentProps } from 'react'
import { afterEach, beforeEach, expect, vi } from 'vitest'
import App from './App.tsx'
import { locale, pages } from './fixture.ts'

/** Tidies up after each test and stands in for scrolling, which jsdom does not have. */
export function setUpBook() {
  const scrollTo = vi.fn()
  beforeEach(() => {
    Element.prototype.scrollTo = scrollTo
  })
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    scrollTo.mockClear()
  })
  return { scrollTo }
}

/** Opens the book of fixture.ts at an address such as '#meadow'; `props` can replace the pages and the locale. */
export function openBook(hash = '', props: ComponentProps<typeof App> = {}) {
  history.replaceState(null, '', `/${hash}`)
  return render(createElement(App, { pages, locale, ...props })).container
}

/** The page on view. All others must be out of reach for keyboard and screen readers. */
export function openPage() {
  const all = [...document.querySelectorAll<HTMLElement>('.chapter')]
  const reachable = all.filter((page) => !page.hasAttribute('inert') && !page.hasAttribute('aria-hidden'))
  expect(reachable).toHaveLength(1)
  expect(all.filter((page) => page.hasAttribute('inert') && page.ariaHidden === 'true')).toHaveLength(all.length - 1)
  return reachable[0]
}

/** White space the way a browser shows it: any amount of it is one space. */
export const collapse = (text: string) => text.replace(/\s+/g, ' ')

/** The text that stands directly in an element, as a browser shows it: \n is a real line break and nothing else. */
function ownText(element: Element) {
  return [...element.childNodes]
    .map((node) => (node.nodeName === 'BR' ? '\n' : node.nodeType === Node.TEXT_NODE ? collapse(node.nodeValue!) : ''))
    .join('')
}

/** What an element says, in reading order: the own text of each element inside. */
export function textOf(element: Element) {
  return [...element.querySelectorAll('*')].map(ownText).filter(Boolean)
}

/** An element by its most specific class, or else its name, after the nearest class around it: '.origin-copy h1'. */
export function placeOf(element: Element) {
  const nameOf = ({ classList, localName }: Element) => (classList.length > 0 ? `.${[...classList].at(-1)}` : localName)
  const around = element.parentElement!.closest('[class]')
  return around ? `${nameOf(around)} ${nameOf(element)}` : nameOf(element)
}

/** What an element says, and where: the place and the text of each element inside, in reading order. */
export function outlineOf(element: Element) {
  return [...element.querySelectorAll('*')].filter(ownText).map((child) => [placeOf(child), ownText(child)])
}

/** Copies a locale and gives every text in it to `change`. */
export function changeTexts<Value>(value: Value, change: (text: string) => string): Value {
  if (typeof value === 'string') return change(value) as Value
  if (Array.isArray(value)) return value.map((item) => changeTexts(item, change)) as Value
  return Object.fromEntries(Object.entries(value as object).map(([key, item]) => [key, changeTexts(item, change)])) as Value
}
