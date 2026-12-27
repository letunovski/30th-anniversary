import type { ComponentType } from 'react'
import { chapters } from './chapters'
import { Cover } from './pages/Cover'
import { Origin } from './pages/Origin'
import { Foundation } from './pages/Foundation'
import { Family } from './pages/Family'
import { Voices } from './pages/Voices'
import { Campus } from './pages/Campus'
import { Today } from './pages/Today'
import { Future } from './pages/Future'

export const pages: Record<(typeof chapters)[number]['id'], ComponentType> = {
  cover: Cover,
  origin: Origin,
  foundation: Foundation,
  family: Family,
  voices: Voices,
  campus: Campus,
  today: Today,
  future: Future,
}
