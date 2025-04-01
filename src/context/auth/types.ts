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
  login: (phoneNumber: string) => Promise<void>;
  logout: () => Promise<void>;
  signup: (phoneNumber: string) => Promise<void>;
  verifyOTP: (otp: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  updateUser: (data: Partial<UserProfile>) => Promise<void>;
}
