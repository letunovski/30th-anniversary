import type { Page } from '../chapters'

/** A bookmark has little room for its short text: a symbol on the cover is drawn large, a word of six letters or more small. */
function tabClass(short: string, isCover: boolean) {
  if (isCover && !/[\p{L}\p{N}]/u.test(short)) return 'tab-short tab-symbol'
  return short.split(/\s/).some((word) => word.length > 5) ? 'tab-short tab-long' : 'tab-short'
}

type Props = { book: Page[]; label: string; current: number; select: (index: number) => void }

export function Bookmarks({ book, label, current, select }: Props) {
  return (
    <nav className="bookmarks" aria-label={label}>
      {book.map((page, i) => (
        <button
          key={page.id}
          className="bookmark"
          type="button"
          aria-label={page.text.label}
          aria-current={i === current ? 'page' : undefined}
          style={{ '--tab': page.tab, '--tab-ink': page.tabInk } as React.CSSProperties}
          onClick={() => select(i)}
        >
          <span className={tabClass(page.text.bookmark.short, i === 0)}>{page.text.bookmark.short}</span>
          <span className="tab-text">{page.text.bookmark.long}</span>
        </button>
      ))}
    </nav>
  )
}
