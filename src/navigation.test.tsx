import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import App from './App.tsx'
import { locale, pages } from './fixture.ts'
import { openBook, openPage, setUpBook } from './testing.ts'

const book = pages.map((page) => ({ id: page.id, label: locale.pages[page.content].label }))
const [cover, ...chapters] = book
const last = chapters[chapters.length - 1]
const { shared } = locale

const { scrollTo } = setUpBook()

function expectOpen({ id, label }: { id: string; label: string }, address = `#${id}`) {
  expect(openPage().id).toBe(id)
  expect(location.hash).toBe(address)
  expect(document.getElementById('track')!.style.getPropertyValue('--position')).toBe(
    `${book.findIndex((page) => page.id === id)}`,
  )
  const bookmarks = within(screen.getByRole('navigation', { name: shared.bookmarks })).getAllByRole('button')
  expect(bookmarks.map((bookmark) => bookmark.getAttribute('aria-current'))).toEqual(
    book.map((page) => (page.id === id ? 'page' : null)),
  )
  expect(screen.getByRole('status').textContent).toBe(label)
}

function expectFocusAtTop() {
  expect(document.activeElement).toBe(openPage())
  expect(scrollTo.mock.lastCall).toEqual([{ top: 0 }])
  expect(scrollTo.mock.contexts.at(-1)).toBe(openPage())
}

async function travel(change: () => void) {
  scrollTo.mockClear()
  await act(async () => {
    const arrived = new Promise((resolve) => window.addEventListener('hashchange', resolve, { once: true }))
    change()
    await arrived
  })
}
const type = (id: string) => travel(() => (location.hash = id))

const press = (key: string, options = {}) => fireEvent.keyDown(document.activeElement!, { key, ...options })
const nextLink = () => openPage().querySelector('.chapter-link')!
const bookmarkOf = (page: { label: string }) =>
  within(screen.getByRole('navigation', { name: shared.bookmarks })).getByRole('button', { name: page.label })

describe('address', () => {
  test.each(book)('#$id opens its page directly and gives it the focus', (page) => {
    openBook(`#${page.id}`)
    expectOpen(page)
    expect(document.activeElement).toBe(openPage())
  })

  test.each(['', '#'])('"%s" opens the cover and stays as it is', (hash) => {
    openBook(hash)
    expectOpen(cover, '')
    expect(document.activeElement).toBe(openPage())
  })

  test('an unknown initial address opens the cover without rewriting the hash', () => {
    const entries = history.length
    openBook('#no-such-page')
    expectOpen(cover, '#no-such-page')
    expect(document.activeElement).toBe(openPage())
    expect(history.length).toBe(entries)
  })

  test('a typed address, Back and Forward open the page at its top and give it the focus', async () => {
    openBook()
    await type(last.id)
    expectOpen(last)
    expectFocusAtTop()
    await type(chapters[0].id)
    expectOpen(chapters[0])
    expectFocusAtTop()
    await travel(() => history.back())
    expectOpen(last)
    expectFocusAtTop()
    await travel(() => history.back())
    expectOpen(cover, '') // the bare address with which the book was opened
    expectFocusAtTop()
    await travel(() => history.forward())
    expectOpen(last)
    expectFocusAtTop()
  })

  test('the address of the page that is open already leads back to its top', async () => {
    openBook()
    await type(cover.id)
    expectOpen(cover)
    expectFocusAtTop()
  })

  test('an unknown hash leaves the current page, focus and scroll position alone', async () => {
    openBook(`#${last.id}`)
    const entries = history.length
    const changes = vi.fn()
    window.addEventListener('hashchange', changes)
    const bookmark = bookmarkOf(last)
    bookmark.focus()
    await type('no-such-page')
    expectOpen(last, '#no-such-page')
    expect(document.activeElement).toBe(bookmark)
    expect(scrollTo).not.toHaveBeenCalled()
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(changes).toHaveBeenCalledTimes(1)
    expect(history.length).toBe(entries + 1) // made by the browser for the typed address
    await travel(() => history.back())
    expectOpen(last)
    window.removeEventListener('hashchange', changes)
  })
})

