import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactElement } from 'react'

const CHAPTERS = [
  { id: 'cover', label: 'Обложка' },
  { id: 'origin', label: '1997' },
  { id: 'foundation', label: '1999–2007' },
  { id: 'family', label: '2014–2015' },
  { id: 'voices', label: '2019–2020' },
  { id: 'campus', label: '2024' },
  { id: 'today', label: 'Сегодня' },
  { id: 'future', label: '2027' },
] as const

const BOOKMARKS = [
  { go: 'cover', tab: '#d4dfca', tabInk: '#23352b', short: '⌂', text: 'Обложка', aria: 'Обложка' },
  { go: 'origin', tab: '#e5cc98', tabInk: '#342d25', short: '1997', text: '[Название главы]', aria: '1997' },
  { go: 'foundation', tab: '#c3d6e8', tabInk: '#243f60', short: '1999', text: '1999–2007', aria: '1999–2007' },
  { go: 'family', tab: '#edb4a0', tabInk: '#553327', short: '2014', text: '2014–2015', aria: '2014–2015' },
  { go: 'voices', tab: '#ded1e4', tabInk: '#44374b', short: '2019', text: '2019–2020', aria: '2019–2020' },
  { go: 'campus', tab: '#c6d6cb', tabInk: '#263d33', short: '2024', text: '[Название главы]', aria: '2024' },
  { go: 'today', tab: '#bbcbb8', tabInk: '#263b2b', short: 'Сейчас', text: 'Сегодня', aria: 'Сегодня' },
  { go: 'future', tab: '#d8b27d', tabInk: '#513422', short: '2027', text: '[Название главы]', aria: '2027' },
] as const

function chapterIndex(id: string) {
  return CHAPTERS.findIndex((c) => c.id === id)
}

function initialIndex() {
  const i = chapterIndex(window.location.hash.slice(1))
  return i === -1 ? 0 : i
}

function Placeholder({ className, children }: { className: string; children: string }) {
  return (
    <div className={`placeholder ${className}`}>{children}</div>
  )
}

function Cover() {
  return (
    <>
      <section className="spread opening cover-opening">
        <div className="cover-date">1997 — 2027</div>
        <div className="cover-content">
          <h1>
            [КАРЬЕРОЧКА <br /> РОДНЕНЬКАЯ]
          </h1>
          <div className="cover-meta">
            <p>[Заголовок юбилейного издания]</p>
            <button className="open-book" data-go="origin" type="button" aria-label="Открыть книгу">
              <span>Открыть книгу</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
        <div className="cover-bottom">
          <span>Обложка</span>
          <button className="scroll-more" type="button" aria-label="Перейти к содержанию">
            ↓
          </button>
        </div>
      </section>
      <section className="spread cover-contents">
        <div className="contents-left">
          <h2>Содержание</h2>
          <p>[Вступительный текст]</p>
        </div>
        <nav className="contents-index" aria-label="Содержание книги">
          {BOOKMARKS.slice(1).map((b) => (
            <button key={b.go} type="button" data-go={b.go}>
              <span>{b.aria}</span>
              <span>{b.text}</span>
              <span aria-hidden="true">→</span>
            </button>
          ))}
        </nav>
      </section>
    </>
  )
}

function Origin() {
  return (
    <>
      <section className="spread opening origin-opening">
        <header className="folio">
          <span>1997</span>
          <button type="button" data-go="cover">Содержание</button>
        </header>
        <div className="origin-grid">
          <div className="origin-copy">
            <h1>[Заголовок главы]</h1>
            <p className="lead">[Вступительный текст]</p>
            <p className="body-placeholder">[Основной текст]</p>
          </div>
          <figure className="media">
            <Placeholder className="landscape">[Медиа]</Placeholder>
            <figcaption>[Подпись]</figcaption>
          </figure>
        </div>
        <div className="endline">
          <button className="scroll-more" type="button" aria-label="Продолжить чтение">↓</button>
        </div>
      </section>
      <section className="spread origin-reading">
        <div className="reading-title">
          <h2>[Подзаголовок]</h2>
          <p>[Автор / дата]</p>
        </div>
        <div className="reading-detail">
          <p>[Основной текст]</p>
          <figure className="media">
            <Placeholder className="wide">[Документ]</Placeholder>
            <figcaption>[Подпись]</figcaption>
          </figure>
        </div>
        <button type="button" className="chapter-link" data-go="foundation">
          1999–2007 <span>→</span>
        </button>
      </section>
    </>
  )
}

