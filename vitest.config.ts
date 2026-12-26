import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
    css: false,
    server: {
      deps: {
        inline: [
          '@excalidraw/excalidraw',
          'roughjs',
          '@platejs/math',
          'katex',
          '@platejs/docx-io',
          'virtual-dom',
          'react-tweet',
          'react-lite-youtube-embed',
          'react-day-picker',
        ],
      },
    },
  },
})
