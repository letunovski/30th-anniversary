// A small, complete book for the tests. They do not use the real pages.ts and ru.ts, so those can be edited freely.
// Every layout is here once with all its parts, every text is different, and no ID or text key is a layout's name.
import type { Locale } from './book.ts'
import { definePages } from './book.ts'

export const pages = definePages([
  { id: 'start', layout: 'cover', content: 'title', tab: '#101112', tabInk: '#f0f1f2' },
  { id: 'spring', layout: 'origin', content: 'firstYears', tab: '#202122', tabInk: '#e0e1e2' },
  { id: 'archive', layout: 'foundation', content: 'papers', tab: '#303132', tabInk: '#d0d1d2' },
  { id: 'people', layout: 'family', content: 'portraits', tab: '#404142', tabInk: '#c0c1c2' },
  { id: 'reports', layout: 'voices', content: 'articles', tab: '#505152', tabInk: '#b0b1b2' },
  { id: 'meadow', layout: 'campus', content: 'plants', tab: '#606162', tabInk: '#a0a1a2' },
  { id: 'summer-2024', layout: 'today', content: 'present', tab: '#707172', tabInk: '#909192' },
  { id: 'plans', layout: 'future', content: 'outlook', tab: '#abc', tabInk: '#DEF' },
])

export const locale: Locale<typeof pages> = {
  document: { language: 'en-GB', title: 'Test book', description: 'Overview', school: 'Name', fallbackHeading: 'Book', summary: 'Summary', enableJS: 'Enable JS' },
  shared: {
    book: 'The whole book',
    bookmarks: 'Row of bookmarks',
    contents: 'To the contents',
    continueReading: 'Read on',
    down: 'v',
    forward: '>',
    back: '<',
  },
  pages: {
    title: {
      label: 'Start label',
      bookmark: { short: '*', long: 'Start bookmark' },
      date: 'Start date',
      heading: 'Start\nheading',
      subtitle: 'Start subtitle',
      openBook: 'Open the first page',
      jumpToContents: 'Go down to the contents',
      contents: { heading: 'List\nheading', introduction: 'List introduction', label: 'List of pages' },
    },
    firstYears: {
      label: 'Spring label',
      bookmark: { short: 'Spr', long: 'Spring bookmark' },
      heading: 'Spring\nheading',
      introduction: 'Spring introduction',
      body: ['Spring paragraph 1', 'Spring paragraph 2'],
      media: { placeholder: 'Spring frame', caption: 'Spring caption' },
      sections: [
        {
          heading: 'Section 1\nheading',
          byline: 'Section 1 byline',
          body: ['Section 1 paragraph 1', 'Section 1 paragraph 2'],
          media: { placeholder: 'Section 1 frame', caption: 'Section 1 caption' },
        },
        { heading: 'Section 2\nheading', body: ['Section 2 paragraph'] },
      ],
    },
    papers: {
      label: 'Archive label',
      bookmark: { short: 'Arc', long: 'Archive bookmark' },
      heading: 'Archive\nheading',
      introduction: 'Archive introduction',
      events: [
        { date: 'Event 1 date', name: 'Event 1\nname', description: 'Event 1 description' },
        { date: 'Event 2 date', name: 'Event 2\nname', description: 'Event 2 description' },
      ],
      document: { heading: 'Document\nheading', description: 'Document description', placeholder: 'Document frame' },
    },
    portraits: {
      label: 'People label',
      bookmark: { short: 'Peo', long: 'People bookmark' },
      heading: 'People\nheading',
      introduction: 'People introduction',
      placeholder: 'People frame',
      aside: { heading: 'Aside\nheading', text: 'Aside text' },
      reading: {
        heading: 'Cards\nheading',
        cards: [
          { placeholder: 'Card 1 frame', name: 'Card 1\nname', text: 'Card 1 text' },
          { placeholder: 'Card 2 frame', name: 'Card 2\nname', text: 'Card 2 text' },
        ],
      },
    },
    articles: {
      label: 'Reports label',
      bookmark: { short: 'Rep', long: 'Reports bookmark' },
      heading: 'Reports\nheading',
      media: { placeholder: 'Reports frame', caption: 'Reports caption' },
      subheading: 'Reports\nsubheading',
      introduction: 'Reports introduction',
      note: { text: 'Note text', attribution: 'Note attribution' },
      reading: {
        heading: 'Articles\nheading',
        articles: [
          { date: 'Article 1 date', name: 'Article 1\nname', abstract: 'Article 1 abstract' },
          { date: 'Article 2 date', name: 'Article 2\nname', abstract: 'Article 2 abstract' },
        ],
      },
    },
    plants: {
      label: 'Meadow label',
      bookmark: { short: 'Mea', long: 'Meadow bookmark' },
      heading: 'Meadow\nheading',
      introduction: 'Meadow introduction',
      media: { placeholder: 'Meadow frame', caption: 'Meadow caption' },
      reading: {
        heading: 'Plants\nheading',
        body: ['Plants paragraph 1', 'Plants paragraph 2'],
        media: { placeholder: 'Plants frame', caption: 'Plants caption' },
      },
    },
    present: {
      label: 'Summer label',
      bookmark: { short: 'Sum', long: 'Summer bookmark' },
      heading: 'Summer\nheading',
      introduction: 'Summer introduction',
      metrics: [
        { name: 'Metric 1 name', value: 'Metric 1 value' },
        { name: 'Metric 2 name', value: 'Metric 2 value' },
      ],
      media: { placeholder: 'Summer frame', caption: 'Summer caption' },
      reading: {
        heading: 'Persons\nheading',
        people: [
          { name: 'Person 1\nname', story: 'Person 1 story' },
          { name: 'Person 2\nname', story: 'Person 2 story' },
        ],
      },
    },
    outlook: {
      label: 'Plans label',
      bookmark: { short: 'Pla', long: 'Plans bookmark' },
      heading: 'Plans\nheading',
      introduction: 'Plans introduction',
      quote: { text: 'Quote text', attribution: 'Quote attribution' },
      reading: { heading: 'Ideas\nheading', body: ['Ideas paragraph 1', 'Ideas paragraph 2'], caption: 'Ideas caption' },
    },
  },
}
