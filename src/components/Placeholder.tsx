export function Placeholder({ className, children }: { className: string; children: string }) {
  return (
    <div className={`placeholder ${className}`}>{children}</div>
  )
}
