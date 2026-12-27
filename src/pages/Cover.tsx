import { ru } from '../locales/ru'
import { chapters } from '../chapters'

const copy = ru.cover

export function Cover() {
  return (
    <>
      <section className="spread opening cover-opening">
        <div className="cover-date">{copy.dates}</div>
        <div className="cover-content">
          <h1>
            {copy.titleStart}<br />{copy.titleEnd}
          </h1>
          <div className="cover-meta">
            <p>{copy.edition}</p>
            <button className="open-book" data-go="origin" type="button" aria-label={ru.open}>
              <span>{ru.open}</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
        <div className="cover-bottom">
          <span>{ru.chapters.cover.label}</span>
          <button className="scroll-more" type="button" aria-label={ru.scrollContents}>
            ↓
          </button>
        </div>
      </section>
      <section className="spread cover-contents">
        <div className="contents-left">
          <h2>{ru.contents}</h2>
          <p>{copy.intro}</p>
        </div>
        <nav className="contents-index" aria-label={ru.contentsIndex}>
          {chapters.slice(1).map((b) => (
            <button key={b.id} type="button" data-go={b.id}>
              <span>{b.label}</span>
              <span>{b.text}</span>
              <span aria-hidden="true">→</span>
            </button>
          ))}
        </nav>
      </section>
    </>
  )
}
