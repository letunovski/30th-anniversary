import { useCallback, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { BookConfig, PageConfig } from './book'

function pageIndex(pages: BookConfig, id: string) {
  return pages.findIndex((page) => page.id === id)
}

function addressedIndex(pages: BookConfig) {
  const id = window.location.hash.slice(1)
  return id ? pageIndex(pages, id) : 0
}

function setAddress(page: PageConfig) {
  history.replaceState(null, '', '#' + page.id)
}

const SWIPE_DISTANCE = 80
const SWIPE_DIRECTION_RATIO = 1.6
const ZOOM_THRESHOLD = 1.01

const SCROLL_KEYS = /^(Page(Up|Down)|Home|End|Arrow(Up|Down))$/

const BOOK_KEYS = /^(Tab|Enter| |Home|End|Page.+|Arrow.+)$/

export function useBookNavigation(pages: BookConfig) {
  const [current, setCurrent] = useState(() => Math.max(0, addressedIndex(pages)))
  const [starting, setStarting] = useState(true)
  const [keyboard, setKeyboard] = useState(false)
  const [pointer, setPointer] = useState('')
  const chapterRefs = useRef<(HTMLElement | null)[]>([])
  const touchRef = useRef<{ x: number; y: number } | null>(null)
  const currentRef = useRef(current)

  useEffect(() => {
    currentRef.current = current
  }, [current])

  const show = useCallback((index: number, focusPage = false) => {
    flushSync(() => setCurrent(index))
    currentRef.current = index
    const el = chapterRefs.current[index]
    if (el) {
      el.scrollTo({ top: 0 })
      if (focusPage) el.focus({ preventScroll: true })
    }
  }, [])

  const select = useCallback((index: number, opts: { focusPage?: boolean } = {}) => {
    if (index < 0 || index >= pages.length || index === currentRef.current) return
    show(index, opts.focusPage)
    setAddress(pages[index])
  }, [pages, show])

  useEffect(() => {
    let secondFrame: number | undefined
    const firstFrame = requestAnimationFrame(() => {
      secondFrame = requestAnimationFrame(() => setStarting(false))
    })
    return () => {
      cancelAnimationFrame(firstFrame)
      if (secondFrame !== undefined) cancelAnimationFrame(secondFrame)
    }
  }, [])

  useEffect(() => {
    chapterRefs.current[currentRef.current]?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    const onHash = () => {
      const index = addressedIndex(pages)
      if (index !== -1) show(index, true)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [pages, show])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey && !e.ctrlKey && !e.metaKey && BOOK_KEYS.test(e.key)) setKeyboard(true)
    }
    const onPress = (e: PointerEvent) => {
      setKeyboard(false)
      setPointer(e.pointerType)
    }
    const onMove = (e: PointerEvent) => setPointer(e.pointerType)
    document.addEventListener('keydown', onKey, true)
    document.addEventListener('pointerdown', onPress, true)
    document.addEventListener('pointermove', onMove, true)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      document.removeEventListener('pointerdown', onPress, true)
      document.removeEventListener('pointermove', onMove, true)
    }
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      const target = e.target instanceof Element ? e.target : null
      const editable = target?.closest('[contenteditable]')
      if (target?.closest('input, textarea, select') || (editable && editable.getAttribute('contenteditable') !== 'false')) return
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        select(currentRef.current + (e.key === 'ArrowRight' ? 1 : -1), { focusPage: true })
      }
      if (SCROLL_KEYS.test(e.key) && !target?.closest('.chapter')) {
        chapterRefs.current[currentRef.current]?.focus({ preventScroll: true })
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [select])

  const onTrackClick = (e: React.MouseEvent) => {
    if (!(e.target instanceof Element)) return
    const target = e.target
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
    const i = pageIndex(pages, button.dataset.go ?? '')
    if (i === -1) return
    select(i, { focusPage: true })
    if ('contents' in button.dataset) {
      const contents = chapterRefs.current[i]?.querySelector<HTMLElement>('.cover-contents')
      chapterRefs.current[i]?.scrollTo({ top: contents?.offsetTop })
    }
  }

  const onTouchStart = (e: React.TouchEvent) => {
    const onPage = e.target instanceof Element && e.target.closest('.track')
    const zoomed = (window.visualViewport?.scale ?? 1) > ZOOM_THRESHOLD
    const p = e.touches[0]
    touchRef.current = onPage && !zoomed && e.touches.length === 1 ? { x: p.clientX, y: p.clientY } : null
  }

  const onTouchEnd = (e: React.TouchEvent) => {
    const touch = touchRef.current
    touchRef.current = null
    if (!touch || e.changedTouches.length !== 1 || e.touches?.length > 0) return
    if ((window.visualViewport?.scale ?? 1) > ZOOM_THRESHOLD) return
    const p = e.changedTouches[0]
    const dx = p.clientX - touch.x
    const dy = p.clientY - touch.y
    if (Math.abs(dx) > SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy) * SWIPE_DIRECTION_RATIO) {
      select(currentRef.current + (dx < 0 ? 1 : -1), { focusPage: true })
    }
  }

  const onTouchCancel = () => {
    touchRef.current = null
  }
  return { current, starting, keyboard, pointer, chapterRefs, select, onTrackClick, onTouchStart, onTouchEnd, onTouchCancel }
}
