import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate, useLocation } from 'react-router-dom';
import { User } from '@supabase/supabase-js';
import { UserProfile } from '@/context/auth/types';

// Define the shape of our auth context
interface AuthContextType {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: Error | null;
  signOut: () => Promise<void>;
  logout: () => Promise<void>; // Alias for signOut for backward compatibility
  updateUser: (updates: any) => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  signUpWithEmail: (email: string, password: string) => Promise<void>;
}

// Create the context with a default value
const AuthContext = createContext<AuthContextType>({
  user: null,
  isAuthenticated: false,
  isLoading: false, // Initialize as false to avoid showing loading screen immediately
  error: null,
  signOut: async () => {},
  logout: async () => {}, // Alias for signOut
  updateUser: async () => {},
  loginWithEmail: async () => {},
  loginWithGoogle: async () => {},
  signUpWithEmail: async () => {},
});

// Custom hook to use the auth context
export const useAuth = () => useContext(AuthContext);

// Helper function to check if current path is a public profile route
// This includes /actor/*, /actor/u/*, and direct /:username routes
const isPublicProfileRoute = (path: string): boolean => {
  if (path.startsWith('/actor/')) return true;
  
  // For direct username routes, check if it matches the pattern
  // The pattern is: starts with /, followed by alphanumeric chars or underscore, and not followed by / 
  // This covers the pattern /:username but excludes routes like /login, /settings, etc.
  const usernameRoutePattern = /^\/[a-zA-Z0-9_]+$/;
  return usernameRoutePattern.test(path);
};

