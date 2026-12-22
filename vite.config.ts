import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const src = fileURLToPath(new URL('./src', import.meta.url))

// React API, Preact runtime: same components, ~45 KB less JS to parse on phones.
// (Types still come from @types/react.)
export default defineConfig({
  // GitHub Pages project-site URL: https://cyber-plus-plus.github.io/site/
  base: '/site/',
  plugins: [react()],
  // Listen on all interfaces so phones on the same LAN can open the dev/preview server.
  server: { host: true },
  preview: { host: true },
  resolve: {
    alias: {
      '@/': `${src}/`,
      react: 'preact/compat',
      'react-dom/test-utils': 'preact/test-utils',
      'react-dom/client': 'preact/compat/client',
      'react-dom': 'preact/compat',
      'react/jsx-runtime': 'preact/jsx-runtime',
      'react/jsx-dev-runtime': 'preact/jsx-dev-runtime',
    },
  },
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    chunkSizeWarningLimit: 700,
  },
})
