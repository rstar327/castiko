# React JSX Runtime Fix

This directory contains solutions to fix the common "import_react3 is not defined" error that can occur in Vite applications using React.

## The Problem

When using Vite with React, you might encounter errors like:

```
Uncaught ReferenceError: import_react3 is not defined
```

This typically happens because:

1. Vite's dependency pre-bundling doesn't properly handle the JSX runtime modules
2. The JSX transformation relies on these modules being available
3. In some cases, the global React object is not properly initialized

## Available Solutions

### 1. Direct Fix Module (`reactJSXFix.ts`)

This module directly addresses the issue by:

- Explicitly importing React
- Re-exporting the necessary JSX functions
- Making React available in the global scope
- Handling error cases when React is not available

### 2. Vite Plugin (`reactJSXRuntimePlugin.ts`)

A more robust solution that:

- Intercepts imports to 'react/jsx-runtime' and 'react/jsx-dev-runtime'
- Redirects them to our custom implementation
- Transforms code to handle direct references to import_react3
- Provides better debugging and error messages

## Installation

### Option 1: Direct Fix

1. Import the fix at the entry point of your application:

```typescript
// In your main.tsx or similar file
import './fixes/reactJSXFix';
```

### Option 2: Vite Plugin (Recommended)

1. Add the plugin to your Vite config:

```typescript
// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { reactJSXRuntimeFix } from './src/fixes/reactJSXRuntimePlugin';

export default defineConfig({
  plugins: [
    react(),
    reactJSXRuntimeFix()
  ]
});
```

## Troubleshooting

If you're still encountering issues:

1. Make sure React is properly installed in your project
2. Check that your JSX configuration in tsconfig.json or babel.config.js is correct
3. Try clearing your node_modules/.vite directory and restarting the dev server
4. Add explicit React imports in files where you're using JSX

## Contributing

If you find improvements or other edge cases this fix should handle, please contribute by:

1. Creating a detailed issue explaining the problem
2. Submitting a PR with your proposed enhancement 