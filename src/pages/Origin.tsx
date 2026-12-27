import { Fragment } from 'react'
import type { LayoutProps } from '../chapters'
import { Heading } from '../components/Heading'
import { Placeholder } from '../components/Placeholder'

export function Origin({ text, contentsButton, continueButton, nextLink }: LayoutProps<'origin'>) {
  return (
    <>
      <section className="spread opening origin-opening">
        <header className="folio">
          <span>{text.label}</span>
          {contentsButton}
        </header>
        <div className="origin-grid">
          <div className="origin-copy">
            <Heading>{text.heading}</Heading>
            <p className="lead">{text.introduction}</p>
            {text.body.map((paragraph, i) => (
              <p className="body-placeholder" key={i}>{paragraph}</p>
            ))}
          </div>
          {text.media && (
            <figure className="media">
              <Placeholder className="landscape">{text.media.placeholder}</Placeholder>
              <figcaption>{text.media.caption}</figcaption>
            </figure>
          )}
        </div>
        <div className="endline">
          {continueButton}
        </div>
      </section>
      <section className="spread origin-reading">
        {text.sections.map((section, i) => (
          <Fragment key={i}>
            <div className="reading-title">
              <Heading as="h2">{section.heading}</Heading>
              {section.byline && <p>{section.byline}</p>}
            </div>
            <div className="reading-detail">
              {section.body.map((paragraph, j) => (
                <p key={j}>{paragraph}</p>
              ))}
              {section.media && (
                <figure className="media">
                  <Placeholder className="wide">{section.media.placeholder}</Placeholder>
                  <figcaption>{section.media.caption}</figcaption>
                </figure>
              )}
            </div>
          </Fragment>
        ))}
        {nextLink}
      </section>
    </>
  )
}
