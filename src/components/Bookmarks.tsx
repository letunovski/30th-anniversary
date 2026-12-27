import { chapters } from '../chapters'
import { ru } from '../locales/ru'

type Props = { current: number; select: (index: number) => void }

export function Bookmarks({ current, select }: Props) {
  return (
    <nav className="bookmarks" aria-label={ru.bookmarks}>
      {chapters.map((b, i) => (
        <button
          key={b.id}
          className="bookmark"
          type="button"
          aria-label={b.label}
          aria-current={i === current ? 'page' : undefined}
          style={{ '--tab': b.tab, '--tab-ink': b.tabInk } as React.CSSProperties}
          onClick={() => select(i)}
        >
          <span className="tab-short">{b.short}</span>
          <span className="tab-text">{b.text}</span>
        </button>
      ))}
    </nav>
  )
}
