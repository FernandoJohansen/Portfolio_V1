import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  // Relative, because Vercel serves the site from the root and GitHub Pages from a folder.
  base: './',
  plugins: [react(), tailwindcss()],
})
