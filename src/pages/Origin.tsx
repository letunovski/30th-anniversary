import { ru } from '../locales/ru'
import { Placeholder } from '../components/Placeholder'

const copy = ru.origin

export function Origin() {
  return (
    <>
      <section className="spread opening origin-opening">
        <header className="folio">
          <span>{ru.chapters.origin.label}</span>
          <button type="button" data-go="cover">{ru.contents}</button>
        </header>
        <div className="origin-grid">
          <div className="origin-copy">
            <h1>{copy.heading}</h1>
            <p className="lead">{copy.intro}</p>
            <p className="body-placeholder">{copy.body}</p>
          </div>
          <figure className="media">
            <Placeholder className="landscape">{copy.media}</Placeholder>
            <figcaption>{copy.caption}</figcaption>
          </figure>
        </div>
        <div className="endline">
          <button className="scroll-more" type="button" aria-label={ru.more}>↓</button>
        </div>
      </section>
      <section className="spread origin-reading">
        <div className="reading-title">
          <h2>{copy.subtitle}</h2>
          <p>{copy.authorDate}</p>
        </div>
        <div className="reading-detail">
          <p>{copy.body}</p>
          <figure className="media">
            <Placeholder className="wide">{copy.document}</Placeholder>
            <figcaption>{copy.caption}</figcaption>
          </figure>
        </div>
        <button type="button" className="chapter-link" data-go="foundation">
          {ru.chapters.foundation.label} <span>→</span>
        </button>
      </section>
    </>
  )
}
