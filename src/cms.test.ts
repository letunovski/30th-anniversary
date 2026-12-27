import { expect, test } from 'vitest'
import { withChapters } from './cms.ts'
import { ru } from './locales/ru.ts'
import { pages } from './pages.ts'

const entry = {
  id: '2012', after: 'foundation', label: '2012', heading: 'Наш класс',
  introduction: 'Введение', body: 'Раз\n\nДва', subheading: 'Встреча', reading: 'Текст',
}

test('CMS inserts chapters in filename order without mutating the original book', () => {
  const book = withChapters(pages, ru, {
    'chapters/2013.json': { ...entry, id: '2013' },
    'chapters/2012.json': entry,
  })
  expect(book.pages.slice(2, 6).map(page => page.id)).toEqual(['foundation', '2012', '2013', 'family'])
  expect(book.locale.pages['2012']).toMatchObject({
    bookmark: { short: '2012', long: 'Наш класс' },
    body: ['Раз', 'Два'], sections: [{ heading: 'Встреча', body: ['Текст'] }],
  })
  expect(ru.pages).not.toHaveProperty('2012')
})

test.each([{ body: ' ' }, { reading: [] }, { after: 'missing' }, { id: 'other' }])(
  'invalid chapter reports filename for %o', change => {
    expect(() => withChapters(pages, ru, { '2012.json': { ...entry, ...change } })).toThrow('2012.json')
  },
)

test('CMS cannot replace a built-in chapter', () => {
  expect(() => withChapters(pages, ru, { 'origin.json': { ...entry, id: 'origin' } })).toThrow('already taken')
})
