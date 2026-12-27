import { ru } from '../locales/ru'
import { Placeholder } from '../components/Placeholder'

const copy = ru.today

export function Today() {
  return (
    <>
      <section className="spread opening today-opening">
        <header className="folio">
          <span>{ru.chapters.today.label}</span>
          <button type="button" data-go="cover">{ru.contents}</button>
        </header>
        <div className="today-grid">
          <div className="today-copy">
            <h1>{copy.heading}</h1>
            <p>{copy.intro}</p>
            <dl>
              <div>
                <dt>{copy.metric}</dt>
                <dd>{copy.value}</dd>
              </div>
              <div>
                <dt>{copy.metric}</dt>
                <dd>{copy.value}</dd>
              </div>
            </dl>
          </div>
          <figure className="media">
            <Placeholder className="portrait">{copy.media}</Placeholder>
            <figcaption>{copy.caption}</figcaption>
          </figure>
        </div>
        <div className="endline">
          <button className="scroll-more" type="button" aria-label={ru.more}>↓</button>
        </div>
      </section>
      <section className="spread today-reading">
        <h2>{copy.section}</h2>
        <div className="today-list">
          <div>
            <h3>{copy.person}</h3>
            <p>{copy.story}</p>
          </div>
          <div>
            <h3>{copy.person}</h3>
            <p>{copy.story}</p>
          </div>
          <div>
            <h3>{copy.person}</h3>
            <p>{copy.story}</p>
          </div>
        </div>
        <button type="button" className="chapter-link" data-go="future">
          {ru.chapters.future.label} <span>→</span>
        </button>
      </section>
    </>
  )
}