// Provider component
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false); // Start with false
  const [error, setError] = useState<Error | null>(null);
  const navigate = useNavigate();
  const location = useLocation();

  // Fetch user on initial load and setup auth state changes listener
  useEffect(() => {
    // Get initial session
    const initializeAuth = async () => {
      // Only set loading to true for protected routes
      const isAuthRoute = location.pathname.includes('/login') || 
                          location.pathname.includes('/signup') || 
                          location.pathname === '/';
      const isPublicProfilePage = isPublicProfileRoute(location.pathname);
      
      if (!isAuthRoute && !isPublicProfilePage) {
        setIsLoading(true);
      }
      
      try {
        // Get session from supabase
        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;
        
        if (data.session) {
          // Set user if session exists
          setUser(data.session.user as unknown as UserProfile);
        } else {
          // Clear user if no session
          setUser(null);
          
          // Only redirect to login page if not on a public route and not an auth route
          const shouldRedirect = !isAuthRoute && !isPublicProfilePage;
          
          if (shouldRedirect) {
            navigate('/login', { state: { from: location } });
          }
        }
      } catch (error) {
        console.error('Error initializing auth:', error);
        setError(error as Error);
        setUser(null);
        
        // Only redirect to login page if not on a public route and not an auth route
        const shouldRedirect = !isAuthRoute && !isPublicProfilePage;
        
        if (shouldRedirect) {
          navigate('/login', { state: { from: location } });
        }
      } finally {
        setIsLoading(false);
      }
    };
    
    initializeAuth();
    
    // Subscribe to auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === 'SIGNED_IN' && session?.user) {
          setUser(session.user as unknown as UserProfile);
          
          // Mark that user just logged in
          sessionStorage.setItem('just_logged_in', 'true');
          
          // Only redirect to profile if on login page or landing page
          if (location.pathname === '/login' || location.pathname === '/') {
            navigate('/my-profile');
          }
        } else if (event === 'SIGNED_OUT') {
          setUser(null);
          
          // Only redirect to login if not on a public page
          const currentPath = location.pathname;
          const isPublicProfilePage = isPublicProfileRoute(currentPath);
          
          if (!isPublicProfilePage) {
            navigate('/login');
          }
        }
      }
    );
    
    // Cleanup subscription
    return () => {
      subscription.unsubscribe();
    };
  }, [navigate, location.pathname]);

  // Sign out function
  const signOut = async () => {
    await supabase.auth.signOut();
  };

  // Alias for signOut
  const logout = signOut;

  // Update user metadata
  const updateUser = async (updates: any) => {
    try {
      const { error } = await supabase.auth.updateUser(updates);
      if (error) throw error;
    } catch (error) {
      console.error('Error updating user:', error);
      throw error;
    }
  };
  
  // Email login function
  const loginWithEmail = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      
      if (error) throw error;
      
      // Set flag for post-login redirection
      sessionStorage.setItem('just_logged_in', 'true');
    } catch (error) {
      console.error('Email login error:', error);
      throw error;
    }
  };

  // Google login function
  const loginWithGoogle = async () => {
    try {
      // Track that authentication is in progress for error handling
      sessionStorage.setItem('auth_in_progress', 'true');
      sessionStorage.setItem('auth_redirect_timestamp', Date.now().toString());
      
      // Make sure we redirect back to the auth callback page
      const redirectTo = `${window.location.origin}/auth/callback`;
      console.log('Setting Google OAuth redirect to:', redirectTo);
      
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          queryParams: {
            // Request access to user's profile information
            access_type: 'offline',
            prompt: 'consent'
          }
        }
      });
      
      if (error) throw error;
      
      // data.url contains the authorization URL that the browser should redirect to
      if (data?.url) {
        console.log('Redirecting to Google authentication URL');
        // This will redirect the browser and leave this page
        window.location.href = data.url;
      } else {
        throw new Error('No redirect URL returned from authentication provider');
      }
    } catch (error) {
      console.error('Google login error:', error);
      // Remove auth in progress flag since we're not redirecting
      sessionStorage.removeItem('auth_in_progress');
      sessionStorage.removeItem('auth_redirect_timestamp');
      throw error;
    }
  };

  // Sign up with email
  const signUpWithEmail = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
      });
      
      if (error) throw error;
      
      // Set flag for post-signup redirection
      sessionStorage.setItem('just_logged_in', 'true');
    } catch (error) {
      console.error('Email signup error:', error);
      throw error;
    }
  };

  // Value object to be provided by context
  const value = {
    user,
    isAuthenticated: !!user,
    isLoading,
    error,
    signOut,
    logout,
    updateUser,
    loginWithEmail,
    loginWithGoogle,
    signUpWithEmail
  };

  // Track current path to avoid unwanted redirects
  useEffect(() => {
    if (user && location.pathname !== '/login') {
      // Store current path in session storage
      sessionStorage.setItem('last_path', location.pathname);
    }
    
    // Handle visibility change (app switching on mobile)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && user) {
        // When returning to the app, check if we were on a safe path
        const lastPath = sessionStorage.getItem('last_path');
        const currentPath = location.pathname;
        const isPathChanged = lastPath && lastPath !== currentPath;
        
        // Log for debugging
        console.log('Visibility changed to visible. Last path:', lastPath, 'Current path:', currentPath);
        
        // If we're being redirected away from a tracked path, try to restore it
        if (isPathChanged && currentPath === '/my-profile' && 
            (lastPath?.startsWith('/settings') || 
             lastPath?.startsWith('/notifications') || 
             lastPath?.startsWith('/profile/edit'))) {
          console.log('Detected unwanted redirect, restoring path:', lastPath);
          navigate(lastPath);
        }
      }
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [user, location.pathname, navigate]);

  // Track current path to avoid unwanted redirects - with protection against loops
  useEffect(() => {
    // Only track valuable paths and don't update repeatedly
    const currentStoredPath = sessionStorage.getItem('last_path');
    
    // Only store if path has changed and is valuable to restore
    if (user && 
        location.pathname !== '/login' && 
        location.pathname !== '/my-profile' &&
        location.pathname !== currentStoredPath) {
      
      // Only track specific valuable paths
      const valuablePaths = ['/settings', '/notifications', '/profile/edit'];
      if (valuablePaths.some(path => location.pathname.startsWith(path))) {
        console.log('Storing valuable path:', location.pathname);
        sessionStorage.setItem('last_path', location.pathname);
      }
    }
    
    // Handle visibility change (app switching on mobile) - with anti-loop protection
    const handleVisibilityChange = () => {
      // Only do anything if we're becoming visible
      if (document.visibilityState === 'visible' && user) {
        // Check if this is a duplicate visibility event to prevent loops
        const lastVisTime = sessionStorage.getItem('last_visibility_time');
        const now = Date.now();
        
        // Skip if we just handled visibility less than 1 second ago
        if (lastVisTime && (now - parseInt(lastVisTime)) < 1000) {
          console.log('Ignoring duplicate visibility event');
          return;
        }
        
        // Record this event time
        sessionStorage.setItem('last_visibility_time', now.toString());
        
        // When returning to the app, check if we've been redirected away from our saved path
        const lastPath = sessionStorage.getItem('last_path');
        const currentPath = location.pathname;
        
        // Skip if we don't have a saved path or we're already on it
        if (!lastPath || currentPath === lastPath) {
          return;
        }
        
        // Only restore if we're on /my-profile and we have a valuable path to restore
        const valuablePaths = ['/settings', '/notifications', '/profile/edit'];
        if (currentPath === '/my-profile' && 
            valuablePaths.some(path => lastPath.startsWith(path))) {
          console.log('Detected unwanted redirect, restoring to:', lastPath);
          navigate(lastPath);
        }
      }
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [user, location.pathname, navigate]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}; 