function Foundation() {
  return (
    <>
      <section className="spread opening archive-opening">
        <header className="archive-masthead">
          <span>1999–2007</span>
          <button type="button" data-go="cover">Содержание</button>
        </header>
        <div className="archive-title">
          <h1>[Заголовок главы]</h1>
          <p>[Вводный текст]</p>
        </div>
        <div className="archive-index">
          <div>
            <time>1999</time>
            <h2>[Событие]</h2>
            <p>[Описание]</p>
          </div>
          <div>
            <time>2005</time>
            <h2>[Событие]</h2>
            <p>[Описание]</p>
          </div>
          <div>
            <time>2007</time>
            <h2>[Событие]</h2>
            <p>[Описание]</p>
          </div>
        </div>
        <div className="endline">
          <button className="scroll-more" type="button" aria-label="Продолжить чтение">↓</button>
        </div>
      </section>
      <section className="spread archive-reading">
        <div className="archive-detail">
          <div>
            <h2>[Заголовок документа]</h2>
            <p>[Описание документа]</p>
          </div>
          <Placeholder className="document">[Документ]</Placeholder>
        </div>
        <button type="button" className="chapter-link" data-go="family">
          2014–2015 <span>→</span>
        </button>
      </section>
    </>
  )
}

function Family() {
  return (
    <>
      <section className="spread opening family-opening">
        <header className="folio">
          <span>2014–2015</span>
          <button type="button" data-go="cover">Содержание</button>
        </header>
        <div className="family-heading">
          <h1>
            [Заголовок
            <br />
            главы]
          </h1>
          <p>[Вводный текст]</p>
        </div>
        <div className="family-composition">
          <Placeholder className="family-media">[Медиа]</Placeholder>
          <div className="family-aside">
            <h2>[Подзаголовок]</h2>
            <p>[Текст]</p>
          </div>
        </div>
        <div className="endline">
          <button className="scroll-more" type="button" aria-label="Продолжить чтение">↓</button>
        </div>
      </section>
      <section className="spread family-reading">
        <h2>[Заголовок раздела]</h2>
        <div className="family-columns">
          <div>
            <Placeholder className="portrait">[Медиа]</Placeholder>
            <h3>[Название]</h3>
            <p>[Текст]</p>
          </div>
          <div>
            <Placeholder className="portrait">[Медиа]</Placeholder>
            <h3>[Название]</h3>
            <p>[Текст]</p>
          </div>
        </div>
        <button type="button" className="chapter-link" data-go="voices">
          2019–2020 <span>→</span>
        </button>
      </section>
    </>
  )
}

function Voices() {
  return (
    <>
      <section className="spread opening journal-opening">
        <header className="folio">
          <span>2019–2020</span>
          <button type="button" data-go="cover">Содержание</button>
        </header>
        <h1>[Заголовок главы]</h1>
        <div className="journal-grid">
          <figure className="media">
            <Placeholder className="journal-media">[Медиа]</Placeholder>
            <figcaption>[Подпись]</figcaption>
          </figure>
          <div className="journal-copy">
            <h2>[Подзаголовок]</h2>
            <p>[Вступительный текст]</p>
            <div className="journal-note">
              <p>[Основной текст]</p>
              <span>[Автор]</span>
            </div>
          </div>
        </div>
        <div className="endline">
          <button className="scroll-more" type="button" aria-label="Продолжить чтение">↓</button>
        </div>
      </section>
      <section className="spread journal-reading">
        <h2>[Заголовок раздела]</h2>
        <div className="journal-list">
          <div>
            <time>2019</time>
            <div>
              <h3>[Название материала]</h3>
              <p>[Аннотация]</p>
            </div>
          </div>
          <div>
            <time>2020</time>
            <div>
              <h3>[Название материала]</h3>
              <p>[Аннотация]</p>
            </div>
          </div>
        </div>
        <button type="button" className="chapter-link" data-go="campus">
          2024 <span>→</span>
        </button>
      </section>
    </>
  )
}

