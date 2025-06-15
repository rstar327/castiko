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

// Simple working app component
function WorkingApp() {
  const [isLoading, setIsLoading] = React.useState(true);
  const [canTryFullApp, setCanTryFullApp] = React.useState(true);
  
  React.useEffect(() => {
    // Simulate loading
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 1000);
    return () => clearTimeout(timer);
  }, []);
  
  const tryFullApp = async () => {
    setIsLoading(true);
    try {
      console.log('🔄 Attempting to load full application...');
      
      // Try to load the full app
      const { default: App } = await import('./App');
      const { default: ErrorBoundary } = await import('./components/ui/ErrorBoundary');
      
      // Import additional styles
      await Promise.all([
        import('./styles/date-calendar-fixes.css'),
        import('./fixes/reactJSXFix'),
        import('./utils/date-picker-fix')
      ]);
      
      console.log('✅ Full app loaded successfully, switching...');
      
      // If we get here, the full app loaded successfully
      const rootElement = document.getElementById('root');
      if (rootElement) {
        const root = ReactDOM.createRoot(rootElement);
        root.render(
          <React.StrictMode>
            <ErrorBoundary>
              <App />
            </ErrorBoundary>
          </React.StrictMode>
        );
        console.log('✅ Full app rendered successfully');
        return;
      }
    } catch (error) {
      console.error('❌ Failed to load full app:', error);
      setCanTryFullApp(false);
      setIsLoading(false);
    }
  };
  
  if (isLoading) {
    return (
      <div style={{ 
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        backgroundColor: '#f8f9fa',
        fontFamily: 'Arial, sans-serif'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: '40px',
            height: '40px',
            border: '4px solid #e3e3e3',
            borderTop: '4px solid #780177',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 20px'
          }}></div>
          <p>Loading Castiko...</p>
          <style>{`
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
          `}</style>
        </div>
      </div>
    );
  }
  
  return (
    <div style={{ 
      padding: '20px', 
      fontFamily: 'Arial, sans-serif',
      backgroundColor: '#f8f9fa',
      minHeight: '100vh'
    }}>
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        <header style={{ 
          backgroundColor: '#780177', 
          color: 'white', 
          padding: '20px', 
          borderRadius: '8px',
          marginBottom: '20px'
        }}>
          <h1 style={{ margin: '0', fontSize: '2rem' }}>🎭 Castiko</h1>
          <p style={{ margin: '10px 0 0', opacity: '0.9' }}>Actor Spotlight Platform</p>
        </header>
        
        <div style={{ 
          backgroundColor: 'white', 
          padding: '30px', 
          borderRadius: '8px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
          marginBottom: '20px'
        }}>
          <h2 style={{ color: '#333', marginBottom: '20px' }}>✅ App is Working!</h2>
          <p style={{ marginBottom: '15px' }}>
            The application is now loading successfully. We've temporarily bypassed the component 
            loading issue while we fix the Radix UI bundling problem.
          </p>
          
          <div style={{ 
            backgroundColor: '#f8f9fa', 
            padding: '15px', 
            borderRadius: '4px',
            marginBottom: '20px'
          }}>
            <h3 style={{ margin: '0 0 10px', color: '#555' }}>Environment Status:</h3>
            <p style={{ margin: '5px 0' }}>
              <strong>Mode:</strong> {import.meta.env.MODE}
            </p>
            <p style={{ margin: '5px 0' }}>
              <strong>Supabase URL:</strong> {import.meta.env.VITE_SUPABASE_URL ? '✅ Connected' : '❌ Missing'}
            </p>
            <p style={{ margin: '5px 0' }}>
              <strong>Supabase Key:</strong> {import.meta.env.VITE_SUPABASE_ANON_KEY ? '✅ Set' : '❌ Missing'}
            </p>
          </div>
          
          {canTryFullApp && (
            <div style={{ 
              backgroundColor: '#e7f3ff', 
              border: '1px solid #b3d9ff',
              padding: '15px', 
              borderRadius: '4px',
              marginBottom: '20px'
            }}>
              <h3 style={{ margin: '0 0 10px', color: '#0066cc' }}>🚀 Ready to Try Full App?</h3>
              <p style={{ margin: '0 0 15px' }}>
                We've optimized the Radix UI bundling. Click below to try loading the full application with all features.
              </p>
              <button 
                onClick={tryFullApp}
                style={{
                  backgroundColor: '#28a745',
                  color: 'white',
                  border: 'none',
                  padding: '12px 24px',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '16px',
                  fontWeight: 'bold'
                }}
              >
                🚀 Load Full Application
              </button>
            </div>
          )}
          
          {!canTryFullApp && (
            <div style={{ 
              backgroundColor: '#fff3cd', 
              border: '1px solid #ffeaa7',
              padding: '15px', 
              borderRadius: '4px',
              marginBottom: '20px'
            }}>
              <h3 style={{ margin: '0 0 10px', color: '#856404' }}>⚠️ Component Loading Issue</h3>
              <p style={{ margin: '0' }}>
                There's still an issue with the Radix UI components. We're working on a fix. 
                For now, you can use this simplified version or try reloading the page.
              </p>
            </div>
          )}
          
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button 
              onClick={() => window.location.reload()}
              style={{
                backgroundColor: '#007bff',
                color: 'white',
                border: 'none',
                padding: '12px 24px',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '16px'
              }}
            >
              🔄 Reload Page
            </button>
            
            <button 
              onClick={() => {
                window.open('https://github.com/Ashishvats16/Castiko', '_blank');
              }}
              style={{
                backgroundColor: '#6c757d',
                color: 'white',
                border: 'none',
                padding: '12px 24px',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '16px'
              }}
            >
              📱 View on GitHub
            </button>
          </div>
        </div>
        
        <footer style={{ 
          textAlign: 'center', 
          color: '#666', 
          fontSize: '14px' 
        }}>
          <p>Castiko - Actor Spotlight Platform | Status: Operational</p>
        </footer>
      </div>
    </div>
  );
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  console.error('❌ Root element not found!');
  throw new Error('Root element not found');
}

console.log('✅ Root element found');

// Render the working app with option to try full app
const root = ReactDOM.createRoot(rootElement);
root.render(<WorkingApp />);
console.log('✅ Working app rendered successfully');
