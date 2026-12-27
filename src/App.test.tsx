import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import type { LayoutText } from './book.ts'
import { pages } from './pages.ts'
import { ru } from './locales/ru.ts'
import App from './App.tsx'

test('renders the cover and all sections', () => {
  const { openBook } = ru.pages[pages[0].content] as LayoutText['cover']
  const { container } = render(<App />)
  const cover = document.getElementById(pages[0].id)! // not a selector: an ID may begin with a digit
  expect(cover.querySelector('h1')).toBeTruthy()
  expect(screen.getByRole('button', { name: openBook })).toBe(document.querySelector('.open-book'))
  expect(container.querySelectorAll('.chapter')).toHaveLength(pages.length)
  expect(container.querySelectorAll('.bookmark')).toHaveLength(pages.length)
})
