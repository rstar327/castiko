import React, { createContext, ReactNode, useEffect, useState, useContext } from 'react';
import { AuthContextType, UserProfile } from './types';
import { useAuthState } from './hooks/useAuthState';
import { loginWithPhone, verifyPhoneOTP } from './services/phoneAuth';
import { loginWithGoogle } from './services/googleAuth';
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
        
        // Get current session
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          setSession(session);
          setUser(session.user);
          setIsAuthenticated(true);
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
            
            sessionStorage.removeItem('auth_in_progress');
            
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
            
            toast({
              title: "Signed Out",
              description: "You have been signed out.",
            });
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

  const handleLogin = async (phoneNumber: string) => {
    setIsLoading(true);
    try {
      await loginWithPhone(phoneNumber);
      
      toast({
        title: "OTP Sent",
        description: "Please check your phone for the verification code.",
      });
    } catch (error) {
      console.error('Login error:', error);
      
      toast({
        title: "Login Failed",
        description: error instanceof Error ? error.message : "Failed to send OTP. Please try again.",
        variant: "destructive",
      });
      
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOTP = async (otp: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      const success = await verifyPhoneOTP(otp);
      
      if (!success) {
        toast({
          title: "Verification Failed",
          description: "Invalid OTP. Please try again.",
          variant: "destructive",
        });
      }
      
      return success;
    } catch (error) {
      console.error('OTP verification error:', error);
      
      toast({
        title: "Verification Failed",
        description: "Invalid OTP. Please try again.",
        variant: "destructive",
      });
      
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoginWithGoogle = async () => {
    try {
      await loginWithGoogle();
      // The redirect will happen automatically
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
    try {
      setIsLoading(true);
      await logout();
      
      setUser(null);
      setSession(null);
      setIsAuthenticated(false);
      
      toast({
        title: "Logged Out",
        description: "You have been successfully logged out.",
      });
    } catch (error) {
      console.error('Logout error:', error);
      
      toast({
        title: "Logout Failed",
        description: "Failed to sign out. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateUser = async (data: Partial<UserProfile>) => {
    if (!user || !session) return;
    
    try {
      await updateUser(user.id, data);
      
      // Update the local state
      setUser(prev => prev ? { ...prev, ...data } : null);
      
      toast({
        title: "Profile Updated",
        description: "Your profile has been updated successfully.",
      });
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

  const value = {
    user,
    session,
    isAuthenticated,
    isLoading,
    login: handleLogin,
    verifyOTP: handleVerifyOTP,
    loginWithGoogle: handleLoginWithGoogle,
    logout: handleLogout,
    updateUser: handleUpdateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
