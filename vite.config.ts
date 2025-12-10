import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import path from 'path'
import { copyFileSync } from 'fs'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    // Plugin to copy manifest.json to dist folder
    {
      name: 'copy-manifest',
      generateBundle() {
        // Copy manifest.json to dist folder
        copyFileSync(
          path.resolve(process.cwd(), 'manifest.json'),
          path.resolve(process.cwd(), 'dist/manifest.json')
        )
      }
    }
  ],
  build: {
    rollupOptions: {
      input: {
        popup: path.resolve(process.cwd(), 'index.html'),
        serviceWorker: path.resolve(process.cwd(), 'src/background/serviceWorker.ts'),
      },
      output: {
        entryFileNames: (chunk) => {
          // Keep service worker at root level for manifest.json
          if (chunk.name === 'serviceWorker') {
            return 'serviceWorker.js'
          }
          return 'assets/[name]-[hash].js'
        },
      },
    },
  },
  define: {
    'process.env': {}
  }
})
