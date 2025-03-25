
import { AuthError } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

export async function loginWithPhone(phoneNumber: string) {
  const { error } = await supabase.auth.signInWithOtp({
    phone: phoneNumber,
  });
  
  if (error) throw error;

  // Store phone number temporarily for OTP verification
  sessionStorage.setItem('temp_phone', phoneNumber);
  
  return { success: true };
}

export async function verifyPhoneOTP(otp: string): Promise<boolean> {
  try {
    const phoneNumber = sessionStorage.getItem('temp_phone') || '';
    
    const { error } = await supabase.auth.verifyOtp({
      phone: phoneNumber,
      token: otp,
      type: 'sms',
    });
    
    if (error) throw error;
    
    sessionStorage.removeItem('temp_phone');
    return true;
  } catch (error) {
    console.error('OTP verification error:', error);
    return false;
  }
}
