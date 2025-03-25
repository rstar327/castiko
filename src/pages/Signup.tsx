import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, Check } from 'lucide-react';
import { useAuth } from '@/context/auth';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';
import AuthLoadingState from '@/components/auth/AuthLoadingState';

type LocationState = {
  from?: {
    pathname: string;
  };
};

const Signup = () => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const { login, loginWithGoogle, isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  
  const from = location.state?.from?.pathname || '/dashboard';

  // Check for authentication errors
  useEffect(() => {
    // Check if there was a pending auth that failed
    const authInProgress = sessionStorage.getItem('auth_in_progress');
    if (authInProgress) {
      // Clear the flag
      sessionStorage.removeItem('auth_in_progress');
      
      // We're back at the signup page, which means auth likely failed
      setAuthError('Authentication failed. Please try using phone authentication instead.');
      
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

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      console.log('User already authenticated, redirecting to:', from);
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, isLoading, navigate, from]);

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
    
    if (!acceptTerms) {
      toast({
        title: "Terms & Conditions Required",
        description: "Please accept the Terms and Conditions to continue",
        variant: "destructive",
      });
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      await login(phoneNumber);
      navigate('/verify-otp', { state: { phoneNumber, isLogin: false, from } });
    } catch (error) {
      console.error('Phone signup error:', error);
      toast({
        title: "Signup Failed",
        description: error instanceof Error ? error.message : "Failed to send OTP. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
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
        : "Failed to connect to Google. Please try phone authentication instead.";
      
      setAuthError(errorMessage);
      
      toast({
        title: "Google Signup Failed",
        description: errorMessage,
        variant: "destructive",
      });
      
      setIsGoogleLoading(false);
    }
  };
  
  // Show loading state while checking authentication
  if (isLoading) {
    return <AuthLoadingState />;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Link to="/" className="absolute top-8 left-8 p-2 flex items-center text-gray-600 hover:text-gray-900 transition-colors">
        <ArrowLeft className="w-5 h-5 mr-2" />
        Back to Home
      </Link>
      
      <div className="flex flex-1 items-center justify-center px-4 sm:px-6 lg:px-8">
        <div className="w-full max-w-md">
          <div className="text-center mb-10">
            <h1 className="text-3xl font-bold tracking-tight text-gray-900">Create your account</h1>
            <p className="mt-2 text-sm text-gray-600">
              Or {' '}
              <Link to="/login" className="font-medium text-primary hover:text-primary/80 transition-colors">
                sign in to existing account
              </Link>
            </p>
          </div>
          
          {authError && (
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
          
          <div className="bg-white rounded-2xl shadow-sm p-8 border border-gray-200">
            <Button 
              variant="outline" 
              className="w-full flex items-center justify-center gap-2 mb-6"
              onClick={handleGoogleSignup}
              disabled={isGoogleLoading}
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
          
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label htmlFor="phoneNumber" className="block text-sm font-medium text-gray-700 mb-1">
                  Phone Number
                </label>
                <input
                  id="phoneNumber"
                  name="phoneNumber"
                  type="tel"
                  placeholder="Enter your phone number"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                />
                <p className="mt-1 text-xs text-gray-500">We'll send you a verification code</p>
              </div>
              
              <div className="flex items-start">
                <div className="flex items-center h-5">
                  <input
                    id="terms"
                    name="terms"
                    type="checkbox"
                    checked={acceptTerms}
                    onChange={() => setAcceptTerms(!acceptTerms)}
                    className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                  />
                </div>
                <div className="ml-3 text-sm">
                  <label htmlFor="terms" className="text-gray-700">
                    I agree to the{' '}
                    <Link to="/terms" className="font-medium text-primary hover:text-primary/80 transition-colors">
                      Terms and Conditions
                    </Link>
                  </label>
                </div>
              </div>
              
              <div>
                <Button
                  type="submit"
                  disabled={isSubmitting || !acceptTerms}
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
          </div>
          
          <div className="mt-10">
            <h3 className="text-sm font-medium text-gray-500 text-center">Why join Castiko?</h3>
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
      </div>
    </div>
  );
};

export default Signup;
