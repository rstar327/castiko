import { Suspense, useEffect, useState } from 'react';
import { BrowserRouter as Router, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from '@/context/auth';
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import AppRoutes from './AppRoutes';
import './App.css';
import { refreshSchemaCache } from '@/integrations/supabase/client';
import ViewPublicProfile from '@/pages/ViewPublicProfile';
import ProfileEditStatic from '@/components/ProfileEditStatic';

// Initialize query client with default options
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 10 * 60 * 1000, // 10 minutes
      retry: 1,
      refetchOnWindowFocus: false
    }
  }
});

// Navigation state tracker to prevent unnecessary rerenders
function ScrollToTop() {
  const { pathname } = useLocation();
  
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  
  return null;
}

export default function App() {
  console.log('🏗️ App component: Starting...');
  
  // Add state to track initial loading
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  
  console.log('🏗️ App component: State initialized');
  
  // Simulate some initial loading time to prevent flickering during initial render
  useEffect(() => {
    console.log('⏱️ App component: Setting up loading timer...');
    const timer = setTimeout(() => {
      console.log('✅ App component: Loading completed');
      setIsInitialLoading(false);
    }, 300);
    
    return () => clearTimeout(timer);
  }, []);
  
  // Refresh schema cache
  useEffect(() => {
    console.log('🔄 App component: Starting schema refresh...');
    // Only refresh schema cache once on initial app load
    const initializeApp = async () => {
      try {
        // Refresh schema cache using the localStorage-based expiry logic
        await refreshSchemaCache();
        console.log('✅ App initialization completed successfully');
      } catch (err) {
        console.warn('⚠️ App initialization encountered some issues:', err);
      }
    };
    
    initializeApp();
    
    // No dependencies - this will run only once when the app is first mounted
  }, []);
  
  console.log('🎨 App component: About to render, isInitialLoading =', isInitialLoading);
  
  if (isInitialLoading) {
    console.log('⏳ App component: Showing loading spinner');
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }
  
  console.log('🚀 App component: Rendering main app');
  
  try {
    return (
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <Router>
            <AuthProvider>
              <ScrollToTop />
              <div className="min-h-screen bg-background">
                <AppRoutes />
                <Toaster
                  position="top-right"
                  toastOptions={{
                    duration: 5000,
                    style: {
                      background: '#363636',
                      color: '#fff',
                      fontSize: '14px',
                      padding: '16px',
                      maxWidth: '420px',
                    },
                  }}
                />
              </div>
            </AuthProvider>
          </Router>
        </QueryClientProvider>
      </ErrorBoundary>
    );
  } catch (error) {
    console.error('❌ Error in App component render:', error);
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center p-8">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Application Error</h1>
          <p className="text-gray-600">Something went wrong. Please check the console for details.</p>
        </div>
      </div>
    );
  }
}
