import type { ReactNode } from 'react'

export function ChapterEndline({ children }: { children: ReactNode }) {
  return <div className="endline">{children}</div>
}
