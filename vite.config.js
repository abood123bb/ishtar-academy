import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // GitHub Pages needs a repository subpath; the Android APK uses the site root.
  base: process.env.VITE_APP_BASE || '/ishtar-academy/',
});
