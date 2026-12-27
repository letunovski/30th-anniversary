import type { LayoutProps } from '../chapters'
import { Heading } from '../components/Heading'

export function Future({ text, contentsButton, continueButton, nextLink }: LayoutProps<'future'>) {
  return (
    <>
      <section className="spread opening future-opening">
        <header className="folio">
          <span>{text.label}</span>
          {contentsButton}
        </header>
        <div className="future-center">
          <Heading>{text.heading}</Heading>
          <p>{text.introduction}</p>
          <div className="future-quote">
            <p>{text.quote.text}</p>
            <span>{text.quote.attribution}</span>
          </div>
        </div>
        <div className="endline">
          {continueButton}
        </div>
      </section>
      <section className="spread future-reading">
        <Heading as="h2">{text.reading.heading}</Heading>
        <div>
          {text.reading.body.map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
          <p>{text.reading.caption}</p>
        </div>
        {nextLink}
      </section>
    </>
  )
}
