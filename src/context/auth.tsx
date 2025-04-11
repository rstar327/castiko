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
      
      if (!isAuthRoute) {
        setIsLoading(true);
      }
      
      try {
        // Get current session with shorter timeout
        const { data: { session } } = await Promise.race([
          supabase.auth.getSession(),
          new Promise<any>((_, reject) => 
            setTimeout(() => reject(new Error('Auth timeout')), 2000)
          )
        ]);
        
        if (session?.user) {
          // Cast the user to UserProfile
          setUser(session.user as unknown as UserProfile);
          
          // Redirect to My Profile after login, except if on specific paths
          const excludedPaths = ['/profile/edit', '/settings', '/notifications', '/my-profile'];
          const isExcludedPath = excludedPaths.some(path => location.pathname.startsWith(path));
          
          // Check if this is a post-login navigation (not initial app load)
          const isPostLogin = sessionStorage.getItem('just_logged_in') === 'true';
          
          if (isPostLogin && !isExcludedPath) {
            sessionStorage.removeItem('just_logged_in');
            navigate('/my-profile');
          }
        } else if (!isAuthRoute) {
          // If no session and not on auth route, redirect to login
          navigate('/login', { state: { from: location } });
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
        // If auth times out, just continue - user can login if needed
        if (!isAuthRoute) {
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
          navigate('/my-profile');
        } else if (event === 'SIGNED_OUT') {
          setUser(null);
          navigate('/login');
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

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}; 