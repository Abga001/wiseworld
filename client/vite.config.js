import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// In development, open the games at /play and /play/paper-plane like the live site does.
const gamePages = {
  name: 'wiseworld-game-pages',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      const path = (req.url || '').split('?')[0]
      if (path === '/play' || path === '/play/') req.url = '/play/index.html'
      if (path === '/play/paper-plane' || path === '/play/paper-plane/') req.url = '/play/paper-plane/index.html'
      next()
    })
  },
}

export default defineConfig({
  plugins: [react(), gamePages],
  server: {
    port: 5173,
    // In development the API runs on :4000; the proxy keeps cookies same-origin.
    proxy: { '/api': 'http://localhost:4000' },
  },
})
