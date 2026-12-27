import type { LayoutProps } from '../chapters'
import { Heading } from '../components/Heading'
import { Placeholder } from '../components/Placeholder'

export function Voices({ text, contentsButton, continueButton, nextLink }: LayoutProps<'voices'>) {
  return (
    <>
      <section className="spread opening journal-opening">
        <header className="folio">
          <span>{text.label}</span>
          {contentsButton}
        </header>
        <Heading>{text.heading}</Heading>
        <div className="journal-grid">
          <figure className="media">
            <Placeholder className="journal-media">{text.media.placeholder}</Placeholder>
            <figcaption>{text.media.caption}</figcaption>
          </figure>
          <div className="journal-copy">
            <Heading as="h2">{text.subheading}</Heading>
            <p>{text.introduction}</p>
            <div className="journal-note">
              <p>{text.note.text}</p>
              <span>{text.note.attribution}</span>
            </div>
          </div>
        </div>
        <div className="endline">
          {continueButton}
        </div>
      </section>
      <section className="spread journal-reading">
        <Heading as="h2">{text.reading.heading}</Heading>
        <div className="journal-list">
          {text.reading.articles.map((article, i) => (
            <div key={i}>
              <time>{article.date}</time>
              <div>
                <Heading as="h3">{article.name}</Heading>
                <p>{article.abstract}</p>
              </div>
            </div>
          ))}
        </div>
        {nextLink}
      </section>
    </>
  )
}
