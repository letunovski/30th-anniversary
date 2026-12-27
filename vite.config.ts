import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [
    react(),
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
  test: { environment: 'jsdom' },
})
