import { readdirSync, readFileSync } from 'node:fs'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

import { withChapters } from './src/cms.ts'
import { checkAddress, fillDocument } from './src/book.ts'
import { ru } from './src/locales/ru.ts'
import { pages } from './src/pages.ts'

const read = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8')

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'book',
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          if (req.url === '/admin/') req.url = '/admin/index.html'
          next()
        })
      },
      buildStart() {
        const files = readdirSync('chapters').filter(name => name.endsWith('.json'))
        withChapters(pages, ru, Object.fromEntries(files.map(name => {
          const path = 'chapters/' + name
          return [path, JSON.parse(read(path))]
        })))
        checkAddress(read('index.html'), read('public/robots.txt'), read('public/sitemap.xml'))
      },
      transformIndexHtml: (html) => fillDocument(html, ru.document),
    },
    {
      name: 'staging-noindex',
      apply: 'build',
      transformIndexHtml() {
        if (!process.env.SUBDIR) return
        return [{ tag: 'meta', attrs: { name: 'robots', content: 'noindex' } }]
      },
    },
  ],
  base: './',
  test: { environment: 'jsdom', maxConcurrency: 3 },
})
