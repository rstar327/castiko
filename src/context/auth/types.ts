import { User } from '@supabase/supabase-js';

export interface UserProfile extends Omit<User, 'phone'> {
  phoneNumber?: string;
  error?: Error | null;
  isProfilePublic?: boolean;
}

export interface AuthContextType {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: Error | null;
  loginWithEmail: (email: string, password: string) => Promise<any>;
  loginWithGoogle: () => Promise<void>;
  signUpWithEmail: (email: string, password: string) => Promise<any>;
  logout: () => Promise<void>;
  updateUser: (data: Partial<UserProfile>) => Promise<UserProfile | void>;
  navigateToPage: (path: string) => void;
}
