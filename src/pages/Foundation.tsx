import type { LayoutProps } from '../chapters'
import { Heading } from '../components/Heading'
import { Placeholder } from '../components/Placeholder'

export function Foundation({ text, contentsButton, continueButton, nextLink }: LayoutProps<'foundation'>) {
  return (
    <>
      <section className="spread opening archive-opening">
        <header className="archive-masthead">
          <span>{text.label}</span>
          {contentsButton}
        </header>
        <div className="archive-title">
          <Heading>{text.heading}</Heading>
          <p>{text.introduction}</p>
        </div>
        <div className="archive-index">
          {text.events.map((event, i) => (
            <div key={i}>
              <time>{event.date}</time>
              <Heading as="h2">{event.name}</Heading>
              <p>{event.description}</p>
            </div>
          ))}
        </div>
        <div className="endline">
          {continueButton}
        </div>
      </section>
      <section className="spread archive-reading">
        <div className="archive-detail">
          <div>
            <Heading as="h2">{text.document.heading}</Heading>
            <p>{text.document.description}</p>
          </div>
          <Placeholder className="document">{text.document.placeholder}</Placeholder>
        </div>
        {nextLink}
      </section>
    </>
  )
}
