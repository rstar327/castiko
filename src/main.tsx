import * as React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';

// @ts-ignore - This is needed for compatibility
window.React = React;

// Global error handlers
window.addEventListener('error', (event) => {
  console.error('Global error caught:', event.error);
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
});

console.log('🚀 Starting Castiko...');

const rootElement = document.getElementById('root');
if (!rootElement) {
  console.error('❌ Root element not found!');
  throw new Error('Root element not found');
}

// Load the full app directly
async function loadApp() {
  try {
    console.log('🔄 Loading application...');
    
    // Dynamic imports to load the app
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
    
    console.log('✅ App loaded successfully');
    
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
    
    console.log('✅ App rendered successfully');
    
  } catch (error) {
    console.error('❌ Error loading app:', error);
    
    if (!rootElement) {
      console.error('❌ Root element not found for fallback');
      return;
    }
    
    // Simple fallback only if there's an error
    const root = ReactDOM.createRoot(rootElement);
    root.render(
      <div style={{ 
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        backgroundColor: '#f8f9fa',
        fontFamily: 'Arial, sans-serif',
        padding: '20px'
      }}>
        <div style={{ 
          textAlign: 'center',
          backgroundColor: 'white',
          padding: '40px',
          borderRadius: '8px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
          maxWidth: '500px'
        }}>
          <h1 style={{ color: '#780177', marginBottom: '20px' }}>🎭 Castiko</h1>
          <p style={{ marginBottom: '20px', color: '#666' }}>
            We're experiencing a temporary loading issue. Please try refreshing the page.
          </p>
          <button 
            onClick={() => window.location.reload()}
            style={{
              backgroundColor: '#780177',
              color: 'white',
              border: 'none',
              padding: '12px 24px',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '16px'
            }}
          >
            🔄 Refresh Page
          </button>
        </div>
      </div>
    );
  }
}

// Start loading the app immediately
loadApp();
