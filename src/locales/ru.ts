import cover from './cover.json' with { type: 'json' }
import type { Locale } from '../book.ts'
import type { pages } from '../pages.ts'

export const ru: Locale<typeof pages> = {
  document: {
    language: 'ru',
    title: '30 лет школе «Карьера» — юбилейная книга 1997–2027',
    description: 'История школы «Карьера» с 1997 года в интерактивной книге к 30-летию. Листайте главы о школьной жизни, событиях разных лет и планах на будущее.',
    school: 'Карьера',
    fallbackHeading: '30 лет школе «Карьера»',
    summary: 'Юбилейная книга рассказывает об истории школы с 1997 по 2027 год.',
    enableJS: 'Чтобы листать главы, включите JavaScript.',
  },

  shared: {
    book: 'Юбилейная книга',
    bookmarks: 'Закладки',
    contents: 'Содержание',
    continueReading: 'Продолжить чтение',
    down: '↓',
    forward: '→',
    back: '←',
  },

  pages: { cover },
}
