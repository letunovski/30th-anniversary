import { useCallback, useEffect, useRef, useState } from 'react'
import { chapters } from './chapters'

function chapterIndex(id: string) {
  return chapters.findIndex((c) => c.id === id)
}

function initialIndex() {
  const i = chapterIndex(window.location.hash.slice(1))
  return i === -1 ? 0 : i
}

export function useBookNavigation() {
  const [current, setCurrent] = useState(initialIndex)
  const [starting, setStarting] = useState(true)
  const chapterRefs = useRef<(HTMLElement | null)[]>([])
  const touchRef = useRef<{ x: number; y: number } | null>(null)
  const currentRef = useRef(current)

  useEffect(() => {
    currentRef.current = current
  }, [current])

  const select = useCallback((index: number, opts: { focusPage?: boolean; updateHash?: boolean } = {}) => {
    if (index < 0 || index >= chapters.length || index === currentRef.current) return
    setCurrent(index)
    const el = chapterRefs.current[index]
    if (el) {
      el.scrollTo({ top: 0 })
      if (opts.focusPage) el.focus({ preventScroll: true })
    }
    if (opts.updateHash !== false) {
      history.replaceState(null, '', '#' + chapters[index].id)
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

  const onTouchCancel = () => { touchRef.current = null }

  return { current, starting, chapterRefs, select, onTrackClick, onTouchStart, onTouchEnd, onTouchCancel }
}
