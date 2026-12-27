import { Fragment } from 'react'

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
