import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import { VitePWA } from 'vite-plugin-pwa'

/** Public builds ship only what a scholar has approved. Drafts never reach the bundle. */
const approvedOnly = (): Plugin => ({
  name: 'approved-content-only',
  enforce: 'pre',
  load(id) {
    if (!/\/content\/(deeds|notices)\.json$/.test(id)) return
    const all = JSON.parse(readFileSync(id, 'utf8')) as { status: string }[]
    return JSON.stringify(all.filter((x) => x.status === 'approved'))
  },
})

/** Trial builds carry unreviewed content, so ask search engines not to list them. */
const noIndex = (): Plugin => ({
  name: 'trial-noindex',
  transformIndexHtml: () => [{ tag: 'meta', attrs: { name: 'robots', content: 'noindex' }, injectTo: 'head' }],
})

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [
    ...(mode === 'production' ? [approvedOnly()] : [noIndex()]),
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script-defer',
      workbox: { globPatterns: ['**/*.{js,css,html,woff2,png,svg}'] },
      manifest: {
        name: 'ചെറിയ അമൽ · Cheriya Amal',
        short_name: 'Cheriya Amal',
        description: 'Small deeds, done constantly.',
        lang: 'ml',
        display: 'standalone',
        background_color: '#f3f7f6',
        theme_color: '#0b5c63',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { include: ['tests/unit/**/*.test.ts'] },
}))
