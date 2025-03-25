import { useState, useEffect, useCallback } from 'react';
import { Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from '../types';
import { fetchUserProfile } from '../authUtils';

const AUTH_TIMEOUT = 5000; // 5 seconds timeout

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
        const profile = await updateUserProfile(currentSession);
        if (profile) {
          setUser(profile);
          setIsAuthenticated(true);
          setError(null);
        } else {
          setIsAuthenticated(false);
        }
      } else {
        setUser(null);
        setIsAuthenticated(false);
      }
    } catch (error) {
      console.error('Error updating session:', error);
      setError(error instanceof Error ? error : new Error('Failed to update session'));
      setIsAuthenticated(false);
    } finally {
      setIsLoading(false);
    }
  }, [updateUserProfile]);

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    let isSubscribed = true;

    // Initial session check
    const initializeAuth = async () => {
      try {
        // Set up timeout
        timeoutId = setTimeout(() => {
          if (isSubscribed && isLoading) {
            console.error('Auth check timed out');
            setError(new Error('Authentication check timed out'));
            setIsLoading(false);
            setIsAuthenticated(false);
          }
        }, AUTH_TIMEOUT);

        // Get current session
        const { data: { session: currentSession }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) throw sessionError;
        
        if (isSubscribed) {
          await handleSessionUpdate(currentSession);
        }
      } catch (error) {
        console.error('Error during auth initialization:', error);
        if (isSubscribed) {
          setError(error instanceof Error ? error : new Error('Failed to initialize authentication'));
          setIsLoading(false);
          setIsAuthenticated(false);
        }
      } finally {
        clearTimeout(timeoutId);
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
