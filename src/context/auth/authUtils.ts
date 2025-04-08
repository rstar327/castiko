import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from './types';

// Track resource exhaustion state
const resourceExhaustionState = {
  isExhausted: false,
  lastExhaustedTime: 0,
  cooldownPeriod: 30000, // 30 seconds cooldown
};

// Cache for profiles to reduce API calls
const profileCache = new Map<string, {data: UserProfile, timestamp: number}>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

export const fetchUserProfile = async (userId: string): Promise<UserProfile | null> => {
  try {
    // Check if we're in resource exhaustion cooldown
    const now = Date.now();
    if (resourceExhaustionState.isExhausted && 
        (now - resourceExhaustionState.lastExhaustedTime < resourceExhaustionState.cooldownPeriod)) {
      console.log('In resource cooldown period, using cached profile data if available');
      
      // Return from cache if available
      const cachedProfile = profileCache.get(userId);
      if (cachedProfile && (now - cachedProfile.timestamp < CACHE_TTL)) {
        return cachedProfile.data;
      }
      
      // Return minimal profile if nothing in cache
      return {
        id: userId,
        phoneNumber: '',
        email: '',
        app_metadata: {},
        user_metadata: {},
        aud: '',
        created_at: '',
        isProfilePublic: false
      };
    }
    
    // Check cache first
    const cachedProfile = profileCache.get(userId);
    if (cachedProfile && (now - cachedProfile.timestamp < CACHE_TTL)) {
      return cachedProfile.data;
    }
    
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();
      
    if (error) {
      // For resource errors, mark the exhaustion state
      if (error.code === 'PGRST429' || 
          error.message?.includes('ERR_INSUFFICIENT_RESOURCES') || 
          error.code?.includes('INSUFFICIENT_RESOURCES') || 
          error.code === 'net::ERR_INSUFFICIENT_RESOURCES' ||
          error.code?.includes('NETWORK')) {
          
        resourceExhaustionState.isExhausted = true;
        resourceExhaustionState.lastExhaustedTime = now;
        console.warn('Resource exhaustion detected in auth, cooling down for 30 seconds');
          
        // Return from cache if available
        if (cachedProfile) {
          return cachedProfile.data;
        }
      }
      
      console.error('Error fetching profile:', error);
      return null;
    }
    
    // Reset exhaustion state since we got a successful response
    resourceExhaustionState.isExhausted = false;
    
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
      
      // Update cache
      profileCache.set(userId, {
        data: profile,
        timestamp: now
      });
      
      return profile;
    }
    
    return null;
  } catch (error) {
    console.error('Error fetching user profile:', error);
    
    // Return from cache if available during errors
    const cachedProfile = profileCache.get(userId);
    if (cachedProfile) {
      return cachedProfile.data;
    }
    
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
