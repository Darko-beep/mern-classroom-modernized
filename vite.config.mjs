import { defineConfig, transformWithEsbuild } from 'vite'
import react from '@vitejs/plugin-react'

const jsxInClientJavaScript = {
  name: 'jsx-in-client-javascript',
  enforce: 'pre',
  async transform(code, id) {
    if (/[\\/]client[\\/].*\.js$/.test(id)) {
      return transformWithEsbuild(code, id, {
        loader: 'jsx',
        jsx: 'automatic'
      })
    }
  }
}

export default defineConfig({
  plugins: [jsxInClientJavaScript, react()],
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
      '/auth': 'http://localhost:3000'
    }
  },
  test: {
    environment: 'jsdom',
    setupFiles: './client/test-setup.js'
  }
})
