import { cleanup, render } from '@testing-library/react'
import { createElement } from 'react'
import type { ComponentProps } from 'react'
import { afterEach, beforeEach, expect, vi } from 'vitest'
import App from './App.tsx'
import { locale, pages } from './fixture.ts'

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

export function openBook(hash = '', props: ComponentProps<typeof App> = {}) {
  history.replaceState(null, '', `/${hash}`)
  return render(createElement(App, { pages, locale, ...props })).container
}

export function openPage() {
  const all = [...document.querySelectorAll<HTMLElement>('.chapter')]
  const reachable = all.filter((page) => !page.hasAttribute('inert') && !page.hasAttribute('aria-hidden'))
  expect(reachable).toHaveLength(1)
  expect(all.filter((page) => page.hasAttribute('inert') && page.ariaHidden === 'true')).toHaveLength(all.length - 1)
  return reachable[0]
}

export const collapse = (text: string) => text.replace(/\s+/g, ' ')

function ownText(element: Element) {
  return [...element.childNodes]
    .map((node) => (node.nodeName === 'BR' ? '\n' : node.nodeType === Node.TEXT_NODE ? collapse(node.nodeValue!) : ''))
    .join('')
}

export function textOf(element: Element) {
  return [...element.querySelectorAll('*')].map(ownText).filter(Boolean)
}

export function placeOf(element: Element) {
  const nameOf = ({ classList, localName }: Element) => (classList.length > 0 ? `.${[...classList].at(-1)}` : localName)
  const around = element.parentElement!.closest('[class]')
  return around ? `${nameOf(around)} ${nameOf(element)}` : nameOf(element)
}

export function outlineOf(element: Element) {
  return [...element.querySelectorAll('*')].filter(ownText).map((child) => [placeOf(child), ownText(child)])
}

export function changeTexts<Value>(value: Value, change: (text: string) => string): Value {
  if (typeof value === 'string') return change(value) as Value
  if (Array.isArray(value)) return value.map((item) => changeTexts(item, change)) as Value
  return Object.fromEntries(Object.entries(value as object).map(([key, item]) => [key, changeTexts(item, change)])) as Value
}
