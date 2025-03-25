
import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '@/context/auth';
import LoginForm from '@/components/auth/LoginForm';
import AuthLoadingState from '@/components/auth/AuthLoadingState';
import { Alert, AlertDescription } from '@/components/ui/alert';

const Login = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [authError, setAuthError] = useState<string | null>(null);
  
  // Get the intended destination from location state or default to dashboard
  const from = location.state?.from?.pathname || '/dashboard';

  // Check URL parameters for error messages
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const error = params.get('error');
    const errorDescription = params.get('error_description');
    
    if (error) {
      console.error('Auth error from URL:', error, errorDescription);
      setAuthError(errorDescription || error);
    }
  }, [location.search]);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      console.log('User already authenticated, redirecting to:', from);
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, isLoading, navigate, from]);

  // Show loading state while checking authentication
  if (isLoading) {
    return <AuthLoadingState />;
  }

  return (
    <div className="min-h-screen flex flex-col pt-16 sm:pt-20">
      <div className="px-8 sm:px-12 mb-8">
        <Link 
          to="/" 
          className="inline-flex items-center text-gray-500 hover:text-gray-900 transition-colors text-sm"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          <span>Back to Home</span>
        </Link>
      </div>
      
      <div className="flex flex-1 items-center justify-center px-4 sm:px-6 lg:px-8">
        <div className="w-full max-w-md">
          <div className="text-center mb-10">
            <h1 className="text-3xl font-bold tracking-tight text-gray-900">Sign in to your account</h1>
            <p className="mt-2 text-sm text-gray-600">
              Or{' '}
              <Link to="/signup" className="font-medium text-primary hover:text-primary/80 transition-colors">
                create a new account
              </Link>
            </p>
          </div>
          
          {authError && (
            <Alert variant="destructive" className="mb-6">
              <AlertDescription>
                {authError}
              </AlertDescription>
            </Alert>
          )}
          
          <LoginForm />
          
          <p className="mt-6 text-center text-sm text-gray-500">
            By continuing, you agree to our{' '}
            <Link to="/terms" className="font-medium text-gray-700 hover:text-gray-900 transition-colors">
              Terms and Conditions
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
