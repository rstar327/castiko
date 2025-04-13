import React, { createContext, ReactNode, useEffect, useState, useContext } from 'react';
import { AuthContextType, UserProfile } from './types';
import { useAuthState } from './hooks/useAuthState';
import { loginWithGoogle } from './services/googleAuth';
import { loginWithEmail, signUpWithEmail } from './services/emailAuth';
import { logout, updateUser } from './services/profileService';
import { useToast } from '@/hooks/use-toast';
import { supabase, refreshSchemaCache } from '@/integrations/supabase/client';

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

  // Initialize auth state with mobile-specific handling
  useEffect(() => {
    // Create a local variable to track if this effect run is in progress
    let isEffectInProgress = false;
    
    // Critical mobile detection
    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    
    // Check if we're navigating from /my-profile to /notifications - allow this navigation
    const isNavigatingToNotifications = sessionStorage.getItem('navigating_to_notifications') === 'true';
    if (isNavigatingToNotifications) {
      console.log('Detected navigation to notifications - allowing without initialization');
      sessionStorage.removeItem('navigating_to_notifications');
      setIsLoading(false);
      return;
    }
    
    // Check if this is a page returning from visibility change (background to foreground)
    const isReturningFromBackground = document.visibilityState === 'visible' && 
                                     sessionStorage.getItem('preserve_current_path');
    
    // Skip initialization if we're returning from background to preserve current page state
    if (isReturningFromBackground) {
      console.log('Page returning from background - skipping initialization to preserve state');
      setIsLoading(false);
      return;
    }
    
    // Completely disable session restoration for mobile browsers on back navigation
    if (isMobile && document.visibilityState === 'visible' && performance.navigation && 
        performance.navigation.type === 2) {  // 2 is TYPE_BACK_FORWARD
      console.log('Mobile back navigation detected - skipping session initialization');
      setIsLoading(false);
      return;
    }
    
    // Don't re-initialize if we already have a user session
    if (isAuthenticated && user) {
      console.log('Auth already initialized with user session, skipping');
      setIsLoading(false);
      return;
    }
    
    const initializeAuth = async () => {
      // Prevent multiple simultaneous initializations
      if (isEffectInProgress) {
        console.log('Auth initialization already in progress in this effect run, skipping');
        return;
      }
      
      // Set local flag to prevent re-entry within same effect run
      isEffectInProgress = true;
      
      // IMPORTANT: Check sessionStorage first, then set it
      // This prevents race conditions where multiple components try to initialize at once
      const isInitializing = sessionStorage.getItem('auth_initializing');
      if (isInitializing === 'true') {
        console.log('Auth already initializing (from session storage), skipping duplicate');
        isEffectInProgress = false;
        setIsLoading(false);
        return;
      }

      // Special check for mobile back button navigation
      if (isMobile && sessionStorage.getItem('last_mobile_navigation_time')) {
        const lastNavTime = parseInt(sessionStorage.getItem('last_mobile_navigation_time') || '0');
        // If last navigation was within 2 seconds, skip initialization
        if (Date.now() - lastNavTime < 2000) {
          console.log('Recent mobile navigation detected, skipping initialization');
          isEffectInProgress = false;
          setIsLoading(false);
          return;
        }
      }

      try {
        // Set initializing flag to prevent loops
        sessionStorage.setItem('auth_initializing', 'true');
        setIsLoading(true);
        
        // First try to get session from Supabase
        const { data: { session } } = await supabase.auth.getSession();
        
        // Get current path
        const currentPath = window.location.pathname;
        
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
          
          // When restoring a session on app load, only redirect if on / or /login
          if (currentPath === '/' || currentPath === '/login') {
            const lastPath = sessionStorage.getItem('last_path');
            
            // If we have a stored path to restore, use it, otherwise default to profile
            if (lastPath && lastPath !== '/' && lastPath !== '/login') {
              console.log('Restoring last path:', lastPath);
              window.location.href = lastPath;
            } else {
              console.log('No previous path, going to profile');
              window.location.href = '/my-profile';
            }
          } else {
            // Don't redirect if already on a content page
            console.log('Already on content page, staying here:', currentPath);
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
                  
                  // Only redirect if on login or home page
                  if (currentPath === '/' || currentPath === '/login') {
                    const lastPath = sessionStorage.getItem('last_path');
                    if (lastPath && lastPath !== '/' && lastPath !== '/login') {
                      console.log('Restoring last path from recovered session:', lastPath);
                      window.location.href = lastPath;
                    } else {
                      console.log('No previous path for recovered session, going to profile');
                      window.location.href = '/my-profile';
                    }
                  }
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
        // Clear initializing flag with a slight delay to prevent immediate reinit
        setTimeout(() => {
          sessionStorage.removeItem('auth_initializing');
          setIsLoading(false);
          isEffectInProgress = false;
        }, 500); // Increased timeout to prevent race conditions
      }
    };

    // Run auth initialization only once
    initializeAuth();
    
    // Set up a cleanup function
    return () => {
      // Clean up initializing flag if component unmounts during init
      if (isEffectInProgress) {
        sessionStorage.removeItem('auth_initializing');
      }
    };
  }, [setUser, setSession, setIsAuthenticated, setIsLoading, isAuthenticated, user]);

  // Set up auth state change listener
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        // Check if this is a duplicate auth event to prevent loops
        const lastAuthEvent = sessionStorage.getItem('last_auth_event');
        const lastAuthTime = sessionStorage.getItem('last_auth_time');
        const now = Date.now().toString();
        
        // Anti-loop measure: if the same event happened in the last 2 seconds, ignore it
        if (lastAuthEvent === event && lastAuthTime && 
            (parseInt(now) - parseInt(lastAuthTime) < 2000)) {
          console.log('Ignoring duplicate auth event:', event);
          return;
        }
        
        // Record this event to prevent duplicates
        sessionStorage.setItem('last_auth_event', event);
        sessionStorage.setItem('last_auth_time', now);
        
        console.log('Auth state changed:', event);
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
            
            // Refresh schema cache after successful login
            refreshSchemaCache(true).catch(err => {
              console.warn('Schema refresh after login failed:', err);
            });
            
            // Get current path to avoid unwanted redirects
            const currentPath = window.location.pathname;
            
            // Only show the toast if this is a new sign-in
            if (wasSignedOut) {
              toast({
                title: "Welcome back!",
                description: "You have successfully signed in.",
              });
              
              // CRITICAL FIX: Only redirect to profile if user is on login or home page
              if (currentPath === '/' || currentPath === '/login') {
                console.log('Redirecting to /my-profile from login/home page');
                window.location.href = '/my-profile';
              } else {
                console.log('Already on page:', currentPath, '- not redirecting');
              }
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
            
            // Redirect to login
            window.location.href = '/login';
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
              title: 'Profile View',
              description: notification.message || `${viewerName} viewed your profile`,
              variant: "default"
            });
          } catch (err) {
            console.error('Error processing notification:', err);
            // Fallback to using raw message if metadata parsing fails
            toast({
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

  // Add a function to handle direct navigation without redirects or refreshes
  const navigateToPage = (path: string) => {
    // Store where we're navigating to prevent redirects
    sessionStorage.setItem('navigating_to_notifications', path === '/notifications' ? 'true' : 'false');
    
    // For notification navigation, indicate we're making a direct navigation
    if (path === '/notifications') {
      sessionStorage.setItem('direct_navigation', 'true');
    }
    
    // Use actual navigation
    window.location.href = path;
  };

  // Special mobile handling - track navigation state changes
  useEffect(() => {
    // Only apply mobile-specific fixes
    if (!/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) {
      return; // Exit early for non-mobile devices
    }
    
    console.log('Setting up mobile-specific navigation handlers');
    
    // Always clear my-profile path on mobile - mobile browsers handle history differently
    if (sessionStorage.getItem('last_path') === '/my-profile') {
      console.log('Clearing stored my-profile path for mobile');
      sessionStorage.removeItem('last_path');
    }
    
    // Disable automatic navigation refresh for mobile
    const disableAutoRefresh = () => {
      // Store if navigation was manually triggered
      if (sessionStorage.getItem('manual_navigation') === 'true') {
        // If this was manually triggered, we allow it and reset the flag
        sessionStorage.removeItem('manual_navigation');
        return;
      }
      
      // For auto-refreshes, check if we're on a protected page
      const currentPath = window.location.pathname;
      if (currentPath.includes('/profile') || currentPath.includes('/my-profile') || currentPath.includes('/notifications')) {
        // If this appears to be an automatic refresh, prevent state reset
        sessionStorage.setItem('prevent_refresh', 'true');
        console.log('Mobile: Preventing automatic state refresh');
      }
    };
    
    // Track page navigations on mobile
    const handlePageShow = (event: PageTransitionEvent) => {
      // Check if this is a back-forward cache restoration (bfcache)
      if (event.persisted) {
        console.log('Mobile: Page restored from back-forward cache');
        // Explicitly mark this as not needing a refresh
        sessionStorage.setItem('prevent_refresh', 'true');
        
        // Clear any initialization flags
        sessionStorage.removeItem('auth_initializing');
        return;
      }
      
      const currentPath = window.location.pathname;
      console.log('Mobile page show event on:', currentPath);
      
      // Run the auto-refresh prevention
      disableAutoRefresh();
      
      // Check if we have a preserved path from switching apps/tabs
      const preservedPath = sessionStorage.getItem('preserve_current_path');
      
      // Track this navigation time to prevent rapid re-initializations
      sessionStorage.setItem('last_mobile_navigation_time', Date.now().toString());
      
      // If we're returning to the site with a preserved path, don't reset state
      if (preservedPath) {
        console.log(`Preserving user's location at: ${preservedPath}`);
        // Only clean initialization flags, not the preserved path
        sessionStorage.removeItem('auth_initializing');
      }
      // Otherwise handle normally for direct navigations
      else if (currentPath === '/my-profile') {
        sessionStorage.removeItem('last_path');
        sessionStorage.removeItem('auth_initializing');
      }
    };
    
    // Handle history changes (including back button)
    const handlePopState = () => {
      const currentPath = window.location.pathname;
      console.log('Mobile popstate event on:', currentPath);
      
      // Track time of this navigation
      sessionStorage.setItem('last_mobile_navigation_time', Date.now().toString());
      
      // Prevent automatic refresh on navigation
      sessionStorage.setItem('prevent_refresh', 'true');
      
      // Force cleanup of session storage on back button only for my-profile
      if (currentPath === '/my-profile') {
        sessionStorage.removeItem('last_path');
        sessionStorage.removeItem('auth_initializing');
      }
    };
    
    // Handle page hiding (switching away from the tab/app)
    const handlePageHide = () => {
      // Store the current path when hiding the page (switching apps/tabs)
      const currentPath = window.location.pathname;
      console.log(`Mobile page hide event on: ${currentPath}`);
      
      // Store current path to preserve it when returning
      sessionStorage.setItem('preserve_current_path', currentPath);
      
      // Only clean initialization flags
      sessionStorage.removeItem('auth_initializing');
    };
    
    // Add mobile-specific event listeners
    window.addEventListener('pageshow', handlePageShow);
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('pagehide', handlePageHide);
    
    // Clean up
    return () => {
      window.removeEventListener('pageshow', handlePageShow);
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, []);

  // Create a manual navigation function for mobile
  const manualNavigate = (path: string): string => {
    // Set flag to indicate this is a manual navigation
    sessionStorage.setItem('manual_navigation', 'true');
    // Remove prevention flags
    sessionStorage.removeItem('prevent_refresh');
    // Return the path for use with navigate
    return path;
  };

  const contextValue: AuthContextType = {
    user,
    session,
    isLoading,
    isAuthenticated,
    error: null,
    loginWithEmail: handleLoginWithEmail,
    loginWithGoogle: handleLoginWithGoogle,
    signUpWithEmail: handleSignUpWithEmail,
    logout: handleLogout,
    updateUser: handleUpdateUser,
    navigateToPage,
  };

  // Add path tracking effect to help restore correct page on app return - FIXED VERSION
  useEffect(() => {
    // Don't do anything if still loading
    if (isLoading) return;
    
    // Detect mobile devices
    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    
    // Handle differently on mobile - stricter conditions
    if (isMobile) {
      // On mobile, we're even more selective about what paths we store
      // NEVER store /my-profile on mobile browsers
      if (window.location.pathname === '/my-profile') {
        // Always clear it if stored
        const storedPath = sessionStorage.getItem('last_path');
        if (storedPath === '/my-profile') {
          sessionStorage.removeItem('last_path');
        }
        return;
      }
      
      // On mobile, only track a very specific set of paths
      const mobileValuePaths = ['/settings', '/notifications'];
      if (!mobileValuePaths.some(path => window.location.pathname.startsWith(path))) {
        return;
      }
      
      // Store path, but ONLY if we don't already have one for this path
      const currentStoredPath = sessionStorage.getItem('last_path');
      if (currentStoredPath !== window.location.pathname) {
        sessionStorage.setItem('last_path', window.location.pathname);
        console.log('Mobile: Stored valuable path:', window.location.pathname);
      }
      
      return;
    }
    
    // Desktop handling below (unchanged)
    // Don't do anything if on my-profile, login, or home
    if (window.location.pathname === '/my-profile' || 
        window.location.pathname === '/login' || 
        window.location.pathname === '/') {
      // Clear any stored path if we're on my-profile to prevent loops
      if (window.location.pathname === '/my-profile') {
        const storedPath = sessionStorage.getItem('last_path');
        if (storedPath === '/my-profile') {
          console.log('Clearing stored my-profile path to prevent loops');
          sessionStorage.removeItem('last_path');
        }
      }
      return; // Exit early - don't set up any event listeners
    }
    
    // Only set up path tracking for valuable paths
    const valuablePaths = ['/settings', '/notifications', '/profile/edit'];
    if (!valuablePaths.some(path => window.location.pathname.startsWith(path))) {
      return; // Exit early if not on a valuable path
    }
    
    // We're on a valuable path worth tracking
    console.log('Setting up path tracking for valuable path:', window.location.pathname);
    
    // Store current path exactly once
    const currentStoredPath = sessionStorage.getItem('last_path');
    if (currentStoredPath !== window.location.pathname) {
      sessionStorage.setItem('last_path', window.location.pathname);
      console.log('Stored valuable path (once):', window.location.pathname);
    }
    
    // We don't need any event listeners in this version, no multiple updates possible
    return () => {
      // No cleanup needed
    };
  }, [isLoading, window.location.pathname]);

  // Special handler for tab visibility changes - completely separate from path tracking
  useEffect(() => {
    // Don't set up visibility handling if not authenticated
    if (!isLoading && !isAuthenticated) return;
    
    // Store original path when user navigates away
    let originalPath = window.location.pathname;
    
    // Mobile-specific visibility handling
    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    
    const handleVisibilityChange = () => {
      // When page becomes hidden (user navigates away)
      if (document.visibilityState === 'hidden') {
        // Store the current path to restore it later
        originalPath = window.location.pathname;
        console.log(`Page hidden - storing current path: ${originalPath}`);
        
        // Store in sessionStorage in case the effect gets recreated
        sessionStorage.setItem('preserve_current_path', originalPath);
        
        // Clean up initialization flags but preserve the path
        if (isMobile && originalPath === '/my-profile') {
          sessionStorage.removeItem('auth_initializing');
        }
      } 
      // When page becomes visible again (user returns)
      else if (document.visibilityState === 'visible') {
        const currentPath = window.location.pathname;
        
        // Get the path we want to preserve
        const pathToPreserve = sessionStorage.getItem('preserve_current_path') || originalPath;
        
        console.log(`Visibility changed to visible. Last path: ${pathToPreserve} Current path: ${currentPath}`);
        
        // For mobile, clean up problematic paths without redirecting
        if (isMobile && currentPath === '/my-profile') {
          sessionStorage.removeItem('auth_initializing');
        }
        
        // Quietly check session without logging or redirecting
        supabase.auth.getSession().then(({ data }) => {
          if (data.session) {
            // Session is still valid, just update our state without redirecting
            if (!isAuthenticated) {
              setUser(data.session.user);
              setSession(data.session);
              setIsAuthenticated(true);
            }
            
            // CRITICAL: DON'T redirect or refresh the page
            // This allows the user to stay on the same page when returning
          }
        }).catch(err => {
          // Just silently fail
        });
      }
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isAuthenticated, isLoading]);

  // Special handler for the my-profile page
  useEffect(() => {
    // Only run this if we're on the profile page
    if (window.location.pathname !== '/my-profile') return;
    
    // Clear any stored path for my-profile immediately
    const storedPath = sessionStorage.getItem('last_path');
    if (storedPath === '/my-profile') {
      sessionStorage.removeItem('last_path');
    }
    
    // Clear the initializing flag when on my-profile
    sessionStorage.removeItem('auth_initializing');
    
    // Handle history navigation (back button)
    const handleBackNavigation = (event: PopStateEvent) => {
      // Clear flags on navigation to prevent issues when returning to this page
      sessionStorage.removeItem('auth_initializing');
      
      // If the stored path is /my-profile, remove it
      const storedPath = sessionStorage.getItem('last_path');
      if (storedPath === '/my-profile') {
        sessionStorage.removeItem('last_path');
      }
    };
    
    // Handle before unload to clean up when leaving the page
    const handleBeforeUnload = () => {
      sessionStorage.removeItem('auth_initializing');
    };
    
    window.addEventListener('popstate', handleBackNavigation);
    window.addEventListener('beforeunload', handleBeforeUnload);
    
    return () => {
      window.removeEventListener('popstate', handleBackNavigation);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
