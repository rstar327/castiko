declare module 'react/jsx-runtime';
declare module 'react/jsx-dev-runtime';

// Fix for missing ErrorInfo type
declare namespace React {
  interface ErrorInfo {
    componentStack: string;
  }
} 