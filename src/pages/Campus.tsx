import type { LayoutProps } from '../chapters'
import { Heading } from '../components/Heading'
import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterEndline } from '../components/ChapterEndline'
import { MediaFigure } from '../components/MediaFigure'
import { Paragraphs } from '../components/Paragraphs'

export function Campus({ text, contentsButton, continueButton, nextLink }: LayoutProps<'campus'>) {
  return (
    <>
      <section className="spread opening campus-opening">
        <ChapterHeader label={text.label}>{contentsButton}</ChapterHeader>
        <div className="campus-title">
          <Heading>{text.heading}</Heading>
          <p>{text.introduction}</p>
        </div>
        <MediaFigure className="panorama" media={text.media} />
        <ChapterEndline>{continueButton}</ChapterEndline>
      </section>
      <section className="spread campus-reading">
        <Heading as="h2">{text.reading.heading}</Heading>
        <div className="campus-columns">
          <div>
            <Paragraphs body={text.reading.body} />
          </div>
          <MediaFigure className="landscape" media={text.reading.media} />
        </div>
        {nextLink}
      </section>
    </>
  )
}
