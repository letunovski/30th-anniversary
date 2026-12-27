import { ru } from '../locales/ru'
import { Placeholder } from '../components/Placeholder'

const copy = ru.family

export function Family() {
  return (
    <>
      <section className="spread opening family-opening">
        <header className="folio">
          <span>{ru.chapters.family.label}</span>
          <button type="button" data-go="cover">{ru.contents}</button>
        </header>
        <div className="family-heading">
          <h1>
            {copy.titleStart}<br />{copy.titleEnd}
          </h1>
          <p>{copy.introduction}</p>
        </div>
        <div className="family-composition">
          <Placeholder className="family-media">{copy.media}</Placeholder>
          <div className="family-aside">
            <h2>{copy.subtitle}</h2>
            <p>{copy.text}</p>
          </div>
        </div>
        <div className="endline">
          <button className="scroll-more" type="button" aria-label={ru.more}>↓</button>
        </div>
      </section>
      <section className="spread family-reading">
        <h2>{copy.section}</h2>
        <div className="family-columns">
          <div>
            <Placeholder className="portrait">{copy.media}</Placeholder>
            <h3>{copy.name}</h3>
            <p>{copy.text}</p>
          </div>
          <div>
            <Placeholder className="portrait">{copy.media}</Placeholder>
            <h3>{copy.name}</h3>
            <p>{copy.text}</p>
          </div>
        </div>
        <button type="button" className="chapter-link" data-go="voices">
          {ru.chapters.voices.label} <span>→</span>
        </button>
      </section>
    </>
  )
}
