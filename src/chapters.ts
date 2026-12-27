import { ru } from './locales/ru'

export const chapters = [
  { id: 'cover', tab: '#d4dfca', tabInk: '#23352b', ...ru.chapters.cover },
  { id: 'origin', tab: '#e5cc98', tabInk: '#342d25', ...ru.chapters.origin },
  { id: 'foundation', tab: '#c3d6e8', tabInk: '#243f60', ...ru.chapters.foundation },
  { id: 'family', tab: '#edb4a0', tabInk: '#553327', ...ru.chapters.family },
  { id: 'voices', tab: '#ded1e4', tabInk: '#44374b', ...ru.chapters.voices },
  { id: 'campus', tab: '#c6d6cb', tabInk: '#263d33', ...ru.chapters.campus },
  { id: 'today', tab: '#bbcbb8', tabInk: '#263b2b', ...ru.chapters.today },
  { id: 'future', tab: '#d8b27d', tabInk: '#513422', ...ru.chapters.future },
] as const
