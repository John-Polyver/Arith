import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // <--- ADDS THIS: Allows Network Access
    proxy: {
      '/api': {
        target: 'http://localhost:5001', // This stays localhost (Vite talks to Server locally)
        changeOrigin: true,
        secure: false,
      },
    },
  },
})