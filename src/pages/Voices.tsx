import { ru } from '../locales/ru'
import { Placeholder } from '../components/Placeholder'

const copy = ru.voices

export function Voices() {
  return (
    <>
      <section className="spread opening journal-opening">
        <header className="folio">
          <span>{ru.chapters.voices.label}</span>
          <button type="button" data-go="cover">{ru.contents}</button>
        </header>
        <h1>{copy.heading}</h1>
        <div className="journal-grid">
          <figure className="media">
            <Placeholder className="journal-media">{copy.media}</Placeholder>
            <figcaption>{copy.caption}</figcaption>
          </figure>
          <div className="journal-copy">
            <h2>{copy.subtitle}</h2>
            <p>{copy.intro}</p>
            <div className="journal-note">
              <p>{copy.body}</p>
              <span>{copy.author}</span>
            </div>
          </div>
        </div>
        <div className="endline">
          <button className="scroll-more" type="button" aria-label={ru.more}>↓</button>
        </div>
      </section>
      <section className="spread journal-reading">
        <h2>{copy.section}</h2>
        <div className="journal-list">
          <div>
            <time>{copy.year2019}</time>
            <div>
              <h3>{copy.material}</h3>
              <p>{copy.summary}</p>
            </div>
          </div>
          <div>
            <time>{copy.year2020}</time>
            <div>
              <h3>{copy.material}</h3>
              <p>{copy.summary}</p>
            </div>
          </div>
        </div>
        <button type="button" className="chapter-link" data-go="campus">
          {ru.chapters.campus.label} <span>→</span>
        </button>
      </section>
    </>
  )
}
