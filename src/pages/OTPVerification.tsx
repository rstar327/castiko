
import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '@/context/auth';
import { useToast } from '@/hooks/use-toast';

interface LocationState {
  phoneNumber: string;
  isLogin: boolean;
}

const OTPVerification = () => {
  const [otp, setOtp] = useState('');
  const [timeLeft, setTimeLeft] = useState(60);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [canResend, setCanResend] = useState(false);
  
  const location = useLocation();
  const navigate = useNavigate();
  const { verifyOTP, login } = useAuth();
  const { toast } = useToast();
  
  const state = location.state as LocationState;
  const phoneNumber = state?.phoneNumber || '';
  const isLogin = state?.isLogin || false;
  
  useEffect(() => {
    if (!phoneNumber) {
      navigate('/login');
      return;
    }
    
    const timer = setInterval(() => {
      setTimeLeft((prevTime) => {
        if (prevTime <= 1) {
          clearInterval(timer);
          setCanResend(true);
          return 0;
        }
        return prevTime - 1;
      });
    }, 1000);
    
    return () => clearInterval(timer);
  }, [phoneNumber, navigate]);
  
  const handleResendOTP = async () => {
    setCanResend(false);
    setTimeLeft(60);
    
    try {
      await login(phoneNumber);
      toast({
        title: "OTP Sent",
        description: "A new OTP has been sent to your phone number.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to resend OTP. Please try again.",
        variant: "destructive",
      });
      setCanResend(true);
    }
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!otp || otp.length < 6) {
      toast({
        title: "Invalid OTP",
        description: "Please enter a valid 6-digit OTP",
        variant: "destructive",
      });
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      const success = await verifyOTP(otp);
      
      if (success) {
        toast({
          title: isLogin ? "Welcome back!" : "Account created successfully!",
          description: "You are now signed in.",
        });
        navigate('/dashboard');
      } else {
        toast({
          title: "Invalid OTP",
          description: "The OTP you entered is incorrect. Please try again.",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Verification Failed",
        description: "There was a problem verifying your OTP. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Link to={isLogin ? "/login" : "/signup"} className="absolute top-8 left-8 p-2 flex items-center text-gray-600 hover:text-gray-900 transition-colors">
        <ArrowLeft className="w-5 h-5 mr-2" />
        Back
      </Link>
      
      <div className="flex flex-1 items-center justify-center px-4 sm:px-6 lg:px-8">
        <div className="w-full max-w-md">
          <div className="text-center mb-10">
            <h1 className="text-3xl font-bold tracking-tight text-gray-900">Verify your phone</h1>
            <p className="mt-2 text-sm text-gray-600">
              We've sent a 6-digit code to <span className="font-medium">{phoneNumber}</span>
            </p>
          </div>
          
          <div className="bg-white rounded-2xl shadow-sm p-8 border border-gray-200">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label htmlFor="otp" className="block text-sm font-medium text-gray-700 mb-1">
                  Verification Code
                </label>
                <input
                  id="otp"
                  name="otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Enter 6-digit code"
                  required
                  className="input-field text-center text-2xl tracking-widest"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                />
              </div>
              
              <div>
                <button
                  type="submit"
                  disabled={isSubmitting || otp.length < 6}
                  className="w-full button-primary disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? "Verifying..." : "Verify & Continue"}
                </button>
              </div>
            </form>
            
            <div className="mt-6 text-center">
              {canResend ? (
                <button 
                  onClick={handleResendOTP}
                  className="text-sm font-medium text-primary hover:text-primary/80 transition-colors"
                >
                  Resend OTP
                </button>
              ) : (
                <p className="text-sm text-gray-500">
                  Resend OTP in <span className="font-medium">{timeLeft}s</span>
                </p>
              )}
            </div>
          </div>
          
          <p className="mt-6 text-center text-sm text-gray-500">
            Having trouble? For the demo, use code: <span className="font-medium">123456</span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default OTPVerification;
