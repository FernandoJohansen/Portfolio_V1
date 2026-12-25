import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  // vercel usa a raiz e o github pages uma pasta
  base: './',
  plugins: [react(), tailwindcss()],
})
