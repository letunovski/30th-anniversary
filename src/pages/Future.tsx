import type { LayoutProps } from '../chapters'
import { Heading } from '../components/Heading'
import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterEndline } from '../components/ChapterEndline'
import { Paragraphs } from '../components/Paragraphs'

export function Future({ text, contentsButton, continueButton, nextLink }: LayoutProps<'future'>) {
  return (
    <>
      <section className="spread opening future-opening">
        <ChapterHeader label={text.label}>{contentsButton}</ChapterHeader>
        <div className="future-center">
          <Heading>{text.heading}</Heading>
          <p>{text.introduction}</p>
          <div className="future-quote">
            <p>{text.quote.text}</p>
            <span>{text.quote.attribution}</span>
          </div>
        </div>
        <ChapterEndline>{continueButton}</ChapterEndline>
      </section>
      <section className="spread future-reading">
        <Heading as="h2">{text.reading.heading}</Heading>
        <div>
          <Paragraphs body={text.reading.body} />
          <p>{text.reading.caption}</p>
        </div>
        {nextLink}
      </section>
    </>
  )
}
