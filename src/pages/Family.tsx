import type { LayoutProps } from '../chapters'
import { Heading } from '../components/Heading'
import { Placeholder } from '../components/Placeholder'
import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterEndline } from '../components/ChapterEndline'

export function Family({ text, contentsButton, continueButton, nextLink }: LayoutProps<'family'>) {
  return (
    <>
      <section className="spread opening family-opening">
        <ChapterHeader label={text.label}>{contentsButton}</ChapterHeader>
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
        <ChapterEndline>{continueButton}</ChapterEndline>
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
