import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App.tsx'

test('книга рендерит обложку и все главы', () => {
  const { container } = render(<App />)
  expect(container.querySelector('#cover h1')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Открыть книгу' })).toBeTruthy()
  expect(container.querySelectorAll('.chapter')).toHaveLength(8)
  expect(container.querySelectorAll('.bookmark')).toHaveLength(8)
})

beforeEach(() => {
  Object.defineProperty(HTMLElement.prototype, 'scrollTo', { configurable: true, value: vi.fn() })
})

afterEach(() => {
  cleanup()
  history.replaceState(null, '', '/')
  Reflect.deleteProperty(HTMLElement.prototype, 'scrollTo')
})

function expectChapter(id: string, label: string) {
  expect(screen.getByRole('article').id).toBe(id)
  const bookmarks = within(screen.getByRole('navigation', { name: 'Закладки' }))
  expect(bookmarks.getByRole('button', { current: 'page' }).getAttribute('aria-label')).toBe(label)
  expect(screen.getByRole('status').textContent).toBe(label)
}

test('закладка и ссылка на следующую главу меняют страницу и адрес', () => {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: '2024' }))
  expectChapter('campus', '2024')
  expect(location.hash).toBe('#campus')
  fireEvent.click(screen.getByRole('button', { name: /Сегодня →/ }))
  expectChapter('today', 'Сегодня')
  expect(location.hash).toBe('#today')
})

test('стрелки листают главы в обе стороны до границ книги', () => {
  render(<App />)
  const press = (key: string) => fireEvent.keyDown(document.body, { key })
  press('ArrowLeft')
  expectChapter('cover', 'Обложка')
  press('ArrowRight')
  expectChapter('origin', '1997')
  press('ArrowLeft')
  expectChapter('cover', 'Обложка')
  fireEvent.click(screen.getByRole('button', { name: '2027' }))
  press('ArrowRight')
  expectChapter('future', '2027')
})

test('хеш выбирает главу при загрузке и при изменении адреса', () => {
  history.replaceState(null, '', '#family')
  render(<App />)
  expectChapter('family', '2014–2015')
  history.replaceState(null, '', '#voices')
  fireEvent(window, new HashChangeEvent('hashchange'))
  expectChapter('voices', '2019–2020')
  history.replaceState(null, '', '#unknown')
  fireEvent(window, new HashChangeEvent('hashchange'))
  expectChapter('voices', '2019–2020')
})

test('неизвестный хеш при загрузке открывает обложку', () => {
  history.replaceState(null, '', '#unknown')
  render(<App />)
  expectChapter('cover', 'Обложка')
})