function Campus() {
  return (
    <>
      <section className="spread opening campus-opening">
        <header className="folio">
          <span>2024</span>
          <button type="button" data-go="cover">Содержание</button>
        </header>
        <div className="campus-title">
          <h1>[Заголовок главы]</h1>
          <p>[Текст]</p>
        </div>
        <figure className="media">
          <Placeholder className="panorama">[Медиа]</Placeholder>
          <figcaption>[Подпись]</figcaption>
        </figure>
        <div className="endline">
          <button className="scroll-more" type="button" aria-label="Продолжить чтение">↓</button>
        </div>
      </section>
      <section className="spread campus-reading">
        <h2>[Заголовок раздела]</h2>
        <div className="campus-columns">
          <div>
            <p>[Основной текст]</p>
            <p>[Дополнительный текст]</p>
          </div>
          <figure className="media">
            <Placeholder className="landscape">[Медиа]</Placeholder>
            <figcaption>[Подпись]</figcaption>
          </figure>
        </div>
        <button type="button" className="chapter-link" data-go="today">
          Сегодня <span>→</span>
        </button>
      </section>
    </>
  )
}

function Today() {
  return (
    <>
      <section className="spread opening today-opening">
        <header className="folio">
          <span>Сегодня</span>
          <button type="button" data-go="cover">Содержание</button>
        </header>
        <div className="today-grid">
          <div className="today-copy">
            <h1>[Заголовок главы]</h1>
            <p>[Вступительный текст]</p>
            <dl>
              <div>
                <dt>[Показатель]</dt>
                <dd>[Значение]</dd>
              </div>
              <div>
                <dt>[Показатель]</dt>
                <dd>[Значение]</dd>
              </div>
            </dl>
          </div>
          <figure className="media">
            <Placeholder className="portrait">[Медиа]</Placeholder>
            <figcaption>[Подпись]</figcaption>
          </figure>
        </div>
        <div className="endline">
          <button className="scroll-more" type="button" aria-label="Продолжить чтение">↓</button>
        </div>
      </section>
      <section className="spread today-reading">
        <h2>[Заголовок раздела]</h2>
        <div className="today-list">
          <div>
            <h3>[Имя]</h3>
            <p>[История]</p>
          </div>
          <div>
            <h3>[Имя]</h3>
            <p>[История]</p>
          </div>
          <div>
            <h3>[Имя]</h3>
            <p>[История]</p>
          </div>
        </div>
        <button type="button" className="chapter-link" data-go="future">
          2027 <span>→</span>
        </button>
      </section>
    </>
  )
}

function Future() {
  return (
    <>
      <section className="spread opening future-opening">
        <header className="folio">
          <span>2027</span>
          <button type="button" data-go="cover">Содержание</button>
        </header>
        <div className="future-center">
          <h1>[Заголовок главы]</h1>
          <p>[Вступительный текст]</p>
          <div className="future-quote">
            <p>[Цитата]</p>
            <span>[Автор]</span>
          </div>
        </div>
        <div className="endline">
          <button className="scroll-more" type="button" aria-label="Продолжить чтение">↓</button>
        </div>
      </section>
      <section className="spread future-reading">
        <h2>[Заголовок раздела]</h2>
        <div>
          <p>[Основной текст]</p>
          <p>[Подпись]</p>
        </div>
        <button type="button" className="chapter-link" data-go="cover">
          Обложка <span>←</span>
        </button>
      </section>
    </>
  )
}

const PAGES: Record<string, () => ReactElement> = {
  cover: Cover,
  origin: Origin,
  foundation: Foundation,
  family: Family,
  voices: Voices,
  campus: Campus,
  today: Today,
  future: Future,
}

