import type { ComponentType } from 'react'
import type { BookConfig, Locale } from './book'
import type { LayoutProps, Page } from './chapters'
import { Bookmarks } from './components/Bookmarks'
import { LAYOUTS } from './layouts'
import { useBookNavigation } from './useBookNavigation'
import { ru } from './locales/ru.ts'
import { pages as defaultPages } from './pages.ts'

interface AppProps {
  pages?: BookConfig
  locale?: Locale
}

export default function App({ pages = defaultPages, locale = ru }: AppProps) {
  const { current, starting, keyboard, pointer, chapterRefs, select, onTrackClick, onTouchStart, onTouchEnd, onTouchCancel } =
    useBookNavigation(pages)
  const { shared } = locale
  const book: Page[] = pages.map((page) => ({ ...page, text: locale.pages[page.content] }))
  const [cover, ...chapters] = book

  return (
    <main
      className="book"
      aria-label={shared.book}
      data-keyboard={keyboard || undefined}
      data-pointer={pointer || undefined}
      onClick={onTrackClick}
      onTouchStart={onTouchStart}
    >
      <div
        className={`track${starting ? ' starting' : ''}`}
        id="track"
        style={{ '--position': current } as React.CSSProperties}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchCancel}
      >
        {book.map((page, i) => {
          // The type `Locale` makes sure that a page's text fits its layout.
          const Layout = LAYOUTS[page.layout] as ComponentType<LayoutProps>
          const next = book[(i + 1) % book.length]
          const active = i === current
          return (
            <article
              key={page.id}
              className={`chapter ${page.layout}`}
              id={page.id}
              aria-label={page.text.label}
              tabIndex={0}
              ref={(el) => {
                chapterRefs.current[i] = el
              }}
              inert={!active}
              aria-hidden={active ? undefined : 'true'}
            >
              <Layout
                text={page.text}
                contentsButton={<button type="button" data-go={cover.id}>{shared.contents}</button>}
                continueButton={
                  <button className="scroll-more" type="button" aria-label={shared.continueReading}>
                    {shared.down}
                  </button>
                }
                nextLink={
                  <button type="button" className="chapter-link" data-go={next.id}>
                    {next.text.label} <span>{next === cover ? shared.back : shared.forward}</span>
                  </button>
                }
                chapters={chapters}
                shared={shared}
              />
            </article>
          )
        })}
      </div>
      <Bookmarks book={book} label={shared.bookmarks} current={current} select={select} />
      <div role="status" aria-live="polite" className="sr-only" id="chapter-status">
        {book[current].text.label}
      </div>
    </main>
  )
}
