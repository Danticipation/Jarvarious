import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "client/src"),
      "@components": path.resolve(__dirname, "client/src/components"),
      "@server": path.resolve(__dirname, "server"),
      "@assets": path.resolve(__dirname, "client/public/assets"),
    },
  },
  root: path.resolve(__dirname, "client"),
  build: {
    outDir: path.resolve(__dirname, "dist/public"),
    emptyOutDir: true,
    target: 'esnext',
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
        pure_funcs: ['console.log', 'console.info', 'console.debug'],
      },
      format: {
        comments: false,
      },
    },
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Core React libraries
          if (id.includes('node_modules')) {
            // React core
            if (id.includes('react') || id.includes('react-dom') || id.includes('scheduler')) {
              return 'react-core';
            }

            // React Router
            if (id.includes('react-router')) {
              return 'react-router';
            }

            // Charts and date utilities
            if (id.includes('recharts') || id.includes('date-fns')) {
              return 'charts';
            }

            // Forms and validation
            if (id.includes('react-hook-form') || id.includes('zod')) {
              return 'forms';
            }

            // Icons
            if (id.includes('lucide-react')) {
              return 'icons';
            }

            // All other node_modules
            return 'vendor';
          }

          // Legal UI Components
          if (id.includes('/components/legal/ui/')) {
            return 'legal-ui';
          }

          // Legal widgets and complex components
          if (id.includes('/components/legal/widgets/') || id.includes('/components/legal/matter-tabs/')) {
            return 'legal-widgets';
          }

          // Legal services
          if (id.includes('/services/apiClient') || id.includes('/services/legalApi')) {
            return 'legal-services';
          }

          // Offline and PWA
          if (id.includes('/lib/offline/')) {
            return 'offline';
          }

          // Error tracking and logging
          if (id.includes('/lib/legalLogger') || id.includes('/lib/errorTracking')) {
            return 'monitoring';
          }

          // Legal contexts
          if (id.includes('/contexts/') && id.includes('Legal')) {
            return 'legal-contexts';
          }
        },
        // Optimize chunk naming
        chunkFileNames: (chunkInfo) => {
          const facadeModuleId = chunkInfo.facadeModuleId
            ? chunkInfo.facadeModuleId.split('/').pop()
            : 'chunk';
          return `assets/${chunkInfo.name}-[hash].js`;
        },
        // Optimize asset naming
        assetFileNames: 'assets/[name]-[hash].[ext]',
        // Optimize entry naming
        entryFileNames: 'assets/[name]-[hash].js',
      },
    },
    // Increase chunk size warning limit (we're using code splitting)
    chunkSizeWarningLimit: 800,
    // Enable source maps for production debugging
    sourcemap: false,
  },
  server: {
    port: 5173,
    strictPort: true,
    fs: {
      allow: ["."],
    },
  },
  // Optimize dependencies
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-router-dom',
      'lucide-react',
    ],
    exclude: [],
  },
});