describe('contents, bookmarks and links', () => {
  test('the cover button is disabled when there are no chapters', () => {
    openBook('', { pages: [pages[0]] })
    const button = openPage().querySelector('button.open-book')
    expect(button).toHaveProperty('disabled', true)
    expect(button?.hasAttribute('data-go')).toBe(false)
  })

  test('the contents list every chapter in order; each row leads there, "Contents" leads back', () => {
    openBook()
    const rows = [...openPage().querySelectorAll('.contents-index button')]
    expect(rows.map((row) => row.firstChild!.textContent)).toEqual(chapters.map(({ label }) => label))
    chapters.forEach((chapter, i) => {
      fireEvent.click(rows[i])
      expectOpen(chapter)
      expectFocusAtTop()
      fireEvent.click(within(openPage()).getByRole('button', { name: shared.contents }))
      expectOpen(cover)
      expectFocusAtTop()
    })
  })

  test('each bookmark opens its page and keeps the focus; for the open page it does nothing', () => {
    openBook()
    for (const page of [...chapters, cover]) {
      const bookmark = bookmarkOf(page)
      bookmark.focus()
      fireEvent.click(bookmark)
      expectOpen(page)
      expect(scrollTo.mock.lastCall).toEqual([{ top: 0 }])
      expect(document.activeElement).toBe(bookmark)
      scrollTo.mockClear()
      fireEvent.click(bookmark)
      expect(scrollTo).not.toHaveBeenCalled()
    }
  })

  test('the links lead through the whole book, and from the last page back to the cover', () => {
    openBook()
    fireEvent.click(openPage().querySelector('.open-book')!)
    chapters.forEach((chapter, i) => {
      expectOpen(chapter)
      expectFocusAtTop()
      const next = chapters[i + 1] ?? cover
      expect(nextLink().textContent).toBe(`${next.label} ${next === cover ? shared.back : shared.forward}`)
      fireEvent.click(nextLink())
    })
    expectOpen(cover)
    expectFocusAtTop()
  })
})

describe('keyboard', () => {
  test('the arrow keys turn the pages, stop at both ends and leave the browser history alone', () => {
    openBook()
    const entries = history.length
    for (const page of [...chapters, last]) {
      expect(press('ArrowRight')).toBe(false) // false: the browser does not scroll as well
      expectOpen(page)
      expectFocusAtTop()
    }
    for (const page of [...book].reverse().slice(1).concat(cover)) {
      expect(press('ArrowLeft')).toBe(false)
      expectOpen(page)
      expectFocusAtTop()
    }
    expect(history.length).toBe(entries)
  })

  test.each(['altKey', 'ctrlKey', 'metaKey', 'shiftKey'])('an arrow key with %s is left to the browser', (modifier) => {
    openBook()
    expect(press('ArrowRight', { [modifier]: true })).toBe(true)
    expect(openPage().id).toBe(cover.id)
  })

  test.each(['', 'plaintext-only', 'true'])('arrows in contenteditable="%s" are not page navigation', (mode) => {
    const field = openBook().appendChild(document.createElement('div'))
    field.setAttribute('contenteditable', mode)
    const child = field.appendChild(document.createElement('span'))
    expect(fireEvent.keyDown(child, { key: 'ArrowRight' })).toBe(true)
    expect(openPage().id).toBe(cover.id)
  })

  test('a key event already handled by another control does not turn the page', () => {
    const field = openBook().appendChild(document.createElement('div'))
    field.addEventListener('keydown', (event) => event.preventDefault())
    fireEvent.keyDown(field, { key: 'ArrowRight' })
    expect(openPage().id).toBe(cover.id)
  })

  test('arrow keys in a text field stay there', () => {
    const field = openBook().appendChild(document.createElement('input'))
    fireEvent.keyDown(field, { key: 'ArrowRight' })
    expect(openPage().id).toBe(cover.id)
  })
})

