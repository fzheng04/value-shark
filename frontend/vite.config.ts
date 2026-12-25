import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // The backend, so the page only ever calls its own origin
  server: { proxy: { '/api': 'http://127.0.0.1:8081' } },
})
