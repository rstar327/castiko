import React, { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/auth';
import AuthLoadingState from './auth/AuthLoadingState';

interface PrivateRouteProps {
  children: React.ReactNode;
}

export default function PrivateRoute({ children }: PrivateRouteProps) {
  const { isAuthenticated, isLoading, error, user } = useAuth();
  const location = useLocation();

  // Handle retry
  const handleRetry = () => {
    window.location.reload();
  };

  // Show loading state while checking authentication
  if (isLoading) {
    return <AuthLoadingState />;
  }

  // Show error state if there's an authentication error
  if (error) {
    return <AuthLoadingState error={error} onRetry={handleRetry} />;
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated || !user) {
    // Save the current location to redirect back after login
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  // Render the protected route
  return <>{children}</>;
}
