/**
 * This module provides a fix for the "import_react3 is not defined" error
 * that can occur in Vite applications using React.
 * 
 * It ensures React is properly imported and makes the JSX runtime functions
 * available, fixing issues with the Vite bundling process.
 */

import * as ReactModule from 'react';

// We need to use a type assertion here to make TypeScript happy
// @ts-ignore - This is intentional to ensure React has all expected properties
const React = ReactModule as typeof ReactModule & typeof React;

// Make React available globally to ensure it's accessible
// @ts-ignore - intentionally setting window.React
if (typeof window !== 'undefined') {
  window.React = React;
}

// Re-export the JSX functions that the runtime would normally provide
// @ts-ignore - Using createElement directly
export const jsx = React.createElement;
// @ts-ignore - Using createElement directly
export const jsxs = React.createElement;
export const Fragment = React.Fragment;

// If running in development mode, provide more helpful error messages
if (process.env.NODE_ENV !== 'production') {
  console.debug('[reactJSXFix] Initialized - providing JSX runtime functions');
}

// Re-export all of React as a fallback
export default React;

// These declarations help TypeScript understand the global React assignment
declare global {
  interface Window {
    React: any; // Using any to avoid type conflicts
  }
} 