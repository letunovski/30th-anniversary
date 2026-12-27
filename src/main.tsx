import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './book.css'

import { withChapters } from './cms.ts'
import { pages } from './pages.ts'
import { ru } from './locales/ru.ts'

const book = withChapters(pages, ru, import.meta.glob('../chapters/*.json', { eager: true, import: 'default' }))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App {...book} />
  </StrictMode>,
)
