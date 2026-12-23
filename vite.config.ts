import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'

// `--mode preview-demo` builds a copy that runs from any folder without a server.
export default defineConfig(({ mode }) => ({
  base: mode === 'preview-demo' ? './' : '/',
  plugins: [react(), tailwind()],
}))
