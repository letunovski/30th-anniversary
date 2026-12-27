import { ru } from '../locales/ru'

const copy = ru.future

export function Future() {
  return (
    <>
      <section className="spread opening future-opening">
        <header className="folio">
          <span>{ru.chapters.future.label}</span>
          <button type="button" data-go="cover">{ru.contents}</button>
        </header>
        <div className="future-center">
          <h1>{copy.heading}</h1>
          <p>{copy.intro}</p>
          <div className="future-quote">
            <p>{copy.quote}</p>
            <span>{copy.author}</span>
          </div>
        </div>
        <div className="endline">
          <button className="scroll-more" type="button" aria-label={ru.more}>↓</button>
        </div>
      </section>
      <section className="spread future-reading">
        <h2>{copy.section}</h2>
        <div>
          <p>{copy.body}</p>
          <p>{copy.caption}</p>
        </div>
        <button type="button" className="chapter-link" data-go="cover">
          {ru.chapters.cover.label} <span>←</span>
        </button>
      </section>
    </>
  )
}
