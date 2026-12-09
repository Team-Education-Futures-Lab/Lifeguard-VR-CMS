import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// In the dev server /join and /join/<code> serve the phone page, as nginx does (specs/017 research R8).
const joinPage = {
  name: 'join-page',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (/^\/join(\/[^/?]*)?(\?.*)?$/.test(req.url)) req.url = '/join.html'
      next()
    })
  },
}

export default defineConfig({
  // Absolute base: history routes such as /admin/login must load assets from the root.
  base: '/',
  plugins: [vue(), joinPage],
  build: {
    // Two pages: the CMS and the light phone page of a classroom lesson (specs/017).
    rollupOptions: { input: { main: 'index.html', join: 'join.html' } },
  },
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
      '/media': 'http://localhost:3000',
    },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.js'],
    setupFiles: ['tests/setup.js'],
  },
})
