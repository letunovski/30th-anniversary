import { ru } from '../locales/ru'
import { Placeholder } from '../components/Placeholder'

const copy = ru.campus

export function Campus() {
  return (
    <>
      <section className="spread opening campus-opening">
        <header className="folio">
          <span>{ru.chapters.campus.label}</span>
          <button type="button" data-go="cover">{ru.contents}</button>
        </header>
        <div className="campus-title">
          <h1>{copy.heading}</h1>
          <p>{copy.text}</p>
        </div>
        <figure className="media">
          <Placeholder className="panorama">{copy.media}</Placeholder>
          <figcaption>{copy.caption}</figcaption>
        </figure>
        <div className="endline">
          <button className="scroll-more" type="button" aria-label={ru.more}>↓</button>
        </div>
      </section>
      <section className="spread campus-reading">
        <h2>{copy.section}</h2>
        <div className="campus-columns">
          <div>
            <p>{copy.body}</p>
            <p>{copy.extra}</p>
          </div>
          <figure className="media">
            <Placeholder className="landscape">{copy.media}</Placeholder>
            <figcaption>{copy.caption}</figcaption>
          </figure>
        </div>
        <button type="button" className="chapter-link" data-go="today">
          {ru.chapters.today.label} <span>→</span>
        </button>
      </section>
    </>
  )
}
