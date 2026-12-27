import type { LayoutProps } from '../chapters'
import { Heading } from '../components/Heading'
import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterEndline } from '../components/ChapterEndline'
import { MediaFigure } from '../components/MediaFigure'

export function Today({ text, contentsButton, continueButton, nextLink }: LayoutProps<'today'>) {
  return (
    <>
      <section className="spread opening today-opening">
        <ChapterHeader label={text.label}>{contentsButton}</ChapterHeader>
        <div className="today-grid">
          <div className="today-copy">
            <Heading>{text.heading}</Heading>
            <p>{text.introduction}</p>
            <dl>
              {text.metrics.map((metric, i) => (
                <div key={i}>
                  <dt>{metric.name}</dt>
                  <dd>{metric.value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <MediaFigure className="portrait" media={text.media} />
        </div>
        <ChapterEndline>{continueButton}</ChapterEndline>
      </section>
      <section className="spread today-reading">
        <Heading as="h2">{text.reading.heading}</Heading>
        <div className="today-list">
          {text.reading.people.map((person, i) => (
            <div key={i}>
              <Heading as="h3">{person.name}</Heading>
              <p>{person.story}</p>
            </div>
          ))}
        </div>
        {nextLink}
      </section>
    </>
  )
}
