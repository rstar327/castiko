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
    hmr: {
      overlay: true,
      timeout: 120000,
      protocol: 'ws'
    },
    fs: {
      strict: false,
      allow: ['..']
    },
    watch: {
      usePolling: false,
      interval: 100
    },
    middlewareMode: false,
    cors: true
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
    commonjsOptions: {
      transformMixedEsModules: true,
      include: [/node_modules/],
    },
    rollupOptions: {
      output: {
        manualChunks: {
          'react-core': ['react', 'react-dom', 'react-router-dom', 'react/jsx-runtime'],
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
            '@radix-ui/react-dropdown-menu',
            '@radix-ui/react-tabs',
            '@radix-ui/react-select'
          ],
          'radix-common': [
            '@radix-ui/react-primitive',
            '@radix-ui/react-use-controllable-state',
            '@radix-ui/react-collection',
            '@radix-ui/react-compose-refs',
            '@radix-ui/react-context'
          ],
          'mui-pickers': [
            '@mui/x-date-pickers',
            '@mui/x-date-pickers/DatePicker',
            '@mui/x-date-pickers/DateCalendar'
          ],
          'ui-libs': ['framer-motion', 'lucide-react', 'sonner', 'next-themes'],
          'form-libs': ['react-hook-form', '@hookform/resolvers', 'zod'],
          'date-libs': ['date-fns', 'react-day-picker', 'dayjs'],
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
      fastRefresh: true,
      jsxImportSource: 'react',
      babel: {
        plugins: [
          [
            'babel-plugin-transform-react-remove-prop-types',
            { removeImport: true }
          ]
        ]
      }
    }),
    mode === 'development' && componentTagger(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      'react': path.resolve(__dirname, 'node_modules/react'),
      'react-dom': path.resolve(__dirname, 'node_modules/react-dom'),
      'react-router-dom': path.resolve(__dirname, 'node_modules/react-router-dom'),
      'react/jsx-runtime': path.resolve(__dirname, 'node_modules/react/jsx-runtime'),
      'react/jsx-dev-runtime': path.resolve(__dirname, 'node_modules/react/jsx-dev-runtime'),
    },
    dedupe: ['react', 'react-dom', 'react-router-dom', 'react/jsx-runtime', 'react/jsx-dev-runtime'],
    extensions: ['.mjs', '.js', '.ts', '.jsx', '.tsx', '.json']
  },
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react/jsx-runtime',
      'react/jsx-dev-runtime',
      'react-router-dom',
      '@radix-ui/react-dialog',
      '@radix-ui/react-switch',
      '@radix-ui/react-avatar',
      '@radix-ui/react-tabs',
      '@radix-ui/react-popover',
      '@radix-ui/react-label',
      '@radix-ui/react-slot',
      '@radix-ui/react-select',
      '@radix-ui/react-separator',
      '@radix-ui/react-progress',
      '@mui/x-date-pickers/DateCalendar',
      'framer-motion',
      'lucide-react',
      'sonner',
      'next-themes',
      '@hookform/resolvers/zod',
      'zod',
      '@mui/material',
      '@mui/x-date-pickers',
      '@mui/x-date-pickers/DatePicker',
      '@emotion/react',
      '@emotion/styled',
      'dayjs',
      'date-fns'
    ],
    exclude: ['lovable-tagger'],
    esbuildOptions: {
      target: 'es2020',
      jsx: 'automatic',
      jsxImportSource: 'react',
      define: {
        'process.env.NODE_ENV': JSON.stringify(mode)
      }
    },
    force: true,
    entries: [
      './src/**/*.tsx',
      './src/**/*.ts',
      './src/**/*.jsx',
      './src/**/*.js',
      './index.html'
    ]
  },
  cacheDir: 'node_modules/.vite'
}));
