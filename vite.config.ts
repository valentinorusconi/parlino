import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import type { ViteDevServer, PreviewServer } from 'vite'

async function accounts(server: ViteDevServer | PreviewServer) {
  const { createApi } = await import('./server/api.mjs')
  const api = createApi()
  server.middlewares.use(api)
  server.httpServer?.once('close', api.close)
}

export default defineConfig({
  plugins: [react(), {
    name: 'parlino-accounts',
    configureServer: accounts,
    configurePreviewServer: accounts,
  }],
  server: { fs: { deny: ['**/.env*', '**/.git/**', '**/data/**', '**/*.sqlite*', '**/*.{crt,pem}'] } },
  test: { include: ['src/**/*.test.ts'] },
})
