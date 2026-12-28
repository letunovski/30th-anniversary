import type { Media } from '../book/types'
import { Placeholder } from './Placeholder'

export function MediaFigure({ media, className }: {
  media: Media
  className: string
}) {
  return (
    <figure className="media">
      <Placeholder className={className} picture={media} />
      <figcaption>{media.caption}</figcaption>
    </figure>
  )
}
