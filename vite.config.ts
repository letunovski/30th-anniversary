import { readFileSync } from 'node:fs'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

import { githubLogin } from './cms/auth.ts'
import { buildBook } from './cms/book.ts'
import { config } from './cms/config.ts'
import { checkAddress, fillDocument } from './src/book.ts'
import { ru } from './src/locales/ru.ts'
import { pages } from './src/pages.ts'

const read = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8')
const admin = JSON.stringify(config)

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'book',
      configureServer(server) {
        server.watcher.on('all', (_event, path) => {
          if (path.startsWith(server.config.root + '/chapters/') && path.endsWith('.json')) void server.restart()
        })
        server.middlewares.use('/admin/github', githubLogin)
        server.middlewares.use('/admin/config.json', (_req, res) => {
          res.setHeader('Content-Type', 'application/json')
          res.end(admin)
        })
        server.middlewares.use((req, _res, next) => {
          if (req.url === '/admin/') req.url = '/admin/index.html'
          next()
        })
      },
      configurePreviewServer(server) {
        server.middlewares.use('/admin/github', githubLogin)
      },
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'admin/config.json', source: admin })
      },
      buildStart() {
        checkAddress(read('index.html'), read('public/robots.txt'), read('public/sitemap.xml'))
      },
      resolveId(id) {
        if (id === 'virtual:book') return '\0virtual:book'
      },
      load(id) {
        if (id !== '\0virtual:book') return
        const book = buildBook(pages, ru)
        return `export const { pages, ru } = ${JSON.stringify(book)}`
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
