import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '@/context/auth';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { AlertCircle, Mail, Lock, Check } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import ConfigWarning from '@/components/ui/config-warning';
import { supabase } from '@/integrations/supabase/client';

type LocationState = {
  from?: {
    pathname: string;
  };
};

// Create schema for signup form
const signupSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  confirmPassword: z.string(),
  acceptTerms: z.boolean().refine(val => val === true, {
    message: "You must accept the terms and conditions"
  })
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type SignupFormValues = z.infer<typeof signupSchema>;

const SignupForm = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [hasConfigError, setHasConfigError] = useState<boolean>(false);
  const { loginWithGoogle, signUpWithEmail, loginWithEmail } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  
  // Get the intended destination from location state or default to dashboard
  const from = (location.state as LocationState)?.from?.pathname || '/dashboard';

  const form = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
      acceptTerms: false,
    },
  });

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
      
      // We're back at the signup page, which means auth likely failed
      setAuthError('Authentication failed. Please try using email authentication instead.');
      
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

  const onSubmit = async (data: SignupFormValues) => {
    setAuthError(null);
    setIsSubmitting(true);
    
    try {
      console.log('Starting signup process for:', data.email);
      
      // First, directly sign up with the email and password
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          data: {
            email_confirmed: false,
          }
        }
      });
      
      if (signUpError) {
        console.error('Signup error:', signUpError);
        
        if (signUpError.message?.includes('already registered')) {
          toast({
            title: "Account exists",
            description: "This email is already registered. Trying to sign in...",
          });
          
          // Try to login with the provided credentials
          const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
            email: data.email,
            password: data.password,
          });
          
          if (signInError) {
            throw new Error('This email is already registered. Please use login instead.');
          }
          
          if (signInData.session) {
            console.log('Login successful after registration attempt:', !!signInData.session);
            toast({
              title: "Login Successful",
              description: "You have been logged in successfully.",
            });
            navigate('/dashboard');
            return;
          }
        }
        
        throw signUpError;
      }
      
      console.log('Signup result:', signUpData);
      
      // If signup was successful but we need to verify email
      if (signUpData.user && !signUpData.session) {
        console.log('Account created without session, attempting automatic login...');
        
        // Try to automatically log in the user
        const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
          email: data.email,
          password: data.password,
        });
        
        if (!signInError && signInData.session) {
          console.log('Auto-login successful after signup');
          toast({
            title: "Account Created",
            description: "Your account has been created and you've been signed in!",
          });
          
          // Store session backup
          try {
            localStorage.setItem('supabase_auth_token', JSON.stringify(signInData.session));
          } catch (e) {
            console.warn('Could not store session in localStorage:', e);
          }
          
          navigate('/dashboard');
          return;
        } else {
          console.log('Auto-login failed, showing verification page');
          // If we couldn't log in automatically, show the verification page
          toast({
            title: "Account Created",
            description: "Please check your email to verify your account.",
          });
          navigate('/signup-success', { state: { email: data.email } });
          return;
        }
      }
      
      // If we got a session immediately (rare but possible)
      if (signUpData.session) {
        console.log('Signup successful with immediate session');
        
        // Store session backup
        try {
          localStorage.setItem('supabase_auth_token', JSON.stringify(signUpData.session));
        } catch (e) {
          console.warn('Could not store session in localStorage:', e);
        }
        
        toast({
          title: "Account Created",
          description: "Your account has been created successfully!",
        });
        
        navigate('/dashboard');
        return;
      }
      
      // Fallback - should not reach here, but just in case
      console.log('Unexpected signup flow, redirecting to login');
      toast({
        title: "Account Created",
        description: "Please login with your new account.",
      });
      navigate('/login', { state: { prefillEmail: data.email } });
      
    } catch (error) {
      console.error('Email signup failed:', error);
      
      const errorMessage = error instanceof Error 
        ? error.message 
        : "Failed to sign up with email. Please try again.";
      
      setAuthError(errorMessage);
      
      toast({
        title: "Signup Failed",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  // Helper function to attempt immediate login after signup
  const handleDirectLogin = async (email: string, password: string): Promise<boolean> => {
    try {
      console.log('Attempting direct login for:', email);
      
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      
      if (error) {
        console.log('Direct login failed:', error.message);
        return false;
      }
      
      if (data.session) {
        console.log('Direct login successful, session obtained');
        
        // Store the session in localStorage as a backup
        try {
          localStorage.setItem('supabase_auth_token', JSON.stringify(data.session));
        } catch (e) {
          console.warn('Could not store session in localStorage', e);
        }
        
        toast({
          title: "Account Created",
          description: "Your account has been created and you've been signed in!",
        });
        
        navigate('/dashboard');
        return true;
      }
      
      return false;
    } catch (error) {
      console.log('Error during direct login attempt:', error);
      return false;
    }
  };

  const handleGoogleSignup = async () => {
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
      console.error('Google signup failed:', error);
      
      const errorMessage = error instanceof Error 
        ? error.message 
        : "Failed to connect to Google. Please try email authentication instead.";
      
      setAuthError(errorMessage);
      
      toast({
        title: "Google Signup Failed",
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
          description="We detected an issue with your Supabase project configuration. Please check your environment variables."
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
                <li>Use email authentication instead</li>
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
        onClick={handleGoogleSignup}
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
        {isGoogleLoading ? "Connecting..." : "Sign up with Google"}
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
                <FormLabel>Email Address</FormLabel>
                <FormControl>
                  <div className="relative">
                    <Mail className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
                    <Input 
                      placeholder="Enter your email" 
                      type="email"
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
                <FormLabel>Password</FormLabel>
                <FormControl>
                  <div className="relative">
                    <Lock className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
                    <Input 
                      placeholder="Create a password" 
                      type="password"
                      className="pl-10"
                      disabled={isSubmitting || hasConfigError}
                      autoComplete="new-password"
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
            name="confirmPassword"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Confirm Password</FormLabel>
                <FormControl>
                  <div className="relative">
                    <Lock className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
                    <Input 
                      placeholder="Confirm your password" 
                      type="password"
                      className="pl-10"
                      disabled={isSubmitting || hasConfigError}
                      autoComplete="new-password"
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
            name="acceptTerms"
            render={({ field }) => (
              <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    disabled={isSubmitting || hasConfigError}
                  />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel className="text-sm font-medium leading-none cursor-pointer">
                    I agree to the{' '}
                    <Link to="/terms" className="text-primary hover:text-primary/80 transition-colors">
                      Terms of Service
                    </Link>{' '}
                    and{' '}
                    <Link to="/privacy" className="text-primary hover:text-primary/80 transition-colors">
                      Privacy Policy
                    </Link>
                  </FormLabel>
                  <FormMessage />
                </div>
              </FormItem>
            )}
          />
          
          <Button
            type="submit"
            className="w-full"
            disabled={isSubmitting || hasConfigError}
          >
            {isSubmitting ? (
              <>
                <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"></span>
                Creating account...
              </>
            ) : "Create Account"}
          </Button>
        </form>
      </Form>
      
      <div className="mt-6 text-center text-sm text-gray-500">
        <p>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-primary hover:text-primary/80 transition-colors">
            Sign in
          </Link>
        </p>
      </div>
      
      <div className="mt-10">
        <h3 className="text-sm font-medium text-gray-500 text-center">Why join ActorSpotlight?</h3>
        <ul className="mt-4 space-y-3">
          <li className="flex items-start">
            <div className="flex-shrink-0">
              <Check className="h-5 w-5 text-green-500" />
            </div>
            <p className="ml-3 text-sm text-gray-600">Create a professional acting portfolio in minutes</p>
          </li>
          <li className="flex items-start">
            <div className="flex-shrink-0">
              <Check className="h-5 w-5 text-green-500" />
            </div>
            <p className="ml-3 text-sm text-gray-600">Share your work with casting directors effortlessly</p>
          </li>
          <li className="flex items-start">
            <div className="flex-shrink-0">
              <Check className="h-5 w-5 text-green-500" />
            </div>
            <p className="ml-3 text-sm text-gray-600">See exactly who's viewing your profile in real-time</p>
          </li>
        </ul>
      </div>
    </div>
  );
};

export default SignupForm; 