import type { ComponentType } from 'react'
import type { LayoutName } from './book'
import type { LayoutProps } from './chapters'
import { Cover } from './pages/Cover'
import { Origin } from './pages/Origin'
import { Foundation } from './pages/Foundation'
import { Family } from './pages/Family'
import { Voices } from './pages/Voices'
import { Campus } from './pages/Campus'
import { Today } from './pages/Today'
import { Future } from './pages/Future'

/** Only a new layout needs an entry here, never a new page. */
export const LAYOUTS: { [Layout in LayoutName]: ComponentType<LayoutProps<Layout>> } = {
  cover: Cover,
  origin: Origin,
  foundation: Foundation,
  family: Family,
  voices: Voices,
  campus: Campus,
  today: Today,
  future: Future,
}
