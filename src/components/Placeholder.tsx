import type { Picture } from '../book/types'

export function Placeholder({ className, picture }: { className: string; picture: Picture }) {
  if (picture.image) return <img className={className} src={`.${picture.image}`} alt={picture.placeholder} loading="lazy" />
  return <div className={`placeholder ${className}`}>{picture.placeholder}</div>
}
