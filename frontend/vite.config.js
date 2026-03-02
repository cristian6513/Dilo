import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from "path"
import viteImagemin from 'vite-plugin-imagemin'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    viteImagemin({
      gifsicle: { optimizationLevel: 7, interlaced: false },
      optipng: { optimizationLevel: 7 },
      mozjpeg: { quality: 80 },
      pngquant: { quality: [0.8, 0.9], speed: 4 },
      svgo: {
        plugins: [
          { name: 'removeViewBox' },
          { name: 'removeEmptyAttrs', active: false }
        ]
      }
    })
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            // framer-motion antes de react para no caer en vendor-react
            if (id.includes('framer-motion')) return 'vendor-animation';
            if (id.includes('recharts') || id.includes('d3-')) return 'vendor-charts';
            if (id.includes('gsap')) return 'vendor-gsap';
            // lucide: NOT chunked manually — let Vite tree-shake per-page for smaller initial bundle
            if (id.includes('leaflet')) return 'vendor-maps';
            if (id.includes('axios')) return 'vendor-networking';
            if (id.includes('react')) return 'vendor-react';
            return 'vendor-core';
          }
        }
      }
    },
    chunkSizeWarningLimit: 500,
  }
})
