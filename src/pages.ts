import { definePages } from './book.ts'

// The pages in reading order, the cover first. Contents, bookmarks and links follow this list.
// The text is in locales/ru.ts. How to add or move a page: EDITING.md.
export const pages = definePages([
  { id: 'cover', layout: 'cover', content: 'cover', tab: '#d4dfca', tabInk: '#23352b' },
  { id: 'origin', layout: 'origin', content: 'origin', tab: '#e5cc98', tabInk: '#342d25' },
  { id: 'foundation', layout: 'foundation', content: 'foundation', tab: '#c3d6e8', tabInk: '#243f60' },
  { id: 'family', layout: 'family', content: 'family', tab: '#edb4a0', tabInk: '#553327' },
  { id: 'voices', layout: 'voices', content: 'voices', tab: '#ded1e4', tabInk: '#44374b' },
  { id: 'campus', layout: 'campus', content: 'campus', tab: '#c6d6cb', tabInk: '#263d33' },
  { id: 'today', layout: 'today', content: 'today', tab: '#bbcbb8', tabInk: '#263b2b' },
  { id: 'future', layout: 'future', content: 'future', tab: '#d8b27d', tabInk: '#513422' },
])
