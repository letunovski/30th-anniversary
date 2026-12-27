import type { LayoutProps } from '../chapters'
import { Heading } from '../components/Heading'
import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterEndline } from '../components/ChapterEndline'
import { MediaFigure } from '../components/MediaFigure'

export function Voices({ text, contentsButton, continueButton, nextLink }: LayoutProps<'voices'>) {
  return (
    <>
      <section className="spread opening journal-opening">
        <ChapterHeader label={text.label}>{contentsButton}</ChapterHeader>
        <Heading>{text.heading}</Heading>
        <div className="journal-grid">
          <MediaFigure className="journal-media" media={text.media} />
          <div className="journal-copy">
            <Heading as="h2">{text.subheading}</Heading>
            <p>{text.introduction}</p>
            <div className="journal-note">
              <p>{text.note.text}</p>
              <span>{text.note.attribution}</span>
            </div>
          </div>
        </div>
        <ChapterEndline>{continueButton}</ChapterEndline>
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
