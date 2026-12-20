import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [react()],
  optimizeDeps: { entries: ['index.html'] },
  server: { watch: { ignored: ['**/output/**'] } },
  build: {
    target: 'es2022',
    assetsInlineLimit: 2048,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'vendor', test: /node_modules/ },
            { name: 'history', test: /[\\/]src[\\/](history|i18n)[\\/]/ },
            { name: 'simulation', test: /[\\/]src[\\/](game|lab|finance)[\\/]/ },
          ],
        },
      },
    },
  },
})
