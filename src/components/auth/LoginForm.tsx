import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '@/context/auth';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { AlertCircle, Mail, Lock, ArrowRight } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import ConfigWarning from '@/components/ui/config-warning';
import { supabase } from '@/integrations/supabase/client';
import ForgotPasswordLink from '@/components/ui/ForgotPasswordLink';

type LocationState = {
  from?: {
    pathname: string;
  };
  prefillEmail?: string;
};

// Create schema for login form
const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Please enter your password'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const LoginForm = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [hasConfigError, setHasConfigError] = useState<boolean>(false);
  const { loginWithEmail, loginWithGoogle } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  
  // Get the intended destination from location state or default to my-profile
  const from = (location.state as LocationState)?.from?.pathname || '/my-profile';
  const prefillEmail = (location.state as LocationState)?.prefillEmail || '';

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: prefillEmail,
      password: '',
    },
  });

  // Clear old auth error flags when component mounts
  useEffect(() => {
    const authRedirectTimestamp = sessionStorage.getItem('auth_redirect_timestamp');
    
    // If timestamp exists and it's older than 2 minutes, clear the flag
    if (authRedirectTimestamp) {
      const timestamp = parseInt(authRedirectTimestamp, 10);
      const now = Date.now();
      
      if (now - timestamp > 2 * 60 * 1000) { // 2 minutes
        sessionStorage.removeItem('auth_in_progress');
        sessionStorage.removeItem('auth_redirect_timestamp');
      }
    }
  }, []);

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
      sessionStorage.removeItem('auth_redirect_timestamp');
      
      // We're back at the login page, which means auth likely failed
      setAuthError('Authentication failed. Please check browser settings or try email authentication.');
      
      toast({
        title: "Authentication Failed",
        description: "Please try using email authentication instead.",
        variant: "destructive",
      });
    }
    
    // Check URL for error parameters
    const params = new URLSearchParams(location.search);
    const error = params.get('error');
    const errorDescription = params.get('error_description');
    
    if (error || errorDescription) {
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

  const onSubmit = async (data: LoginFormValues) => {
    setIsSubmitting(true);
    setAuthError(null);
    
    try {
      console.log('Starting login process for:', data.email);
      
      // Clear any auth in progress flags
      sessionStorage.removeItem('auth_in_progress');
      sessionStorage.removeItem('auth_redirect_timestamp');
      
      // Attempt direct login with Supabase client for more immediate feedback
      const { data: authData, error } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password,
      });
      
      if (error) {
        console.error('Login error:', error);
        
        // Handle "User already registered" error - this means they need to verify email
        if (error.message?.includes('Email not confirmed')) {
          toast({
            title: "Email Not Verified",
            description: "Please check your email to verify your account or try the 'Try Logging In' option from your verification page.",
            variant: "destructive",
          });
          navigate('/signup-success', { state: { email: data.email } });
          return;
        }
        
        // Specific handling for common error codes
        if (error.message?.includes('Invalid login credentials')) {
          throw new Error('Invalid email or password. Please check your credentials and try again.');
        }
        
        throw error;
      }
      
      console.log('Login successful, session obtained:', {
        hasSession: !!authData.session,
        userId: authData.session?.user?.id
      });
      
      // If we have session data, store it and navigate to my-profile
      if (authData.session) {
        // Store the session in localStorage as a backup
        try {
          localStorage.setItem('supabase_auth_token', JSON.stringify(authData.session));
          console.log('Session stored in localStorage');
        } catch (e) {
          console.warn('Could not store session in localStorage', e);
        }
        
        // Do a final session check to verify everything is working correctly
        const finalCheck = await supabase.auth.getSession();
        if (!finalCheck.data.session) {
          console.warn('Session validation failed after successful login');
          throw new Error('Session validation failed. Please try again.');
        }
        
        toast({
          title: "Login Successful",
          description: "You have been logged in successfully.",
        });
        
        console.log('Redirecting to my-profile after successful login');
        navigate(from);
      } else {
        console.warn('No session data returned from login');
        throw new Error('Login failed. Please try again.');
      }
    } catch (error) {
      console.error('Login error:', error);
      
      const errorMessage = error instanceof Error 
        ? error.message 
        : "Login failed. Please check your credentials and try again.";
      
      setAuthError(errorMessage);
      
      toast({
        title: "Login Failed",
        description: errorMessage,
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
      console.log('Starting Google login process');
      
      // Clear any previous auth flags
      sessionStorage.removeItem('auth_in_progress');
      sessionStorage.removeItem('auth_redirect_timestamp');
      
      toast({
        title: "Google Authentication",
        description: "Redirecting to Google...",
      });
      
      // Google login will redirect to the OAuth provider
      await loginWithGoogle();
      
      // Set a flag so we know where the user is coming from
      sessionStorage.setItem('google_auth_attempted', 'true');
      
      // The following code will not run as the page will redirect
      // but we keep it here as a fallback
      console.log('Waiting for redirect to Google auth...');
    } catch (error) {
      console.error('Google login failed:', error);
      
      const errorMessage = error instanceof Error 
        ? error.message 
        : "Failed to connect to Google. Please try the email authentication option.";
      
      setAuthError(errorMessage);
      
      toast({
        title: "Google Login Failed",
        description: errorMessage,
        variant: "destructive",
      });
      
      setIsGoogleLoading(false);
    }
  };

  const handleForgotPasswordClick = (e: React.MouseEvent) => {
    e.preventDefault();
    console.log('Navigating to forgot password page...');
    navigate('/forgot-password');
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
      
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <div className="relative">
                    <Mail className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
                    <Input 
                      placeholder="Enter your email" 
                      className="pl-10"
                      disabled={isSubmitting || hasConfigError}
                      autoComplete="email"
                      {...field}
                    />
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center justify-between">
                  <FormLabel>Password</FormLabel>
                  <a
                    href="src/pages/ForgotPassword.tsx"
                    onClick={handleForgotPasswordClick}
                    className="text-xs text-primary hover:text-primary/80 transition-colors"
                  >
                    Forgot password?
                  </a>
                </div>
                <FormControl>
                  <div className="relative">
                    <Lock className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
                    <Input 
                      type="password" 
                      placeholder="Enter your password" 
                      className="pl-10"
                      disabled={isSubmitting || hasConfigError}
                      autoComplete="current-password"
                      {...field}
                    />
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <Button
            type="submit"
            disabled={isSubmitting || hasConfigError}
            className="w-full"
          >
            {isSubmitting ? (
              <>
                <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"></span>
                Signing in...
              </>
            ) : "Sign in"}
          </Button>
        </form>
      </Form>
      
      <div className="mt-8 border-t pt-6">
        <div className="text-center mb-4">
          <p className="text-gray-700 font-medium">New to Castiko?</p>
        </div>
        <Button 
          variant="outline" 
          className="w-full flex items-center justify-center" 
          onClick={() => navigate('/signup')}
        >
          Create an account
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
        <p className="text-xs text-gray-500 text-center mt-3">
          Join our community of actors and creators
        </p>
      </div>
    </div>
  );
};

export default LoginForm;