describe('touch', () => {
  const at = ([clientX, clientY]: number[]) => ({ clientX, clientY })
  function swipe(from: number[], to: number[]) {
    fireEvent.touchStart(openPage(), { touches: [at(from)] })
    fireEvent.touchEnd(openPage(), { changedTouches: [at(to)] })
  }

  test('a swipe to the left opens the next page, one to the right the previous page', () => {
    openBook()
    for (const [from, to, page] of [
      [[300, 100], [219, 100], chapters[0]],
      [[300, 100], [100, 180], chapters[1]],
      [[100, 100], [181, 100], chapters[0]],
      [[100, 100], [300, 100], cover],
      [[100, 100], [300, 100], cover], // nothing before the first page
    ] as const) {
      swipe([...from], [...to])
      expectOpen(page)
      expectFocusAtTop()
    }
  })

  test('short swipes, scrolling and cancelled gestures do not turn the page', () => {
    openBook()
    swipe([300, 100], [220, 100])
    swipe([300, 100], [200, 170])
    fireEvent.touchStart(bookmarkOf(last), { touches: [at([300, 100])] }) // begun outside the pages
    fireEvent.touchEnd(openPage(), { changedTouches: [at([100, 100])] })
    fireEvent.touchStart(openPage(), { touches: [at([300, 100])] })
    fireEvent.touchCancel(openPage())
    fireEvent.touchEnd(openPage(), { changedTouches: [at([100, 100])] })
    expect(openPage().id).toBe(cover.id)
  })

  test('gestures with two fingers do not turn the page, however the fingers come and go', () => {
    openBook()
    const [one, two, away] = [at([300, 100]), at([200, 100]), at([100, 100])]
    // both at once
    fireEvent.touchStart(openPage(), { touches: [one, two] })
    fireEvent.touchEnd(openPage(), { touches: [two], changedTouches: [away] })
    fireEvent.touchEnd(openPage(), { touches: [], changedTouches: [away] })
    expect(openPage().id).toBe(cover.id)
    // the second one later, on the same page or on a bookmark
    for (const target of [openPage(), bookmarkOf(last)]) {
      fireEvent.touchStart(openPage(), { touches: [one] })
      fireEvent.touchStart(target, { touches: [one, two] })
      fireEvent.touchEnd(openPage(), { touches: [two], changedTouches: [away] })
      fireEvent.touchEnd(target, { touches: [], changedTouches: [two] })
      expect(openPage().id).toBe(cover.id)
    }
  })

  test('zooming during a gesture cancels page navigation', () => {
    openBook()
    vi.stubGlobal('visualViewport', { scale: 1 })
    fireEvent.touchStart(openPage(), { touches: [at([300, 100])] })
    vi.stubGlobal('visualViewport', { scale: 2 })
    fireEvent.touchEnd(openPage(), { touches: [], changedTouches: [at([100, 100])] })
    expect(openPage().id).toBe(cover.id)
  })

  test('while the view is zoomed in, a finger moves the view and does not turn the page', () => {
    openBook()
    vi.stubGlobal('visualViewport', { scale: 2 })
    swipe([300, 100], [100, 100])
    expect(openPage().id).toBe(cover.id)
    vi.stubGlobal('visualViewport', { scale: 1 })
    swipe([300, 100], [100, 100])
    expectOpen(chapters[0])
  })
})

