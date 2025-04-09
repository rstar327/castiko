import { supabase } from '@/integrations/supabase/client';

export async function loginWithEmail(email: string, password: string) {
  try {
    console.log('Starting email auth for:', email);
    
    // Clear any existing session first to avoid conflicts
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.log('No existing session to clear');
    }
    
    // Attempt to sign in with email and password
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    
    if (error) {
      console.error('Email auth error:', error);
      
      // Specific handling for common error codes
      if (error.message?.includes('Invalid login credentials')) {
        throw new Error('Invalid email or password. Please check your credentials and try again.');
      }
      
      throw error;
    }
    
    console.log('Email auth successful:', data);
    
    // Store the session in localStorage as a backup
    if (data.session) {
      try {
        localStorage.setItem('supabase_auth_token', JSON.stringify(data.session));
      } catch (e) {
        console.warn('Could not store session in localStorage', e);
      }
    }
    
    return { data, error: null };
  } catch (error) {
    console.error('Email auth error:', error);
    
    let errorMessage = 'Authentication failed. Please check your credentials and try again.';
    if (error instanceof Error) {
      errorMessage = error.message;
    }
    
    throw new Error(errorMessage);
  }
}

export async function signUpWithEmail(email: string, password: string) {
  try {
    console.log('Starting email signup for:', email);
    
    // Get the origin for redirection
    const origin = window.location.origin;
    
    // Use the auth callback route specifically for email verification
    const redirectTo = `${origin}/auth/callback`;
    
    console.log('Setting email redirect to:', redirectTo);
    
    // Create a new user with email and password
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectTo,
        data: {
          email_confirmed: false, // Track confirmation status
        }
      }
    });
    
    if (error) {
      console.error('Email signup error:', error);
      
      // Specific handling for common errors
      if (error.message?.includes('already registered')) {
        throw new Error('This email is already registered. Please use the login page instead.');
      }
      
      throw error;
    }
    
    console.log('Email signup successful:', data);
    
    // For email confirmation flow
    if (data.user && !data.user.email_confirmed_at) {
      return { 
        data, 
        error: null, 
        message: 'Please check your email to confirm your account.' 
      };
    }
    
    return { data, error: null };
  } catch (error) {
    console.error('Email signup error:', error);
    
    let errorMessage = 'Signup failed. Please try again.';
    if (error instanceof Error) {
      errorMessage = error.message;
    }
    
    throw new Error(errorMessage);
  }
}

export async function resetPassword(email: string) {
  try {
    console.log('Starting password reset for:', email);
    
    // Get the origin for redirection
    const origin = window.location.origin;
    const redirectTo = `${origin}/auth/callback`;
    
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo,
    });
    
    if (error) {
      console.error('Password reset error:', error);
      throw error;
    }
    
    console.log('Password reset email sent');
    return { success: true, error: null };
  } catch (error) {
    console.error('Password reset error:', error);
    
    let errorMessage = 'Failed to send password reset email. Please try again.';
    if (error instanceof Error) {
      errorMessage = error.message;
    }
    
    throw new Error(errorMessage);
  }
} 