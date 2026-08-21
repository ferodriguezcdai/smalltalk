import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages serves the app from /<repo>/ rather than the domain root, so the
// base path is injected at build time only. Dev and preview stay at "/".
export default defineConfig({
  plugins: [react()],
  base: process.env.DEPLOY_BASE || '/',
  server: {
    port: 5173,
  },
})
