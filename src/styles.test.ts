/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, onTestFinished, test } from 'vitest'
import { openBook, setUpBook } from './testing.ts'

// The other tests run without a screen: no layout, no fingers, no hover. These guard the rules in book.css that a
// browser needs for them. They do not replace a look at the book in a browser.

setUpBook()

const css = readFileSync('src/book.css', 'utf8').replace(/\/\*.*?\*\//gs, '')

/** The rules inside all blocks that begin with `head`. */
function blocks(head: string) {
  return css.split(head).slice(1).map((rest) => {
    let depth = 0
    const end = [...rest].findIndex((char) => (depth += char === '{' ? 1 : char === '}' ? -1 : 0) === 0 && char === '}')
    return rest.slice(rest.indexOf('{') + 1, end)
  })
}

/** Puts the whole book into a window of its own. The result returns the styles in force for a selector. */
function showBook(width: number, height: number) {
  const frame = document.createElement('iframe')
  Object.assign(frame, { width, height })
  document.body.append(frame)
  onTestFinished(() => frame.remove())
  const page = frame.contentDocument!
  page.head.innerHTML = `<style>${css}</style>`
  page.body.innerHTML = openBook().innerHTML
  return (selector: string, part?: '::before') => {
    const elements = [...page.querySelectorAll(selector)]
    expect(elements, selector).not.toHaveLength(0)
    return elements.map((element) => frame.contentWindow!.getComputedStyle(element, part))
  }
}

describe.each([
  { device: 'a phone', width: 390, height: 844, frames: [180, 180, 180, 230, 180, 180, 200, 300, 180, 220] },
  { device: 'a computer', width: 1280, height: 800, frames: [180, 180, 180, 180, 180, 180, 352, 320, 180, 400] },
])('on $device', ({ width, height, frames }) => {
  test('text and media frames stay inside their column', () => {
    const styles = showBook(width, height)
    for (const { overflowWrap, whiteSpace } of styles('.chapter *, .bookmark *')) {
      expect(overflowWrap).toMatch(/^(anywhere|break-word)$/)
      expect(whiteSpace).toBe('normal')
    }
    for (const { maxWidth } of styles('.placeholder')) expect(maxWidth).toBe('100%')
  })

  test('media frames have a least height and grow with a long text', () => {
    const styles = showBook(width, height)
    // Anything else keeps a frame with an aspect-ratio from growing.
    for (const { minHeight, maxHeight, overflow } of styles('.placeholder')) {
      expect([minHeight, maxHeight, overflow]).toEqual(['auto', 'none', 'visible'])
    }
    const struts = styles('.placeholder', '::before')
    expect(struts.map(({ content, height }) => [content, parseFloat(height) + 48])).toEqual(frames.map((height) => ['""', height]))
  })

  test('every column can shrink, or else its longest word has a limit', () => {
    const styles = showBook(width, height)
    /** Lists with a column that grows with its longest word, and what stands in that column. */
    const growing = new Map([
      ['.archive-index', 'time'],
      ['.family-heading', 'h1'],
      ['.family-composition', '.family-aside'],
      ['.journal-grid', '.journal-copy'],
      ['.journal-list', 'time'],
      ['.campus-title', 'h1'],
      ['.today-copy dl div', 'dt'],
    ])
    /** The columns of all these lists without those that can shrink to nothing. */
    const stiff = (selector: string) =>
      styles(selector).map((style) => style.gridTemplateColumns.replace(/minmax\(0px, [\d.]+fr\)|fit-content\(\d+%\)/g, ''))
    for (const [list, item] of growing) {
      if (!stiff(list).some((columns) => /fr|content/.test(columns))) continue // a single column on this device
      for (const { maxWidth } of styles(`${list} ${item}`)) expect(maxWidth, list).toMatch(/px$/)
    }
    const others = [...growing.keys()].map((list) => `:not(${list})`).join('')
    for (const columns of stiff(`.chapter ${others}`)) expect(columns).not.toMatch(/fr|content/)
    for (const columns of stiff('.chapter *')) expect(columns).not.toContain('auto')
  })

  test('long names have room in the contents and on the bookmarks', () => {
    const styles = showBook(width, height)
    const [contents] = styles('.contents-index')
    expect(contents.gridTemplateColumns).toMatch(/^fit-content\(50%\) minmax\(0px, 1fr\) /)
    for (const { gridTemplateColumns } of styles('.contents-index button')) expect(gridTemplateColumns).toBe('subgrid')
    for (const { height } of styles('.bookmark')) expect(height).toBe('auto')
    for (const { height } of styles('.bookmark .tab-text')) expect(height).toBe('0px') // hidden on a closed bookmark
  })

  test('one finger can scroll a page and two can zoom it', () => {
    const styles = showBook(width, height)
    expect(styles('.track')[0].touchAction).toBe('pan-y pinch-zoom')
    for (const { touchAction } of styles('.track *')) expect(touchAction).toBe('auto')
  })

  test('nothing covers the focus of a page: a browser draws positioned parts over it', () => {
    for (const { position } of showBook(width, height)('.spread')) expect(position).toBe('static')
  })
})

test('the page without JavaScript scrolls, the reader does not', () => {
  const frame = document.body.appendChild(document.createElement('iframe'))
  onTestFinished(() => frame.remove())
  const page = frame.contentDocument!
  page.head.innerHTML = `<style>${css}</style>`
  const scrolls = () => [page.documentElement, page.body].map((element) => frame.contentWindow!.getComputedStyle(element).overflowY)
  page.body.innerHTML = '<noscript></noscript><div id="root"><main class="book"></main></div>'
  expect(scrolls()).not.toContain('visible')
  page.body.innerHTML = '<div class="fallback"><p>Text</p></div><div id="root"></div>' // as without JavaScript, which is on here
  expect(scrolls()).toEqual(['visible', 'visible'])
})

test('in the campus the introduction takes at most a third from the heading', () => {
  const styles = showBook(1280, 800)
  expect(styles('.campus-title')[0].gridTemplateColumns).toBe('1fr fit-content(33%)')
  expect(styles('.campus-title p')[0].minWidth).toBe('0px')
})

test('hover needs more than a touchscreen, and ends with a touch', () => {
  const [hover, ...others] = blocks('@media not all and (any-hover:none) and (any-pointer:coarse)')
  expect(others).toEqual([])
  const selectors = hover.match(/[^{}]+(?=\{)/g)!.map((selector) => selector.trim())
  expect(selectors).not.toHaveLength(0)
  for (const selector of selectors) expect(selector).toMatch(/^\.book:not\(\[data-pointer=touch\]\) .*:hover/)
  expect(css.replace(hover, '')).not.toContain(':hover')
})

test('the open page shows its focus to those who use the keyboard, inside its edges', () => {
  const [rule] = blocks('.book[data-keyboard] .chapter:focus')
  expect(rule).toMatch(/outline:3px solid .*outline-offset:-3px/)
  expect(css.match(/[^{}]*\.chapter:focus[^{}]*(?=\{)/g)).toHaveLength(1)
})
