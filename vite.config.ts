import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  base: '/',
  server: {
    host: "::",
    port: 8080,
    historyApiFallback: true,
  },
  preview: {
    port: 4173,
    historyApiFallback: true,
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: mode === 'development',
    minify: mode === 'development' ? false : 'esbuild',
    target: 'es2015',
    chunkSizeWarningLimit: 800,
    ssr: false,
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks: {
          'react-core': ['react', 'react-dom', 'react-router-dom'],
          'radix': [
            '@radix-ui/react-dialog',
            '@radix-ui/react-switch',
            '@radix-ui/react-popover',
            '@radix-ui/react-slot',
            '@radix-ui/react-label'
          ],
          'radix-extra': [
            '@radix-ui/react-accordion',
            '@radix-ui/react-alert-dialog',
            '@radix-ui/react-avatar',
            '@radix-ui/react-checkbox',
            '@radix-ui/react-context-menu',
            '@radix-ui/react-dropdown-menu'
          ],
          'ui-libs': ['framer-motion', 'lucide-react', 'sonner', 'next-themes'],
          'form-libs': ['react-hook-form', '@hookform/resolvers', 'zod'],
          'date-libs': ['date-fns', 'react-day-picker'],
          'utils': ['clsx', 'tailwind-merge', 'class-variance-authority']
        },
        inlineDynamicImports: false,
        assetFileNames: (assetInfo) => {
          let extType = assetInfo.name.split('.').at(1);
          if (/png|jpe?g|svg|gif|tiff|bmp|ico/i.test(extType)) {
            extType = 'img';
          }
          return `assets/${extType}/[name]-[hash][extname]`;
        },
        chunkFileNames: 'assets/js/[name]-[hash].js',
        entryFileNames: 'assets/js/[name]-[hash].js',
      },
    },
  },
  plugins: [
    react({
      jsxRuntime: 'automatic',
    }),
    mode === 'development' && componentTagger(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-router-dom',
      '@radix-ui/react-dialog',
      '@radix-ui/react-switch',
      'framer-motion',
      'lucide-react',
      'sonner',
      'next-themes',
      '@hookform/resolvers/zod',
      'zod'
    ],
    exclude: ['lovable-tagger']
  },
}));