describe('focus', () => {
  test('a page gets it only when it can take it: browsers ignore focus() on an inert element', async () => {
    const inert: boolean[] = []
    const focus = vi.spyOn(HTMLElement.prototype, 'focus').mockImplementation(function (this: HTMLElement) {
      inert.push(this.hasAttribute('inert'))
    })
    openBook()
    press('ArrowRight')
    fireEvent.click(nextLink())
    await type(last.id)
    expect(inert).toEqual([false, false, false, false])
    expect(focus.mock.calls).toEqual(Array(4).fill([{ preventScroll: true }]))
  })

  test('it stays where the reader has put it while the book is drawn again', () => {
    history.replaceState(null, '', `#${last.id}`)
    const { rerender } = render(<App pages={pages} locale={locale} />)
    const button = within(openPage()).getByRole('button', { name: shared.contents })
    button.focus()
    fireEvent.keyDown(button, { key: 'Enter' })
    fireEvent.pointerDown(openPage(), { pointerType: 'touch' })
    fireEvent.pointerMove(openPage(), { pointerType: 'mouse' })
    rerender(<App pages={structuredClone(pages)} locale={structuredClone(locale)} />)
    expect(document.activeElement).toBe(button)
    expect(openPage().id).toBe(last.id)
  })

  test('keys that scroll take it to the open page: from a bookmark, and when nothing has it', () => {
    openBook(`#${last.id}`)
    for (const key of ['PageDown', 'PageUp', 'Home', 'End', 'ArrowDown', 'ArrowUp']) {
      bookmarkOf(cover).focus()
      expect(press(key)).toBe(true) // true: the browser goes on and scrolls what has the focus now
      expect(document.activeElement).toBe(openPage())
      openPage().blur()
      press(key)
      expect(document.activeElement).toBe(openPage())
    }
    const [inside, bookmark] = [nextLink() as HTMLElement, bookmarkOf(cover)]
    inside.focus()
    press('PageDown')
    expect(document.activeElement).toBe(inside)
    bookmark.focus()
    for (const key of ['Tab', 'Enter', ' ', 'a']) press(key)
    press('Home', { ctrlKey: true })
    expect(document.activeElement).toBe(bookmark)
  })

  test('the book shows it only while the keyboard is in use', () => {
    const main = openBook().querySelector('main')!
    const shown = () => main.hasAttribute('data-keyboard')
    expect(shown()).toBe(false)
    press('ArrowRight')
    expect(shown()).toBe(true)
    fireEvent.pointerDown(openPage())
    expect(shown()).toBe(false)
    press('Shift')
    press('Home', { ctrlKey: true })
    press('AudioVolumeUp')
    expect(shown()).toBe(false)
    press('PageDown')
    expect(shown()).toBe(true)
  })
})

test('the book knows a finger from a mouse, so that a tapped bookmark does not stay open', () => {
  const main = openBook().querySelector('main')!
  const pointer = () => main.getAttribute('data-pointer')
  fireEvent.pointerMove(openPage(), { pointerType: 'mouse' })
  expect(pointer()).toBe('mouse')
  fireEvent.pointerDown(bookmarkOf(last), { pointerType: 'touch' })
  expect(pointer()).toBe('touch')
  // The tap moves the pages, and the browser reports what now lies below the resting mouse.
  fireEvent.pointerOver(openPage(), { pointerType: 'mouse' })
  expect(pointer()).toBe('touch')
  fireEvent.pointerMove(openPage(), { pointerType: 'mouse' })
  expect(pointer()).toBe('mouse')
})

test('the first page appears at once; the animation for turning pages is on from then on', async () => {
  openBook()
  const track = document.getElementById('track')!
  expect(track.className).toBe('track starting')
  await waitFor(() => expect(track.className).toBe('track'))
})

describe('scrolling', () => {
  test.each([
    { reducedMotion: false, behavior: 'smooth' },
    { reducedMotion: true, behavior: 'instant' },
  ])('the arrow down on every page leads to its second part ($behavior)', ({ reducedMotion, behavior }) => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: reducedMotion } as MediaQueryList)
    for (const { id } of book) {
      openBook(`#${id}`)
      const page = openPage()
      Object.defineProperty(page.children[1], 'offsetTop', { value: 640 })
      fireEvent.click(page.querySelector('.scroll-more')!)
      expect(scrollTo.mock.lastCall).toEqual([{ top: 640, behavior }])
      expect(scrollTo.mock.contexts.at(-1)).toBe(page)
      cleanup()
    }
  })
})
