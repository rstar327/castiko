import React from 'react';
import { useAuth } from '@/context/auth';
import { Navigate } from 'react-router-dom';
import ProfileEditForm from '@/components/profile/ProfileEditForm';

const ProfileEditPage = () => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <ProfileEditForm />;
};

export default ProfileEditPage; 