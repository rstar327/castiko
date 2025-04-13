import { useQuery, useQueryClient, UseQueryOptions } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Profile, DbProfile, dbToProfile } from '@/types/profile';

type SocialData = {
  facebook?: string | null;
  instagram?: string | null;
  imdb?: string | null;
  website?: string | null;
  introduction_video?: string | null;
  date_of_birth?: string | null;
};

// Global state to track resource exhaustion
const resourceExhaustionState = {
  isExhausted: false,
  lastExhaustedTime: 0,
  cooldownPeriod: 30000, // 30 seconds cooldown
};

/**
 * Custom hook for optimized profile fetching with better error handling
 * and resource management
 */
export function useFetchProfile(userId: string | undefined, options?: Partial<UseQueryOptions<Profile, Error>>) {
  const queryClient = useQueryClient();
  const [localProfile, setLocalProfile] = useState<Profile | null>(null);
  
  // Check for cached profile on mount
  useEffect(() => {
    if (!userId) return;
    
    // Get profile from cache if available
    const cachedProfile = queryClient.getQueryData<Profile>(['profile', userId]);
    if (cachedProfile) {
      setLocalProfile(cachedProfile);
    }
  }, [userId, queryClient]);
  
  // Query with optimizations
  const query = useQuery<Profile, Error>({
    queryKey: ['profile', userId],
    queryFn: async () => {
      if (!userId) throw new Error("User ID is required");
      
      try {
        // First check cache
        const cachedData = queryClient.getQueryData<Profile>(['profile', userId]);
        if (cachedData) return cachedData;
        
        // Check if we're in resource exhaustion cooldown
        const now = Date.now();
        if (resourceExhaustionState.isExhausted && 
            (now - resourceExhaustionState.lastExhaustedTime < resourceExhaustionState.cooldownPeriod)) {
          console.log('🔄 In resource cooldown period, using cached data if available');
          // If we have local profile data, use it during cooldown
          if (localProfile) return localProfile;
          throw new Error("Resource limit reached. Please try again later.");
        }
        
        // Fetch from Supabase with max retry of 2 times
        let retries = 0;
        const MAX_RETRIES = 2;
        
        while (retries < MAX_RETRIES) {
          try {
            const { data, error } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', userId)
              .single();
              
            if (error) {
              // For resource errors, mark the exhaustion state
              if (error.code === 'PGRST429' || 
                  error.message?.includes('ERR_INSUFFICIENT_RESOURCES') || 
                  error.code?.includes('INSUFFICIENT_RESOURCES') || 
                  error.code === 'net::ERR_INSUFFICIENT_RESOURCES' ||
                  error.code?.includes('NETWORK')) {
                
                resourceExhaustionState.isExhausted = true;
                resourceExhaustionState.lastExhaustedTime = now;
                
                console.warn('⚠️ Resource exhaustion detected, cooling down for 30 seconds');
                
                // If we have local profile data, use it during resource exhaustion
                if (localProfile) return localProfile;
                
                throw new Error("Resource limit reached. Please try again later.");
              }
              throw error;
            }
            
            if (!data) throw new Error("Profile not found");
            
            // Reset exhaustion state since we got a successful response
            resourceExhaustionState.isExhausted = false;
            
            // Transform database data to Profile type
            const profileData = {
              ...data,
              date_of_birth: (data as any).date_of_birth ?? null,
              introduction_video: (data as any).introduction_video ?? null,
              social: typeof data.social === 'object' && data.social !== null ? {
                facebook: (data.social as SocialData).facebook ?? '',
                instagram: (data.social as SocialData).instagram ?? '',
                imdb: (data.social as SocialData).imdb ?? '',
                website: (data.social as SocialData).website ?? '',
                introduction_video: (data.social as SocialData).introduction_video ?? '',
                date_of_birth: (data.social as SocialData).date_of_birth ?? (data as any).date_of_birth ?? '',
              } : {
                facebook: '',
                instagram: '',
                imdb: '',
                website: '',
                date_of_birth: (data as any).date_of_birth ?? '',
                introduction_video: ''
              }
            } as unknown as DbProfile;
            
            // Ensure date_of_birth is consistently set from both sources
            const profile = dbToProfile(profileData);
            
            // Double-check the date_of_birth is properly set
            if ((data as any).date_of_birth && (!profile.date_of_birth || profile.date_of_birth === '')) {
              profile.date_of_birth = (data as any).date_of_birth;
              if (profile.social) {
                profile.social.date_of_birth = (data as any).date_of_birth;
              }
            }
            
            console.log('Profile loaded with date_of_birth:', profile.date_of_birth);
            setLocalProfile(profile);
            return profile;
          } catch (err: any) {
            // Don't retry resource exhaustion errors
            if (err.message?.includes('Resource limit reached') || 
                err.code?.includes('INSUFFICIENT_RESOURCES') ||
                err.code === 'net::ERR_INSUFFICIENT_RESOURCES') {
              console.warn('⚠️ Resource error - not retrying:', err);
              throw err;
            }
            
            retries++;
            if (retries >= MAX_RETRIES) throw err;
            
            // Longer wait between retries (2s, then 5s)
            const waitTime = retries === 1 ? 2000 : 5000;
            console.log(`⏱️ Retry attempt ${retries}/${MAX_RETRIES}, waiting ${waitTime}ms`);
            await new Promise(r => setTimeout(r, waitTime));
          }
        }
        
        throw new Error("Failed to fetch profile after multiple attempts");
      } catch (err) {
        console.error('Error fetching profile:', err);
        throw err;
      }
    },
    enabled: !!userId && !resourceExhaustionState.isExhausted,
    staleTime: 300000, // Cache for 5 minutes
    gcTime: 600000, // Keep in cache for 10 minutes
    retry: false, // We handle retries manually
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    refetchOnReconnect: false,
    ...options
  });
  
  // Combine data sources - prefer query data but fallback to local state during loading
  return {
    ...query,
    data: query.data || localProfile,
    isLoading: query.isLoading && !localProfile,
  };
} 