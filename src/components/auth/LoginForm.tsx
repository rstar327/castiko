import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '@/context/auth';
import { useToast } from '@/hooks/use-toast';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AlertCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import ConfigWarning from '@/components/ui/config-warning';

type LocationState = {
  from?: {
    pathname: string;
  };
};

const LoginForm = () => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [hasConfigError, setHasConfigError] = useState<boolean>(false);
  const { login, loginWithGoogle } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  
  // Get the intended destination from location state or default to dashboard
  const from = (location.state as LocationState)?.from?.pathname || '/dashboard';

  // Check for configuration errors
  useEffect(() => {
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
    
    // Check if the Supabase URL is the placeholder or if keys aren't properly set
    if (
      !supabaseUrl || 
      !supabaseAnonKey || 
      supabaseUrl.includes('your-project-id') || 
      supabaseUrl.includes('project-id') ||
      supabaseAnonKey.includes('your_supabase_anon_key')
    ) {
      setHasConfigError(true);
    }
  }, []);

  // Check for authentication errors
  useEffect(() => {
    // Check if there was a pending auth that failed
    const authInProgress = sessionStorage.getItem('auth_in_progress');
    if (authInProgress) {
      // Clear the flag
      sessionStorage.removeItem('auth_in_progress');
      
      // We're back at the login page, which means auth likely failed
      setAuthError('Authentication failed. Please check browser settings or try phone authentication.');
      
      toast({
        title: "Authentication Failed",
        description: "Please try using phone authentication instead.",
        variant: "destructive",
      });
    }
    
    // Check URL for error parameters
    const params = new URLSearchParams(location.search);
    const error = params.get('error');
    const errorDescription = params.get('error_description');
    
    // Check if the error is likely a configuration issue (DNS_PROBE_FINISHED_NXDOMAIN)
    if (
      (error && (
        error.includes('DNS') || 
        error.includes('domain') || 
        error.includes('NXDOMAIN') || 
        error.includes('cannot be reached')
      )) ||
      (errorDescription && (
        errorDescription.includes('DNS') || 
        errorDescription.includes('domain') || 
        errorDescription.includes('NXDOMAIN') || 
        errorDescription.includes('cannot be reached')
      ))
    ) {
      setHasConfigError(true);
      console.error('Supabase DNS resolution error:', error, errorDescription);
      
      toast({
        title: "Configuration Error",
        description: "There's an issue with your Supabase project URL. Please check your configuration.",
        variant: "destructive",
      });
    } else if (error || errorDescription) {
      const errorMsg = errorDescription || error || 'Authentication error';
      setAuthError(errorMsg);
      console.error('Auth error from URL:', errorMsg);
      
      toast({
        title: "Authentication Error",
        description: errorMsg,
        variant: "destructive",
      });
    }
  }, [location.search, toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!phoneNumber || phoneNumber.length < 10) {
      toast({
        title: "Invalid Phone Number",
        description: "Please enter a valid phone number",
        variant: "destructive",
      });
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      await login(phoneNumber);
      navigate('/verify-otp', { state: { phoneNumber, isLogin: true, from } });
    } catch (error) {
      console.error('Phone login error:', error);
      toast({
        title: "Login Failed",
        description: error instanceof Error ? error.message : "Failed to send OTP. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setIsGoogleLoading(true);
    
    try {
      toast({
        title: "Google Authentication",
        description: "Redirecting to Google...",
      });
      
      await loginWithGoogle();
      // No need to navigate - Supabase will handle the redirect
    } catch (error) {
      console.error('Google login failed:', error);
      
      const errorMessage = error instanceof Error 
        ? error.message 
        : "Failed to connect to Google. Please try the phone authentication option.";
      
      setAuthError(errorMessage);
      
      toast({
        title: "Google Login Failed",
        description: errorMessage,
        variant: "destructive",
      });
      
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm p-8 border border-gray-200">
      {hasConfigError && (
        <ConfigWarning 
          title="Supabase Configuration Error"
          description="We detected an issue with your Supabase project configuration. This is likely causing the authentication to fail."
        />
      )}
      
      {authError && !hasConfigError && (
        <Alert variant="destructive" className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Authentication Error</AlertTitle>
          <AlertDescription>
            {authError}
            <div className="mt-2 text-sm">
              <p>Recommended solutions:</p>
              <ul className="list-disc pl-5 mt-1">
                <li>Use the phone authentication method below instead</li>
                <li>Try using a different browser</li>
                <li>Check if third-party cookies are enabled</li>
                <li>Disable any ad blockers or privacy extensions</li>
              </ul>
            </div>
          </AlertDescription>
        </Alert>
      )}
      
      <Button 
        variant="outline" 
        className="w-full flex items-center justify-center gap-2 mb-6"
        onClick={handleGoogleLogin}
        disabled={isGoogleLoading || hasConfigError}
      >
        {isGoogleLoading ? (
          <span className="animate-spin h-5 w-5 border-2 border-gray-500 border-t-transparent rounded-full mr-2"></span>
        ) : (
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="24px" height="24px">
            <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"/>
            <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"/>
            <path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"/>
            <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571c0.001-0.001,0.002-0.001,0.003-0.002l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z"/>
          </svg>
        )}
        {isGoogleLoading ? "Connecting..." : "Continue with Google"}
      </Button>
      
      <div className="relative mb-6">
        <Separator />
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="bg-white px-2 text-gray-500 text-sm">or</span>
        </div>
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label htmlFor="phoneNumber" className="block text-sm font-medium text-gray-700 mb-1">
            Phone Number
          </label>
          <Input
            id="phoneNumber"
            name="phoneNumber"
            type="tel"
            placeholder="Enter your phone number"
            required
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            disabled={hasConfigError}
          />
        </div>
        
        <div>
          <Button
            type="submit"
            disabled={isSubmitting || hasConfigError}
            className="w-full"
          >
            {isSubmitting ? (
              <>
                <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"></span>
                Sending OTP...
              </>
            ) : "Continue with OTP"}
          </Button>
        </div>
      </form>
      
      <div className="mt-6">
        <Link to="/forgot-password" className="text-sm font-medium text-primary hover:text-primary/80 transition-colors">
          Forgot your password?
        </Link>
      </div>
    </div>
  );
};

export default LoginForm;
