/**
 * Utility to help with date_of_birth field issues
 */

import { supabase } from '@/integrations/supabase/client';

/**
 * Force update the date_of_birth field directly in the database
 * Use this as a last resort if normal updates are not working
 */
export async function forceUpdateDateOfBirth(userId: string, dateOfBirth: string | null) {
  console.log('Force updating date_of_birth for user:', userId, 'to value:', dateOfBirth);
  
  if (!userId) {
    console.error('No user ID provided for date_of_birth update');
    return { error: 'No user ID provided' };
  }
  
  try {
    // First try - direct field update
    const { error: directError } = await supabase
      .from('profiles')
      .update({ 
        date_of_birth: dateOfBirth,
        updated_at: new Date().toISOString()
      })
      .eq('id', userId);
      
    if (directError) {
      console.warn('Direct update failed:', directError);
      
      // Try updating through a raw SQL query as fallback
      const { error: sqlError } = await supabase.rpc('update_date_of_birth', {
        user_id: userId,
        dob: dateOfBirth
      });
      
      if (sqlError) {
        console.error('SQL update failed:', sqlError);
        return { error: sqlError };
      }
      
      console.log('Date of birth updated via SQL function');
      return { success: true, method: 'sql' };
    }
    
    console.log('Date of birth updated via direct field update');
    return { success: true, method: 'direct' };
  } catch (err) {
    console.error('Error in force update:', err);
    return { error: err };
  }
}

/**
 * Check if date_of_birth is correctly saved and synchronized
 */
export async function validateDateOfBirth(userId: string): Promise<{
  status: 'ok' | 'error';
  directField: string | null;
  socialField: string | null;
  synchronized: boolean;
  message: string;
}> {
  if (!userId) {
    return {
      status: 'error',
      directField: null,
      socialField: null,
      synchronized: false,
      message: 'No user ID provided'
    };
  }
  
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('date_of_birth, social')
      .eq('id', userId)
      .single();
      
    if (error) {
      console.error('Validation error:', error);
      return {
        status: 'error',
        directField: null,
        socialField: null,
        synchronized: false,
        message: error.message
      };
    }
    
    if (!data) {
      return {
        status: 'error',
        directField: null,
        socialField: null,
        synchronized: false,
        message: 'No profile data found'
      };
    }
    
    // Type assertion to handle the Supabase response properly
    const profileData = data as { date_of_birth?: string | null; social?: any };
    const directDob = profileData.date_of_birth || null;
    const socialDob = profileData.social?.date_of_birth || null;
    const isSynchronized = directDob === socialDob;
    
    return {
      status: 'ok',
      directField: directDob,
      socialField: socialDob,
      synchronized: isSynchronized,
      message: isSynchronized 
        ? 'Date of birth fields are synchronized' 
        : 'Date of birth fields are not synchronized'
    };
  } catch (err) {
    return {
      status: 'error',
      directField: null,
      socialField: null,
      synchronized: false,
      message: err instanceof Error ? err.message : 'Unknown error'
    };
  }
}
