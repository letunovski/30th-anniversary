import { ru } from '../locales/ru'
import { Placeholder } from '../components/Placeholder'

const copy = ru.foundation

export function Foundation() {
  return (
    <>
      <section className="spread opening archive-opening">
        <header className="archive-masthead">
          <span>{ru.chapters.foundation.label}</span>
          <button type="button" data-go="cover">{ru.contents}</button>
        </header>
        <div className="archive-title">
          <h1>{copy.heading}</h1>
          <p>{copy.introduction}</p>
        </div>
        <div className="archive-index">
          <div>
            <time>{copy.year1999}</time>
            <h2>{copy.event}</h2>
            <p>{copy.description}</p>
          </div>
          <div>
            <time>{copy.year2005}</time>
            <h2>{copy.event}</h2>
            <p>{copy.description}</p>
          </div>
          <div>
            <time>{copy.year2007}</time>
            <h2>{copy.event}</h2>
            <p>{copy.description}</p>
          </div>
        </div>
        <div className="endline">
          <button className="scroll-more" type="button" aria-label={ru.more}>↓</button>
        </div>
      </section>
      <section className="spread archive-reading">
        <div className="archive-detail">
          <div>
            <h2>{copy.documentTitle}</h2>
            <p>{copy.documentDescription}</p>
          </div>
          <Placeholder className="document">{copy.document}</Placeholder>
        </div>
        <button type="button" className="chapter-link" data-go="family">
          {ru.chapters.family.label} <span>→</span>
        </button>
      </section>
    </>
  )
}
