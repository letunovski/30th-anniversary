import { readFileSync } from 'node:fs'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

import { checkAddress, checkLocale, fillDocument } from './src/book.ts'
import { ru } from './src/locales/ru.ts'
import { pages } from './src/pages.ts'

const read = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8')

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'book',
      buildStart() {
        checkLocale(pages, ru)
        checkAddress(read('index.html'), read('public/robots.txt'), read('public/sitemap.xml'))
      },
      transformIndexHtml: (html) => fillDocument(html, ru.document),
    },
    {
      name: 'staging-noindex',
      apply: 'build',
      transformIndexHtml() {
        // CI publishes pull requests under staging/pr-<number>/.
        if (!process.env.SUBDIR) return
        return [{ tag: 'meta', attrs: { name: 'robots', content: 'noindex' } }]
      },
    },
  ],
  base: './',
  test: { environment: 'jsdom', maxConcurrency: 3 }, // build.test.ts: at most three real builds at a time
})
