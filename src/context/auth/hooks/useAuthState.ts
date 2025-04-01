import { useState, useEffect, useCallback } from 'react';
import { Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from '../types';
import { fetchUserProfile } from '../authUtils';

const AUTH_TIMEOUT = 10000; // 10 seconds timeout

export function useAuthState() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Memoize the profile fetching logic
  const updateUserProfile = useCallback(async (currentSession: Session | null) => {
    if (!currentSession?.user?.id) return null;
    try {
      const profile = await fetchUserProfile(currentSession.user.id);
      return profile;
    } catch (error) {
      console.error('Error fetching user profile:', error);
      setError(error instanceof Error ? error : new Error('Failed to fetch user profile'));
      return null;
    }
  }, []);

  // Handle session update
  const handleSessionUpdate = useCallback(async (currentSession: Session | null) => {
    try {
      setSession(currentSession);
      if (currentSession) {
        // Even if profile fetch fails, keep the user authenticated with basic session data
        const profile = await updateUserProfile(currentSession);
        
        // Create a basic profile from session data that matches the UserProfile interface
        const basicProfile: UserProfile = {
          id: currentSession.user.id,
          email: currentSession.user.email || '',
          phoneNumber: currentSession.user.phone || '',
          isProfilePublic: false,
          // Add required properties from User type
          app_metadata: currentSession.user.app_metadata,
          user_metadata: currentSession.user.user_metadata,
          aud: currentSession.user.aud,
          created_at: currentSession.user.created_at,
          // Other fields will be populated if profile is fetched
          ...profile
        };
        
        setUser(basicProfile);
        setIsAuthenticated(true);
        setError(null);
      } else {
        setUser(null);
        setIsAuthenticated(false);
      }
    } catch (error) {
      console.error('Error updating session:', error);
      setError(error instanceof Error ? error : new Error('Failed to update session'));
      // Don't set isAuthenticated to false here if we have a session
      if (!session) {
        setIsAuthenticated(false);
      }
    } finally {
      setIsLoading(false);
    }
  }, [updateUserProfile, session]);

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    let isSubscribed = true;

    // Initial session check
    const initializeAuth = async () => {
      try {
        // Set up timeout
        timeoutId = setTimeout(() => {
          if (isSubscribed && isLoading) {
            console.warn('Auth check timed out - proceeding with available data');
            setIsLoading(false);
            
            // Don't automatically invalidate authentication - this causes unnecessary logouts
            // Just continue with whatever data we have
          }
        }, AUTH_TIMEOUT);

        // Get current session - wrapped in try/catch to prevent unhandled exceptions
        try {
          const { data: { session: currentSession }, error: sessionError } = await supabase.auth.getSession();
          
          if (sessionError) {
            console.error('Session fetch error:', sessionError);
            if (isSubscribed) {
              setError(sessionError);
              setIsLoading(false);
            }
            return;
          }
          
          if (isSubscribed) {
            await handleSessionUpdate(currentSession);
          }
        } catch (e) {
          console.error('Unexpected error during session check:', e);
          if (isSubscribed) {
            setError(e instanceof Error ? e : new Error('Unexpected authentication error'));
            setIsLoading(false);
          }
        }
      } finally {
        clearTimeout(timeoutId);
        if (isSubscribed) {
          setIsLoading(false);
        }
      }
    };

    initializeAuth();

    // Cleanup
    return () => {
      isSubscribed = false;
      clearTimeout(timeoutId);
    };
  }, [handleSessionUpdate]);

  return {
    user,
    setUser,
    session,
    setSession,
    isLoading,
    setIsLoading,
    error,
    setError,
    isAuthenticated,
    setIsAuthenticated
  };
}
