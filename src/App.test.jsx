import { render, screen, within } from '@testing-library/react'
import { expect, test } from 'vitest'
import App from './App.jsx'

test('главная страница показывает заголовок юбилея', () => {
  render(<App />)
  const page = within(screen.getByRole('main'))
  expect(page.getByRole('heading', { level: 1, name: 'Карьерке 30 лет' })).toBeTruthy()
})
