import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Relative base so the same build works on the web, inside Capacitor
// (file://) and inside Tauri without rebuilding.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2020',
    outDir: 'dist',
    sourcemap: false,
  },
  server: { port: 5173 },
})
