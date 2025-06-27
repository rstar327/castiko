import * as React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import './styles/date-calendar-fixes.css';
import ErrorBoundary from './components/ui/ErrorBoundary';
import './fixes/reactJSXFix';
import './utils/date-picker-fix';
import { HelmetProvider } from 'react-helmet-async'
// @ts-ignore - This is needed for compatibility
window.React = React;

console.log('🚀 Main.tsx: Starting app initialization...');
console.log('🔧 Environment check:', {
  NODE_ENV: import.meta.env.MODE,
  SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL ? 'Set' : 'Missing',
  SUPABASE_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY ? 'Set' : 'Missing'
});

const rootElement = document.getElementById('root');
if (!rootElement) {
  console.error('❌ Root element not found!');
  throw new Error('Root element not found');
}

console.log('✅ Root element found, creating React root...');
const root = ReactDOM.createRoot(rootElement);

console.log('🎯 Rendering app...');
root.render(
  <React.StrictMode>
    <ErrorBoundary>
      <HelmetProvider>
        <App />
      </HelmetProvider>
    </ErrorBoundary>
  </React.StrictMode>
);

console.log('✅ App render initiated successfully');
