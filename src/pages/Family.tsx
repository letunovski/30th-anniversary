import type { LayoutProps } from '../chapters'
import { Heading } from '../components/Heading'
import { Placeholder } from '../components/Placeholder'

export function Family({ text, contentsButton, continueButton, nextLink }: LayoutProps<'family'>) {
  return (
    <>
      <section className="spread opening family-opening">
        <header className="folio">
          <span>{text.label}</span>
          {contentsButton}
        </header>
        <div className="family-heading">
          <Heading>{text.heading}</Heading>
          <p>{text.introduction}</p>
        </div>
        <div className="family-composition">
          <Placeholder className="family-media">{text.placeholder}</Placeholder>
          <div className="family-aside">
            <Heading as="h2">{text.aside.heading}</Heading>
            <p>{text.aside.text}</p>
          </div>
        </div>
        <div className="endline">
          {continueButton}
        </div>
      </section>
      <section className="spread family-reading">
        <Heading as="h2">{text.reading.heading}</Heading>
        <div className="family-columns">
          {text.reading.cards.map((card, i) => (
            <div key={i}>
              <Placeholder className="portrait">{card.placeholder}</Placeholder>
              <Heading as="h3">{card.name}</Heading>
              <p>{card.text}</p>
            </div>
          ))}
        </div>
        {nextLink}
      </section>
    </>
  )
}
