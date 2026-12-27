import type { ReactNode } from 'react'

export function ChapterHeader({ label, children, className = 'folio' }: {
  label: string
  children: ReactNode
  className?: string
}) {
  return (
    <header className={className}>
      <span>{label}</span>
      {children}
    </header>
  )
}
