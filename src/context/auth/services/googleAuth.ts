import { supabase } from '@/integrations/supabase/client';

export async function loginWithGoogle() {
  try {
    // Get the origin for redirection
    const origin = window.location.origin;
    const redirectTo = `${origin}/dashboard`;
    
    console.log('Starting Google auth with redirect:', redirectTo);
    
    // Use a simplified approach without extra parameters
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirectTo,
        skipBrowserRedirect: false,
        // Ensure cookies are set properly in the same site
        scopes: 'email profile',
      },
    });
    
    if (error) {
      console.error('Supabase Google auth initialization error:', error);
      throw error;
    }
    
    if (data?.url) {
      console.log('Received redirect URL:', data.url);
      
      // Mark this auth attempt in session storage
      sessionStorage.setItem('auth_in_progress', 'true');
      sessionStorage.setItem('auth_redirect_timestamp', Date.now().toString());
      
      // Let Supabase handle the redirect
      window.location.href = data.url;
      return { success: true };
    } else {
      console.error('No redirect URL received from Supabase');
      throw new Error('Failed to get authentication URL');
    }
  } catch (error) {
    console.error('Google auth error:', error);
    
    let errorMessage = 'Authentication failed. Please try again or use email authentication.';
    if (error instanceof Error) {
      errorMessage = error.message;
    }
    
    throw new Error(errorMessage);
  }
}
