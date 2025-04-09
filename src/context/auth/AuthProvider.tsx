import React, { createContext, ReactNode, useEffect, useState, useContext } from 'react';
import { AuthContextType, UserProfile } from './types';
import { useAuthState } from './hooks/useAuthState';
import { loginWithGoogle } from './services/googleAuth';
import { loginWithEmail, signUpWithEmail } from './services/emailAuth';
import { logout, updateUser } from './services/profileService';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const { 
    user, 
    setUser, 
    session,
    setSession,
    isLoading, 
    setIsLoading, 
    isAuthenticated,
    setIsAuthenticated
  } = useAuthState();
  
  const { toast } = useToast();

  // Initialize auth state
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        setIsLoading(true);
        
        // First try to get session from Supabase
        const { data: { session } } = await supabase.auth.getSession();
        
        // If session exists, use it
        if (session) {
          console.log('Found existing session:', session.user.id);
          setSession(session);
          setUser(session.user);
          setIsAuthenticated(true);
          
          // Check if we should clear the auth_in_progress flag
          const authInProgress = sessionStorage.getItem('auth_in_progress');
          if (authInProgress) {
            sessionStorage.removeItem('auth_in_progress');
            sessionStorage.removeItem('auth_redirect_timestamp');
          }
        } else {
          // Try to restore from localStorage as fallback
          try {
            const storedSession = localStorage.getItem('supabase_auth_token');
            if (storedSession) {
              const parsedSession = JSON.parse(storedSession);
              if (parsedSession && parsedSession.access_token && !parsedSession.expires_at) {
                console.log('Recovered session from localStorage');
                await supabase.auth.setSession({
                  access_token: parsedSession.access_token,
                  refresh_token: parsedSession.refresh_token
                });
                
                // Get fresh session
                const { data: refreshedSession } = await supabase.auth.getSession();
                if (refreshedSession.session) {
                  setSession(refreshedSession.session);
                  setUser(refreshedSession.session.user);
                  setIsAuthenticated(true);
                }
              }
            }
          } catch (e) {
            console.warn('Error restoring session from localStorage:', e);
          }
        }
      } catch (error) {
        console.error('Error initializing auth:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();
  }, [setUser, setSession, setIsAuthenticated, setIsLoading]);

  // Set up auth state change listener
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state changed:', event, session);
        setIsLoading(true);
        
        try {
          if (event === 'SIGNED_IN' && session) {
            // Only show sign-in message if there was no previous session
            const wasSignedOut = !isAuthenticated;
            
            setSession(session);
            setUser(session.user);
            setIsAuthenticated(true);
            
            // If auth was in progress, clear the flag
            sessionStorage.removeItem('auth_in_progress');
            sessionStorage.removeItem('auth_redirect_timestamp');
            
            // Store in localStorage as backup
            try {
              localStorage.setItem('supabase_auth_token', JSON.stringify(session));
            } catch (e) {
              console.warn('Could not store session in localStorage', e);
            }
            
            // Only show the toast if this is a new sign-in
            if (wasSignedOut) {
              toast({
                title: "Welcome back!",
                description: "You have successfully signed in.",
              });
            }
          }
          
          if (event === 'SIGNED_OUT') {
            setUser(null);
            setSession(null);
            setIsAuthenticated(false);
            
            // Clear backup
            localStorage.removeItem('supabase_auth_token');
            
            toast({
              title: "Signed Out",
              description: "You have been signed out.",
            });
          }
          
          if (event === 'TOKEN_REFRESHED' && session) {
            // Update the session
            setSession(session);
            setUser(session.user);
            setIsAuthenticated(true);
            
            // Update localStorage backup
            try {
              localStorage.setItem('supabase_auth_token', JSON.stringify(session));
            } catch (e) {
              console.warn('Could not update session in localStorage', e);
            }
          }
        } catch (error) {
          console.error('Error handling auth state change:', error);
        } finally {
          setIsLoading(false);
        }
      }
    );
    
    return () => {
      subscription.unsubscribe();
    };
  }, [setUser, setSession, setIsAuthenticated, setIsLoading, toast, isAuthenticated]);

  // Add this effect to set up a real-time channel subscription
  useEffect(() => {
    if (!user?.id) return;
    
    // Keep track of processed notifications to prevent duplicates
    const processedNotifications = new Set();
    
    // Subscribe to real-time events for this user's notifications
    const channel = supabase
      .channel(`user-${user.id}-notifications`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications', 
        filter: `user_id=eq.${user.id}`
      }, (payload) => {
        // When a new notification is added, show a toast
        const notification = payload.new as any;
        
        // Skip if we've already processed this notification
        if (processedNotifications.has(notification.id)) {
          return;
        }
        
        // Add to processed set to prevent duplicates
        processedNotifications.add(notification.id);
        
        // Only show toast for profile views to reduce notification noise
        if (notification?.type === 'profile_view') {
          try {
            // Extract viewer information from metadata if available
            const viewerName = notification.metadata?.viewer_name || 'Someone';
            
            toast({
              id: `notification-${notification.id}`, // Use ID to prevent duplicates
              title: 'Profile View',
              description: notification.message || `${viewerName} viewed your profile`,
              variant: "default"
            });
          } catch (err) {
            console.error('Error processing notification:', err);
            // Fallback to using raw message if metadata parsing fails
            toast({
              id: `notification-${notification.id}`,
              title: 'New Notification',
              description: notification.message || 'You have a new notification',
              variant: "default"
            });
          }
        }
      })
      .subscribe();
      
    // Clean up the subscription when component unmounts or user changes
    return () => {
      channel.unsubscribe();
    };
  }, [user?.id, toast]);

  const handleLoginWithEmail = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const { data, error } = await loginWithEmail(email, password);
      
      if (error) throw error;
      
      // If using passwordless login (magic link)
      if (!data.session) {
        toast({
          title: "Check Your Email",
          description: "We've sent you a magic link to sign in.",
        });
      } else {
        // We have a session, update our state
        setSession(data.session);
        setUser(data.user);
        setIsAuthenticated(true);
      }
      
      return data;
    } catch (error) {
      console.error('Email login error:', error);
      
      toast({
        title: "Login Failed",
        description: error instanceof Error ? error.message : "Failed to sign in with email. Please try again.",
        variant: "destructive",
      });
      
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUpWithEmail = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const result = await signUpWithEmail(email, password);
      
      if (result.error) throw result.error;
      
      // If email confirmation is required
      if (result.message) {
        toast({
          title: "Check Your Email",
          description: result.message,
        });
      } else if (result.data?.session) {
        // If we have a session already, update our state
        setSession(result.data.session);
        setUser(result.data.user);
        setIsAuthenticated(true);
      }
      
      return result;
    } catch (error) {
      console.error('Email signup error:', error);
      
      toast({
        title: "Signup Failed",
        description: error instanceof Error ? error.message : "Failed to sign up with email. Please try again.",
        variant: "destructive",
      });
      
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoginWithGoogle = async () => {
    try {
      await loginWithGoogle();
      // The redirect is handled by the service function
    } catch (error) {
      console.error('Google login error:', error);
      
      toast({
        title: "Login Failed",
        description: error instanceof Error ? error.message : "Failed to sign in with Google. Please try again.",
        variant: "destructive",
      });
      
      throw error;
    }
  };

  const handleLogout = async () => {
    setIsLoading(true);
    try {
      await logout();
      
      setUser(null);
      setSession(null);
      setIsAuthenticated(false);
      
      // Clear backup
      localStorage.removeItem('supabase_auth_token');
      
      toast({
        title: "Signed Out",
        description: "You have been signed out successfully.",
      });
    } catch (error) {
      console.error('Logout error:', error);
      
      toast({
        title: "Logout Failed",
        description: "Failed to sign out. Please try again.",
        variant: "destructive",
      });
      
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateUser = async (data: Partial<UserProfile>) => {
    setIsLoading(true);
    try {
      const updatedUser = await updateUser(data);
      setUser(prev => prev ? { ...prev, ...updatedUser } : null);
      
      toast({
        title: "Profile Updated",
        description: "Your profile has been updated successfully.",
      });
      
      return updatedUser;
    } catch (error) {
      console.error('Update user error:', error);
      
      toast({
        title: "Update Failed",
        description: "Failed to update your profile. Please try again.",
        variant: "destructive",
      });
      
      throw error;
    }
  };

  const contextValue: AuthContextType = {
    user,
    isAuthenticated: !!user,
    isLoading,
    error: null,
    loginWithEmail: handleLoginWithEmail,
    loginWithGoogle: handleLoginWithGoogle,
    signUpWithEmail: handleSignUpWithEmail,
    logout: handleLogout,
    updateUser: handleUpdateUser,
  };

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
