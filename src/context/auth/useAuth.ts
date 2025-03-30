import { useContext } from 'react';
import { AuthContext } from './AuthProvider';
import { AuthContextType } from './types';

// Default values to use when context is not available
const defaultAuthValues: AuthContextType = {
  user: null,
  session: null,
  isLoading: false,
  isAuthenticated: false,
  login: async () => { console.warn('Auth provider not initialized'); return false; },
  logout: async () => { console.warn('Auth provider not initialized'); },
  loginWithGoogle: async () => { console.warn('Auth provider not initialized'); return false; },
  verifyOTP: async () => { console.warn('Auth provider not initialized'); return false; },
  updateProfile: async () => { console.warn('Auth provider not initialized'); return null; },
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  
  // Return context if available, otherwise return default values
  return context || defaultAuthValues;
};
