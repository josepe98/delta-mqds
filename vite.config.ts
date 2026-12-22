import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { mqdDataStore } from './server/dataStore'

// Security headers for the locally served production build (`npm run preview`).
// These replace the headers the hosted deployment used to send.
const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; worker-src 'self' blob:; frame-ancestors 'none';",
}

export default defineConfig({
  // mqdDataStore serves /api/data, which saves the app's data to a file on this machine.
  plugins: [react(), mqdDataStore()],
  // Bound to localhost only; fixed ports, fail rather than silently pick another.
  server: { host: 'localhost', port: 5183, strictPort: true },
  preview: { host: 'localhost', port: 5174, strictPort: true, headers: securityHeaders },
})
