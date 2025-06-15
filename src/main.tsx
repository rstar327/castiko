import * as React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import './styles/date-calendar-fixes.css';
import ErrorBoundary from './components/ui/ErrorBoundary';
import './fixes/reactJSXFix';
import './utils/date-picker-fix';

// @ts-ignore - This is needed for compatibility
window.React = React;

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element not found');
}

const root = ReactDOM.createRoot(rootElement);

root.render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
