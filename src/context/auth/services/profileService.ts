import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from '../types';

export async function logout() {
  try {
    console.log('Signing out user');
    
    // First clear local storage backup
    try {
      localStorage.removeItem('supabase_auth_token');
    } catch (e) {
      console.warn('Could not clear localStorage session:', e);
    }
    
    // Then sign out through Supabase
    const { error } = await supabase.auth.signOut();
    
    if (error) {
      console.error('Sign out error:', error);
      throw error;
    }
    
    return { success: true };
  } catch (error) {
    console.error('Logout error:', error);
    
    let errorMessage = 'Failed to sign out. Please try again.';
    if (error instanceof Error) {
      errorMessage = error.message;
    }
    
    throw new Error(errorMessage);
  }
}

export async function updateUser(data: Partial<UserProfile>) {
  try {
    console.log('Updating user profile with data:', data);
    
    // Only include fields that can be updated
    const { data: userData, error } = await supabase.auth.updateUser({
      email: data.email,
      password: data.password,
      data: {
        ...data.user_metadata,
      },
    });
    
    if (error) {
      console.error('Update user error:', error);
      throw error;
    }
    
    console.log('User profile updated successfully');
    
    // Get updated user data
    const updatedUser = userData.user as UserProfile;
    
    // Update local storage backup if it exists
    try {
      const storedSession = localStorage.getItem('supabase_auth_token');
      if (storedSession) {
        const parsedSession = JSON.parse(storedSession);
        if (parsedSession) {
          parsedSession.user = updatedUser;
          localStorage.setItem('supabase_auth_token', JSON.stringify(parsedSession));
        }
      }
    } catch (e) {
      console.warn('Could not update localStorage session:', e);
    }
    
    return updatedUser;
  } catch (error) {
    console.error('Update user error:', error);
    
    let errorMessage = 'Failed to update user profile. Please try again.';
    if (error instanceof Error) {
      errorMessage = error.message;
    }
    
    throw new Error(errorMessage);
  }
}
