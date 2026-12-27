import type { LayoutProps } from '../chapters'
import { Heading } from '../components/Heading'

export function Cover({ text, chapters, shared }: LayoutProps<'cover'>) {
  return (
    <>
      <section className="spread opening cover-opening">
        <div className="cover-date">{text.date}</div>
        <div className="cover-content">
          <Heading>{text.heading}</Heading>
          <div className="cover-meta">
            <p>{text.subtitle}</p>
            <button className="open-book" data-go={chapters[0]?.id} type="button" disabled={!chapters.length}>
              <span>{text.openBook}</span>
              <span aria-hidden="true">{shared.forward}</span>
            </button>
          </div>
        </div>
        <div className="cover-bottom">
          <span>{text.label}</span>
          <button className="scroll-more" type="button" aria-label={text.jumpToContents}>
            {shared.down}
          </button>
        </div>
      </section>
      <section className="spread cover-contents">
        <div className="contents-left">
          <Heading as="h2">{text.contents.heading}</Heading>
          <p>{text.contents.introduction}</p>
        </div>
        <nav className="contents-index" aria-label={text.contents.label}>
          {chapters.map((chapter) => (
            <button key={chapter.id} type="button" data-go={chapter.id}>
              <span>{chapter.text.label}</span>
              <span>{chapter.text.bookmark.long}</span>
              <span aria-hidden="true">{shared.forward}</span>
            </button>
          ))}
        </nav>
      </section>
    </>
  )
}
