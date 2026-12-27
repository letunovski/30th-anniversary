import { Fragment } from 'react'

/** Every heading of the book: h1 is a page's main heading. Each \n in the text becomes a line break. */
export function Heading({ as: Tag = 'h1', children }: { as?: 'h1' | 'h2' | 'h3'; children: string }) {
  return (
    <Tag>
      {children.split('\n').map((line, i) => (
        <Fragment key={i}>
          {i > 0 && <br />}
          {line}
        </Fragment>
      ))}
    </Tag>
  )
}
