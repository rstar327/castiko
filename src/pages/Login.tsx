import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/auth';
import LoginForm from '@/components/auth/LoginForm';
import AuthLoadingState from '@/components/auth/AuthLoadingState';
import { Alert, AlertDescription } from '@/components/ui/alert';
import AuthLayout from '@/components/layouts/AuthLayout';

const Login = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [authError, setAuthError] = useState<string | null>(null);
  
  // Get the intended destination from location state or default to my profile
  const from = location.state?.from?.pathname || '/my-profile';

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

  // After authentication check, redirect to intended destination
  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, isLoading, navigate, from]);

  // Only show loading state when checking authentication AND there's a from location
  if (isLoading && location.state?.from) {
    return <AuthLoadingState />;
  }

  return (
    <AuthLayout title="Login to your account">
      <div className="space-y-6">
        {authError && (
          <Alert variant="destructive">
            <AlertDescription>{authError}</AlertDescription>
          </Alert>
        )}
        
        <LoginForm />
      </div>
    </AuthLayout>
  );
};

export default Login;
