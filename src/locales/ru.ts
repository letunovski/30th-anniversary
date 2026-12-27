import type { Locale } from '../book.ts'
import type { pages } from '../pages.ts'

// All wording of the book. Change only what stands between the quotes.
// `label` names a page in its header, the contents, links to it and screen readers.
// `\n` in a `heading` starts a new line. More: EDITING.md.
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

  // Used on several pages
  shared: {
    book: 'Юбилейная книга',
    bookmarks: 'Закладки',
    contents: 'Содержание',
    continueReading: 'Продолжить чтение',
    down: '↓',
    forward: '→',
    back: '←',
  },

  pages: {
    cover: {
      label: 'Обложка',
      bookmark: { short: '⌂', long: 'Обложка' },
      date: '1997 — 2027',
      heading: '[КАРЬЕРОЧКА \n РОДНЕНЬКАЯ]',
      subtitle: '[Заголовок юбилейного издания]',
      openBook: 'Открыть книгу',
      jumpToContents: 'Перейти к содержанию',
      contents: {
        heading: 'Содержание',
        introduction: '[Вступительный текст]',
        label: 'Содержание книги',
      },
    },

    origin: {
      label: '1997',
      bookmark: { short: '1997', long: '[Название главы]' },
      heading: '[Заголовок главы]',
      introduction: '[Вступительный текст]',
      body: ['[Основной текст]'],
      media: { placeholder: '[Медиа]', caption: '[Подпись]' },
      sections: [
        {
          heading: '[Подзаголовок]',
          byline: '[Автор / дата]',
          body: ['[Основной текст]'],
          media: { placeholder: '[Документ]', caption: '[Подпись]' },
        },
      ],
    },

    foundation: {
      label: '1999–2007',
      bookmark: { short: '1999', long: '1999–2007' },
      heading: '[Заголовок главы]',
      introduction: '[Вводный текст]',
      events: [
        { date: '1999', name: '[Событие]', description: '[Описание]' },
        { date: '2005', name: '[Событие]', description: '[Описание]' },
        { date: '2007', name: '[Событие]', description: '[Описание]' },
      ],
      document: {
        heading: '[Заголовок документа]',
        description: '[Описание документа]',
        placeholder: '[Документ]',
      },
    },

    family: {
      label: '2014–2015',
      bookmark: { short: '2014', long: '2014–2015' },
      heading: '[Заголовок\nглавы]',
      introduction: '[Вводный текст]',
      placeholder: '[Медиа]',
      aside: { heading: '[Подзаголовок]', text: '[Текст]' },
      reading: {
        heading: '[Заголовок раздела]',
        cards: [
          { placeholder: '[Медиа]', name: '[Название]', text: '[Текст]' },
          { placeholder: '[Медиа]', name: '[Название]', text: '[Текст]' },
        ],
      },
    },

    voices: {
      label: '2019–2020',
      bookmark: { short: '2019', long: '2019–2020' },
      heading: '[Заголовок главы]',
      media: { placeholder: '[Медиа]', caption: '[Подпись]' },
      subheading: '[Подзаголовок]',
      introduction: '[Вступительный текст]',
      note: { text: '[Основной текст]', attribution: '[Автор]' },
      reading: {
        heading: '[Заголовок раздела]',
        articles: [
          { date: '2019', name: '[Название материала]', abstract: '[Аннотация]' },
          { date: '2020', name: '[Название материала]', abstract: '[Аннотация]' },
        ],
      },
    },

    campus: {
      label: '2024',
      bookmark: { short: '2024', long: '[Название главы]' },
      heading: '[Заголовок главы]',
      introduction: '[Текст]',
      media: { placeholder: '[Медиа]', caption: '[Подпись]' },
      reading: {
        heading: '[Заголовок раздела]',
        body: ['[Основной текст]', '[Дополнительный текст]'],
        media: { placeholder: '[Медиа]', caption: '[Подпись]' },
      },
    },

    today: {
      label: 'Сегодня',
      bookmark: { short: 'Сейчас', long: 'Сегодня' },
      heading: '[Заголовок главы]',
      introduction: '[Вступительный текст]',
      metrics: [
        { name: '[Показатель]', value: '[Значение]' },
        { name: '[Показатель]', value: '[Значение]' },
      ],
      media: { placeholder: '[Медиа]', caption: '[Подпись]' },
      reading: {
        heading: '[Заголовок раздела]',
        people: [
          { name: '[Имя]', story: '[История]' },
          { name: '[Имя]', story: '[История]' },
          { name: '[Имя]', story: '[История]' },
        ],
      },
    },

    future: {
      label: '2027',
      bookmark: { short: '2027', long: '[Название главы]' },
      heading: '[Заголовок главы]',
      introduction: '[Вступительный текст]',
      quote: { text: '[Цитата]', attribution: '[Автор]' },
      reading: {
        heading: '[Заголовок раздела]',
        body: ['[Основной текст]'],
        caption: '[Подпись]',
      },
    },
  },
}
