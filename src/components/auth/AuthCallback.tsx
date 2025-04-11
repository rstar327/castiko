import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

/**
 * AuthCallback component
 * 
 * This component handles the callback from Supabase authentication,
 * especially for email verification links and OAuth providers like Google.
 */
export default function AuthCallback() {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  useEffect(() => {
    async function handleAuthCallback() {
      try {
        console.log('Auth callback processing with URL:', window.location.href);
        
        // First check if we have an existing session
        const initialCheck = await supabase.auth.getSession();
        console.log('Initial session check:', {
          hasSession: !!initialCheck.data.session,
          path: location.pathname,
          hash: !!location.hash,
          search: !!location.search
        });
        
        // If we already have a session and there's no hash/params to process, go straight to my-profile
        if (initialCheck.data.session && !location.hash && !location.search) {
          console.log('Already authenticated, redirecting to my-profile');
          toast({
            title: "Already Signed In",
            description: "You are already authenticated.",
          });
          navigate('/my-profile', { replace: true });
          return;
        }
        
        // Get URL parameters from the callback
        const params = new URLSearchParams(location.hash ? location.hash.substring(1) : location.search);
        const accessToken = params.get('access_token');
        const refreshToken = params.get('refresh_token');
        const type = params.get('type');
        const errorParam = params.get('error');
        const errorDescription = params.get('error_description');
        
        console.log('Auth callback parameters:', { 
          type, 
          hasAccessToken: !!accessToken,
          hasRefreshToken: !!refreshToken,
          error: errorParam,
          errorDescription
        });
        
        // Handle error cases first
        if (errorParam || errorDescription) {
          const errorMsg = errorDescription || errorParam || 'Authentication error';
          console.error('Auth callback error:', errorMsg);
          setError(errorMsg);
          toast({
            title: "Authentication Error",
            description: errorMsg || "There was a problem with authentication.",
            variant: "destructive",
          });
          navigate('/login');
          return;
        }
        
        // Handle successful authentication with tokens in URL
        if (accessToken && refreshToken) {
          console.log('Setting session from tokens in URL');
          
          // Set the Supabase session with the tokens from the URL
          const { data, error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken
          });
          
          if (error) {
            console.error('Error setting session:', error);
            throw error;
          }
          
          console.log('Session set successfully:', {
            userId: data?.session?.user?.id,
            hasSession: !!data?.session
          });
          
          // Store session in localStorage as backup
          try {
            if (data.session) {
              localStorage.setItem('supabase_auth_token', JSON.stringify(data.session));
              console.log('Session stored in localStorage');
              
              // Set session flag for redirection
              sessionStorage.setItem('just_logged_in', 'true');
            }
          } catch (e) {
            console.warn('Could not store session in localStorage', e);
          }
          
          // Show success toast for email verification
          if (type === 'signup' || type === 'recovery' || type === 'invite') {
            toast({
              title: "Verification Successful",
              description: "Your email has been verified. You are now signed in.",
            });
          } else {
            toast({
              title: "Login Successful",
              description: "You have been logged in successfully.",
            });
          }
          
          // Extra check to confirm we have a valid session
          const finalCheck = await supabase.auth.getSession();
          console.log('Final session check before redirect:', {
            hasSession: !!finalCheck.data.session,
            userId: finalCheck.data.session?.user?.id
          });
          
          if (!finalCheck.data.session) {
            console.warn('Session validation failed after setting tokens');
            toast({
              title: "Authentication Issue",
              description: "Please try logging in again.",
              variant: "destructive"
            });
            navigate('/login', { replace: true });
            return;
          }
          
          // Redirect to my-profile
          console.log('Authentication complete, redirecting to my-profile');
          navigate('/my-profile', { replace: true });
          return;
        }
        
        // Special handling for OAuth callback without explicit tokens in URL
        // Some OAuth providers like Google might not include tokens directly in the URL
        if (location.search && location.search.includes('code=')) {
          console.log('OAuth code detected, letting Supabase handle the exchange');
          
          // Give Supabase a chance to process the OAuth code
          // Wait a brief moment for Supabase to handle the token exchange
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          // Then check if we have a session
          const { data: sessionData } = await supabase.auth.getSession();
          
          if (sessionData && sessionData.session) {
            console.log('Obtained session after OAuth code exchange:', sessionData.session.user?.id);
            
            // Set session flag for redirection
            sessionStorage.setItem('just_logged_in', 'true');
            
            toast({
              title: "Login Successful",
              description: "You have been logged in with Google successfully.",
            });
            
            navigate('/my-profile', { replace: true });
            return;
          }
          
          // If we couldn't get a session from the OAuth code, show an error
          console.error('Failed to obtain session from OAuth code');
          toast({
            title: "Authentication Failed",
            description: "Could not complete the Google login. Please try again.",
            variant: "destructive"
          });
          navigate('/login', { replace: true });
          return;
        }
        
        // If we reach here without tokens, check if we have a session from another source
        console.log('No tokens in URL, checking for existing session');
        const { data: sessionData } = await supabase.auth.getSession();
        
        if (sessionData && sessionData.session) {
          console.log('Found existing session, redirecting to my-profile:', sessionData.session.user?.id);
          toast({
            title: "Already Signed In",
            description: "You're already signed in to your account.",
          });
          navigate('/my-profile', { replace: true });
          return;
        }
        
        // If there's no session and no tokens, redirect to login
        console.log('No tokens found in URL and no existing session');
        toast({
          title: "Authentication Required",
          description: "Please sign in to continue.",
        });
        navigate('/login', { replace: true });
      } catch (err) {
        console.error('Error in auth callback:', err);
        const errorMessage = err instanceof Error ? err.message : 'Authentication error';
        setError(errorMessage);
        toast({
          title: "Authentication Error",
          description: errorMessage,
          variant: "destructive",
        });
        navigate('/login');
      } finally {
        setIsLoading(false);
      }
    }

    handleAuthCallback();
  }, [location, navigate, toast]);

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <h2 className="text-xl font-semibold mb-2">Verifying your account...</h2>
        <p className="text-gray-500">Please wait while we complete the authentication</p>
      </div>
    );
  }

  // Error state
  if (error) {
    // This should never actually render since we navigate on error
    return <Navigate to="/login" replace />;
  }

  // The user will be redirected in the useEffect, so this is just a fallback
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
      <h2 className="text-xl font-semibold mb-2">Redirecting...</h2>
      <p className="text-gray-500">You will be redirected in a moment</p>
    </div>
  );
} 