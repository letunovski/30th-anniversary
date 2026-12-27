export function Paragraphs({ body, className }: { body: readonly string[]; className?: string }) {
  return body.map((paragraph, index) => (
    <p className={className} key={index}>{paragraph}</p>
  ))
}
