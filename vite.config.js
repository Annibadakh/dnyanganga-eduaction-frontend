import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    // Some libraries read process.env; give them an empty object instead of
    // baking the build machine's environment variables into the bundle.
    // App settings come from import.meta.env (VITE_* in .env).
    'process.env': {},
  },
  server: {
    host: '0.0.0.0', // Allows access from any device in the network
    port: 5173
  },
})
