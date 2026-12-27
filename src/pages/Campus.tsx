import type { LayoutProps } from '../chapters'
import { Heading } from '../components/Heading'
import { Placeholder } from '../components/Placeholder'

export function Campus({ text, contentsButton, continueButton, nextLink }: LayoutProps<'campus'>) {
  return (
    <>
      <section className="spread opening campus-opening">
        <header className="folio">
          <span>{text.label}</span>
          {contentsButton}
        </header>
        <div className="campus-title">
          <Heading>{text.heading}</Heading>
          <p>{text.introduction}</p>
        </div>
        <figure className="media">
          <Placeholder className="panorama">{text.media.placeholder}</Placeholder>
          <figcaption>{text.media.caption}</figcaption>
        </figure>
        <div className="endline">
          {continueButton}
        </div>
      </section>
      <section className="spread campus-reading">
        <Heading as="h2">{text.reading.heading}</Heading>
        <div className="campus-columns">
          <div>
            {text.reading.body.map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
          </div>
          <figure className="media">
            <Placeholder className="landscape">{text.reading.media.placeholder}</Placeholder>
            <figcaption>{text.reading.media.caption}</figcaption>
          </figure>
        </div>
        {nextLink}
      </section>
    </>
  )
}
