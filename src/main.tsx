import * as React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';

// @ts-ignore - This is needed for compatibility
window.React = React;

// Simple test component
function TestApp() {
  return (
    <div style={{ 
      padding: '20px', 
      fontFamily: 'Arial, sans-serif',
      backgroundColor: '#f0f0f0',
      minHeight: '100vh'
    }}>
      <h1 style={{ color: '#333' }}>🎉 App is Working!</h1>
      <p>If you can see this, React is rendering correctly.</p>
      <p>Environment: {import.meta.env.MODE}</p>
      <p>Supabase URL: {import.meta.env.VITE_SUPABASE_URL ? 'Set' : 'Missing'}</p>
      <p>Supabase Key: {import.meta.env.VITE_SUPABASE_ANON_KEY ? 'Set' : 'Missing'}</p>
      <button 
        onClick={() => alert('Button works!')}
        style={{
          padding: '10px 20px',
          backgroundColor: '#007bff',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: 'pointer'
        }}
      >
        Test Button
      </button>
    </div>
  );
}

console.log('🚀 Starting minimal test app...');

const rootElement = document.getElementById('root');
if (!rootElement) {
  console.error('❌ Root element not found!');
  throw new Error('Root element not found');
}

console.log('✅ Root element found');

try {
  const root = ReactDOM.createRoot(rootElement);
  console.log('✅ React root created');
  
  root.render(<TestApp />);
  console.log('✅ Test app rendered');
} catch (error) {
  console.error('❌ Error during test app initialization:', error);
  rootElement.innerHTML = `
    <div style="padding: 20px; font-family: Arial, sans-serif; background: #ffebee;">
      <h1 style="color: #c62828;">React Error</h1>
      <p>Error: ${error}</p>
      <p>Check console for details.</p>
    </div>
  `;
}
