import * as React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';

// @ts-ignore - This is needed for compatibility
window.React = React;

// Global error handlers
window.addEventListener('error', (event) => {
  console.error('Global error caught:', event.error);
  console.error('Error details:', {
    message: event.message,
    filename: event.filename,
    lineno: event.lineno,
    colno: event.colno,
    error: event.error
  });
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
});

console.log('🚀 Starting app initialization...');
console.log('Environment check:', {
  NODE_ENV: import.meta.env.MODE,
  SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL ? 'Set' : 'Missing',
  SUPABASE_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY ? 'Set' : 'Missing'
});

// Simple fallback component
function FallbackApp() {
  return (
    <div style={{ 
      padding: '20px', 
      fontFamily: 'Arial, sans-serif',
      backgroundColor: '#f8f9fa',
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center'
    }}>
      <h1 style={{ color: '#333', marginBottom: '20px' }}>⚠️ App Loading Issue</h1>
      <p style={{ marginBottom: '10px' }}>There was an issue loading the full application.</p>
      <p style={{ marginBottom: '20px' }}>This is likely a component loading issue.</p>
      <button 
        onClick={() => window.location.reload()}
        style={{
          padding: '10px 20px',
          backgroundColor: '#007bff',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: 'pointer'
        }}
      >
        Reload Page
      </button>
    </div>
  );
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  console.error('❌ Root element not found!');
  throw new Error('Root element not found');
}

console.log('✅ Root element found');

// Try to load the full app, with fallback
async function loadApp() {
  try {
    console.log('🔄 Loading full application...');
    
    // Dynamic imports to catch loading errors
    const [
      { default: App },
      { default: ErrorBoundary }
    ] = await Promise.all([
      import('./App'),
      import('./components/ui/ErrorBoundary')
    ]);
    
    // Import additional styles
    await Promise.all([
      import('./styles/date-calendar-fixes.css'),
      import('./fixes/reactJSXFix'),
      import('./utils/date-picker-fix')
    ]);
    
    console.log('✅ All modules loaded successfully');
    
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
    
    console.log('✅ Full app rendered successfully');
    
  } catch (error) {
    console.error('❌ Error loading full app:', error);
    console.log('🔄 Falling back to simple app...');
    
    // Fallback to simple app
    if (!rootElement) {
      console.error('❌ Root element not found for fallback');
      return;
    }
    
    const root = ReactDOM.createRoot(rootElement);
    root.render(<FallbackApp />);
  }
}

// Start loading the app
loadApp();
