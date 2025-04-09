import { useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { Mail, ArrowLeft, CheckCircle, LogIn } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Navbar from '@/components/landing/Navbar';

export default function SignupSuccess() {
  const location = useLocation();
  const navigate = useNavigate();
  const email = location.state?.email || '';
  
  // If this page is accessed directly without an email, redirect to signup
  useEffect(() => {
    if (!email) {
      navigate('/signup');
    }
  }, [email, navigate]);
  
  const handleTryLogin = () => {
    navigate('/login', { state: { prefillEmail: email } });
  };
  
  if (!email) {
    return null; // Will redirect in useEffect
  }
  
  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-lg shadow-sm p-8 border border-gray-200">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
          </div>
          
          <h1 className="text-2xl font-bold text-center mb-2">Check Your Email</h1>
          <p className="text-gray-600 text-center mb-6">
            We've sent a verification link to <span className="font-semibold">{email}</span>
          </p>
          
          <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 mb-6">
            <div className="flex items-start">
              <Mail className="h-5 w-5 text-blue-500 mt-0.5 mr-3 flex-shrink-0" />
              <div>
                <h3 className="text-sm font-medium text-blue-800">Important:</h3>
                <p className="text-sm text-blue-700 mt-1">
                  Please check your inbox and click the verification link to complete your registration. 
                  The email might take a few minutes to arrive. Be sure to check your spam folder if you don't see it.
                </p>
              </div>
            </div>
          </div>
          
          <div className="space-y-4">
            <Button 
              className="w-full flex items-center justify-center" 
              onClick={handleTryLogin}
            >
              <LogIn className="h-4 w-4 mr-2" />
              Try Logging In Now
            </Button>
            <Button variant="outline" className="w-full" asChild>
              <Link to="/login">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Login
              </Link>
            </Button>
          </div>
          
          <div className="mt-6 border-t pt-6">
            <h3 className="text-sm font-medium text-gray-600 mb-2">Didn't receive the email?</h3>
            <ul className="space-y-2 text-sm text-gray-500">
              <li>• Check your spam or junk folder</li>
              <li>• Make sure you've entered the correct email address</li>
              <li>• Try logging in anyway - some accounts may not require verification</li>
              <li>• <Link to="/signup" className="text-primary hover:text-primary/80 font-medium transition-colors">Sign up again</Link> with a different email</li>
            </ul>
          </div>
        </div>
      </div>
    </>
  );
} 