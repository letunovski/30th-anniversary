import { chapters } from './chapters'
import { Bookmarks } from './components/Bookmarks'
import { ru } from './locales/ru'
import { useBookNavigation } from './useBookNavigation'
import { pages } from './pages'

export default function App() {
  const { current, starting, chapterRefs, select, onTrackClick, onTouchStart, onTouchEnd, onTouchCancel } =
    useBookNavigation()

  return (
    <main
      className="book"
      aria-label={ru.book}
      onClick={onTrackClick}
    >
      <div
        className={`track${starting ? ' starting' : ''}`}
        id="track"
        style={{ '--position': current } as React.CSSProperties}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchCancel}
      >
        {chapters.map((ch, i) => {
          const Page = pages[ch.id]
          const active = i === current
          return (
            <article
              key={ch.id}
              className={`chapter ${ch.id}`}
              id={ch.id}
              aria-label={ch.label}
              tabIndex={0}
              ref={(el) => {
                chapterRefs.current[i] = el
              }}
              inert={!active}
              aria-hidden={active ? undefined : 'true'}
            >
              <Page />
            </article>
          )
        })}
      </div>
      <Bookmarks current={current} select={select} />
      <div role="status" aria-live="polite" className="sr-only" id="chapter-status">
        {chapters[current].label}
      </div>
    </main>
  )
}
