import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import App from './App.tsx'

test('книга рендерит обложку и все главы', () => {
  const { container } = render(<App />)
  expect(container.querySelector('#cover h1')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Открыть книгу' })).toBeTruthy()
  expect(container.querySelectorAll('.chapter')).toHaveLength(8)
  expect(container.querySelectorAll('.bookmark')).toHaveLength(8)
})
