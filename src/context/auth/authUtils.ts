import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from './types';

export const fetchUserProfile = async (userId: string): Promise<UserProfile | null> => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();
      
    if (error) {
      console.error('Error fetching profile:', error);
      return null;
    }
    
    if (data) {
      const profile: UserProfile = {
        id: data.id,
        phoneNumber: data.phone_number || '',
        email: '',
        app_metadata: {},
        user_metadata: {},
        aud: '',
        created_at: '',
        isProfilePublic: data.is_profile_public || false
      };
      
      return profile;
    }
    
    return null;
  } catch (error) {
    console.error('Error fetching user profile:', error);
    return null;
  }
};

export const updateUserProfile = async (userId: string, data: Partial<UserProfile>) => {
  const { error } = await supabase
    .from('profiles')
    .update({
      phone_number: data.phoneNumber,
      is_profile_public: data.isProfilePublic,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId);
    
  if (error) throw error;
  
  return { success: true };
};
