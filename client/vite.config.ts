import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tsconfigPaths from 'vite-tsconfig-paths';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

/**
 * YoBot® Command Center — Vite configuration
 * • Production‑grade, zero placeholders
 * • Supports React + TS + shared workspace aliases
 * • Server/HMR tuned for concurrent Express backend on :3001
 */
export default defineConfig({
  plugins: [react(), tsconfigPaths()],

  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'), // point @ to client/src
      '@components': path.resolve(__dirname, 'src/components'), // Components folder under src
      '@assets': path.resolve(__dirname, 'src/assets'), // Assets folder under src
      '@backend': path.resolve(__dirname, 'src/backend'), // Backend utils under src
      '@server': path.resolve(__dirname, '../server'), // Express backend
      '@shared': path.resolve(__dirname, '../shared'), // Shared libs / DTOs
    },
  },

  root: path.resolve(__dirname), // index.html lives here (client/)

  server: {
    host: '0.0.0.0', // Bind to all interfaces (accessible via localhost and IP)
    port: 5177,
    strictPort: false, // Allow fallback ports
    hmr: {
      protocol: 'ws',
      host: 'localhost',
      overlay: true, // Show Vite overlay for FE errors
    },
    proxy: {
      // Proxy API calls to Express backend during dev
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        secure: false,
      },
    },
  },

  build: {
    outDir: path.resolve(__dirname, 'dist'), // Build to client/dist
    emptyOutDir: true,
    sourcemap: process.env.NODE_ENV === 'development', // Dev: easier debugging
    rollupOptions: {
      output: {
        // Manual chunk splitting to optimize bundle size
        manualChunks: (id) => {
          // Vendor chunks for better caching
          if (id.includes('node_modules')) {
            // React ecosystem
            if (id.includes('react') || id.includes('react-dom')) {
              return 'react-vendor';
            }
            // Chart libraries (heavy dependencies)
            if (id.includes('chart.js') || id.includes('recharts') || id.includes('react-chartjs')) {
              return 'charts-vendor';
            }
            // Form libraries
            if (id.includes('react-hook-form') || id.includes('zod')) {
              return 'forms-vendor';
            }
            // UI component libraries
            if (id.includes('lucide-react') || id.includes('framer-motion')) {
              return 'ui-vendor';
            }
            // Calendar/date libraries
            if (id.includes('fullcalendar') || id.includes('react-day-picker')) {
              return 'calendar-vendor';
            }
            // Other large vendors
            return 'vendor';
          }

          // Split Legal module (large feature)
          if (id.includes('src/pages/Legal') || id.includes('src/components/legal')) {
            return 'legal-module';
          }

          // Split modal components (lazy-loaded)
          if (id.includes('src/components/modals')) {
            return 'modals';
          }

          // Split analytics/dashboard cards
          if (id.includes('src/components/analytics-cards') || id.includes('src/components/ui/cards')) {
            return 'analytics-cards';
          }
        },
      },
    },
    // Increase chunk size warning limit slightly (still want to catch large bundles)
    chunkSizeWarningLimit: 600,
  },

  // OptimizeDeps ensures faster cold starts / CI builds
  optimizeDeps: {
    include: ['react', 'react-dom', 'clsx'],
  },
});
