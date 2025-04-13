/**
 * This module provides a fix for the "import_react3 is not defined" error
 * that can occur in Vite applications using React.
 * 
 * It ensures React is properly imported and makes the JSX runtime functions
 * available, fixing issues with the Vite bundling process.
 */

import * as React from 'react';

// Make React available globally to ensure it's accessible
// @ts-ignore - intentionally setting window.React
if (typeof window !== 'undefined') {
  window.React = React;
}

// Re-export the JSX functions that the runtime would normally provide
export const jsx = React.createElement;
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
    React: typeof React;
  }
} 