export default function App() {
  const [current, setCurrent] = useState(initialIndex)
  const [starting, setStarting] = useState(true)
  const chapterRefs = useRef<(HTMLElement | null)[]>([])
  const touchRef = useRef<{ x: number; y: number } | null>(null)
  const currentRef = useRef(current)

  useEffect(() => {
    currentRef.current = current
  }, [current])

  const select = useCallback((index: number, opts: { focusPage?: boolean; updateHash?: boolean } = {}) => {
    if (index < 0 || index >= CHAPTERS.length || index === currentRef.current) return
    setCurrent(index)
    const el = chapterRefs.current[index]
    if (el) {
      el.scrollTo({ top: 0 })
      if (opts.focusPage) el.focus({ preventScroll: true })
    }
    if (opts.updateHash !== false) {
      history.replaceState(null, '', '#' + CHAPTERS[index].id)
    }
  }, [])

  useEffect(() => {
    const id = requestAnimationFrame(() =>
      requestAnimationFrame(() => setStarting(false)),
    )
    const onHash = () => {
      const i = chapterIndex(window.location.hash.slice(1))
      if (i !== -1 && i !== currentRef.current) setCurrent(i)
    }
    window.addEventListener('hashchange', onHash)
    return () => {
      cancelAnimationFrame(id)
      window.removeEventListener('hashchange', onHash)
    }
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      const t = e.target as HTMLElement
      if (t.closest('input, textarea, select, [contenteditable=true]')) return
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        select(currentRef.current + (e.key === 'ArrowRight' ? 1 : -1), { focusPage: true })
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [select])

  const onTrackClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement
    const scrollButton = target.closest('.scroll-more')
    if (scrollButton) {
      const spread = scrollButton.closest('.spread')
      const next = spread?.nextElementSibling as HTMLElement | null
      if (next) {
        const chapter = chapterRefs.current[currentRef.current]
        chapter?.scrollTo({
          top: next.offsetTop,
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        })
      }
      return
    }
    const button = target.closest('button[data-go]') as HTMLButtonElement | null
    if (!button) return
    const i = chapterIndex(button.dataset.go ?? '')
    if (i !== -1) select(i, { focusPage: true })
  }

  const onTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) {
      touchRef.current = null
      return
    }
    const p = e.touches[0]
    touchRef.current = { x: p.clientX, y: p.clientY }
  }

  const onTouchEnd = (e: React.TouchEvent) => {
    const touch = touchRef.current
    touchRef.current = null
    if (!touch || e.changedTouches.length !== 1) return
    const p = e.changedTouches[0]
    const dx = p.clientX - touch.x
    const dy = p.clientY - touch.y
    if (Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy) * 1.6) {
      select(currentRef.current + (dx < 0 ? 1 : -1))
    }
  }

  return (
    <main
      className="book"
      aria-label="Юбилейная книга"
      onClick={onTrackClick}
    >
      <div
        className={`track${starting ? ' starting' : ''}`}
        id="track"
        style={{ '--position': current } as React.CSSProperties}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        onTouchCancel={() => (touchRef.current = null)}
      >
        {CHAPTERS.map((ch, i) => {
          const Page = PAGES[ch.id]
          const active = i === current
          return (
            <article
              key={ch.id}
              className={`chapter ${ch.id}`}
              id={ch.id}
              aria-label={ch.label}
              tabIndex={0}
              ref={(el) => {
                chapterRefs.current[i] = el
              }}
              inert={!active}
              aria-hidden={active ? undefined : 'true'}
            >
              <Page />
            </article>
          )
        })}
      </div>
      <nav className="bookmarks" aria-label="Закладки">
        {BOOKMARKS.map((b, i) => (
          <button
            key={b.go}
            className="bookmark"
            type="button"
            aria-label={b.aria}
            aria-current={i === current ? 'page' : undefined}
            style={{ '--tab': b.tab, '--tab-ink': b.tabInk } as React.CSSProperties}
            onClick={() => select(i)}
          >
            <span className="tab-short">{b.short}</span>
            <span className="tab-text">{b.text}</span>
          </button>
        ))}
      </nav>
      <div role="status" aria-live="polite" className="sr-only" id="chapter-status">
        {CHAPTERS[current].label}
      </div>
    </main>
  )
}
