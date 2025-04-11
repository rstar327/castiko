import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/auth';
import SignupForm from '@/components/auth/SignupForm';
import AuthLoadingState from '@/components/auth/AuthLoadingState';
import { Alert, AlertDescription } from '@/components/ui/alert';
import AuthLayout from '@/components/layouts/AuthLayout';

const Signup = () => {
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

  // Only show loading state when checking authentication AND there's a from location
  if (isLoading && location.state?.from) {
    return <AuthLoadingState />;
  }

  return (
    <AuthLayout title="Create your account">
      <div className="space-y-6">
        {authError && (
          <Alert variant="destructive" className="mb-6">
            <AlertDescription>
              {authError}
            </AlertDescription>
          </Alert>
        )}
        
        <SignupForm />
        
        <div className="text-center">
          <p className="text-sm text-gray-600">
            Already have an account?{' '}
            <Link to="/login" className="text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </AuthLayout>
  );
};

export default Signup;
