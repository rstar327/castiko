import type { Plugin } from 'vite';
import path from 'path';
import fs from 'fs';

/**
 * Vite plugin to fix the "import_react3 is not defined" error that occurs
 * in some Vite applications using React.
 * 
 * The plugin intercepts imports to 'react/jsx-runtime' and 'react/jsx-dev-runtime',
 * redirecting them to our custom implementation that ensures React is properly imported.
 */
export function reactJSXRuntimePlugin(): Plugin {
  // Path to our fix module, relative to the project root
  const fixPath = path.resolve(process.cwd(), 'src/fixes/reactJSXFix.ts');

  return {
    name: 'vite-plugin-react-jsx-runtime-fix',
    enforce: 'pre',
    
    // Intercept jsx runtime module resolution
    resolveId(id) {
      // Intercept imports to jsx runtime modules
      if (id === 'react/jsx-runtime' || id === 'react/jsx-dev-runtime') {
        console.debug(`[reactJSXRuntimePlugin] Intercepting import to ${id}, redirecting to fix`);
        return fixPath;
      }
      return null;
    },

    // Add helpful debug information when the plugin is applied
    configResolved(config) {
      const isDebug = config.mode === 'development';
      if (isDebug) {
        console.log('[reactJSXRuntimePlugin] Plugin initialized successfully');
        console.log(`[reactJSXRuntimePlugin] Will redirect JSX runtime imports to: ${fixPath}`);
      }
    },

    transform(code, id) {
      // Fix any direct references to import_react3 that might be in the code
      // This helps with the common "import_react3 is not defined" error
      if (id.includes('node_modules/.vite/deps/') && 
          code.includes('import_react3') && 
          !code.includes('const import_react3')) {
        const modified = code.replace(
          /import_react3/g, 
          'window.React || (typeof React !== "undefined" ? React : undefined)'
        );
        return {
          code: modified,
          map: null
        };
      }
      return null;
    }
  };
}

export default reactJSXRuntimePlugin; 