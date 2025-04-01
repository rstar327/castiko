import { useContext } from 'react';
import { AuthContext } from './AuthProvider';
import { AuthContextType } from './types';

// Default values to use when context is not available
const defaultAuthValues: AuthContextType = {
  user: null,
  isLoading: false,
  isAuthenticated: false,
  error: null,
  login: async (_: string) => { console.warn('Auth provider not initialized'); },
  logout: async () => { console.warn('Auth provider not initialized'); },
  signup: async (_: string) => { console.warn('Auth provider not initialized'); },
  loginWithGoogle: async () => { console.warn('Auth provider not initialized'); },
  verifyOTP: async (_: string) => { console.warn('Auth provider not initialized'); },
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  
  // Return context if available, otherwise return default values
  return context || defaultAuthValues;
};
