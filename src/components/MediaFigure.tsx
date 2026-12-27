import { Placeholder } from './Placeholder'

export function MediaFigure({ media, className }: {
  media: { placeholder: string; caption: string }
  className: string
}) {
  return (
    <figure className="media">
      <Placeholder className={className}>{media.placeholder}</Placeholder>
      <figcaption>{media.caption}</figcaption>
    </figure>
  )
}
