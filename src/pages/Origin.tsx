import { Fragment } from 'react'
import type { LayoutProps } from '../chapters'
import { Heading } from '../components/Heading'
import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterEndline } from '../components/ChapterEndline'
import { MediaFigure } from '../components/MediaFigure'
import { Paragraphs } from '../components/Paragraphs'

export function Origin({ text, contentsButton, continueButton, nextLink }: LayoutProps<'origin'>) {
  return (
    <>
      <section className="spread opening origin-opening">
        <ChapterHeader label={text.label}>{contentsButton}</ChapterHeader>
        <div className="origin-grid">
          <div className="origin-copy">
            <Heading>{text.heading}</Heading>
            <p className="lead">{text.introduction}</p>
            <Paragraphs body={text.body} className="body-placeholder" />
          </div>
          {text.media && (
            <MediaFigure className="landscape" media={text.media} />
          )}
        </div>
        <ChapterEndline>{continueButton}</ChapterEndline>
      </section>
      <section className="spread origin-reading">
        {text.sections.map((section, i) => (
          <Fragment key={i}>
            <div className="reading-title">
              <Heading as="h2">{section.heading}</Heading>
              {section.byline && <p>{section.byline}</p>}
            </div>
            <div className="reading-detail">
              <Paragraphs body={section.body} />
              {section.media && (
                <MediaFigure className="wide" media={section.media} />
              )}
            </div>
          </Fragment>
        ))}
        {nextLink}
      </section>
    </>
  )
}
