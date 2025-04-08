import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import ProfileLayout from "@/components/layouts/ProfileLayout";
import { useQuery } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/auth';
import { dbToProfile, DbProfile, Profile } from '@/types/profile';
import { useToast } from '@/hooks/use-toast';
import { useFetchProfile } from '@/hooks/use-fetch-profile';
import DashboardLayout from '@/components/DashboardLayout';
import { ProfileEditForm, ProfileFormData as FormData } from '@/components/forms/ProfileEditForm';

// Define the social type for type checking
type SocialData = {
  facebook?: string | null;
  instagram?: string | null;
  imdb?: string | null;
  website?: string | null;
};

export default function ProfileEdit() {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  
  // Add a controlled loading state
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 300);
    
    return () => clearTimeout(timer);
  }, []);
  
  const { data: profile, isLoading: isProfileLoading, error } = useQuery({
    queryKey: ['profile-edit', user?.id],
    queryFn: async () => {
      if (!user?.id) {
        throw new Error('User not found');
      }
      
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();
        
        if (error) throw error;
        if (!data) throw new Error('Profile not found');
        
        // Transform database data to Profile type
        const profileData = {
          ...data,
          date_of_birth: (data as any).date_of_birth ?? null,
          social: typeof data.social === 'object' && data.social !== null ? {
            facebook: (data.social as SocialData).facebook ?? null,
            instagram: (data.social as SocialData).instagram ?? null,
            imdb: (data.social as SocialData).imdb ?? null,
            website: (data.social as SocialData).website ?? null
          } : null
        } as unknown as DbProfile;

        return dbToProfile(profileData);
      } catch (err) {
        console.error('Error fetching profile:', err);
        throw err;
      }
    },
    enabled: !!user?.id,
    staleTime: 60000, // Cache for 1 minute
  });
  
  if (isLoading || isProfileLoading) {
    return (
      <ProfileLayout activeTab="edit">
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
        </div>
      </ProfileLayout>
    );
  }
  
  if (error || !profile) {
    return (
      <ProfileLayout activeTab="edit">
        <div className="bg-white p-8 rounded-lg shadow text-center">
          <h2 className="text-xl font-semibold text-red-600 mb-4">Error Loading Profile</h2>
          <p className="text-gray-600 mb-4">
            {error instanceof Error ? error.message : 'Failed to load profile data'}
          </p>
          <button 
            onClick={() => window.location.reload()} 
            className="px-4 py-2 bg-primary text-white rounded hover:bg-primary/90"
          >
            Try Again
          </button>
        </div>
      </ProfileLayout>
    );
  }

  // Define the onSubmit handler
  const handleProfileUpdate = async (data: FormData) => {
    if (!user?.id) return;
    
    try {
      // Combine education into introduction if education field is not supported
      const combinedIntroduction = data.education ? 
        `${data.introduction}\n\nEducation & Training:\n${data.education}` : 
        data.introduction;

      // Prepare basic data that we know exists in the database schema
      const baseUpdateData = {
        first_name: data.first_name,
        last_name: data.last_name,
        phone_number: data.phone_number,
        location: data.location,
        is_profile_public: data.isProfilePublic,
        updated_at: new Date().toISOString()
      };

      // Add social data which is a JSON field
      const socialData = {
        facebook: data.social.facebook || "",
        instagram: data.social.instagram || "",
        imdb: data.social.imdb || "",
        website: data.social.website || "",
        date_of_birth: data.social.date_of_birth || "",
        education: data.education || "",
        introduction_video: data.introduction_video || "",
        introduction: combinedIntroduction
      };

      console.log('Data to be saved in ProfileEdit:', {
        ...baseUpdateData,
        social: socialData
      });

      // Attempt to update with retry logic
      let attempts = 0;
      const maxAttempts = 3;
      let updateSuccess = false;
      
      while (!updateSuccess && attempts < maxAttempts) {
        attempts++;
        try {
          // Try updating with minimal data to ensure success
          const result = await supabase
            .from("profiles")
            .update({
              ...baseUpdateData,
              social: socialData
            })
            .eq("id", user.id);
            
          if (result.error) {
            // If there's any error, log it
            console.error(`Update error on attempt ${attempts}:`, result.error);
            
            // For network errors, wait and retry
            if (result.error.code?.includes('INSUFFICIENT_RESOURCES') || 
                result.error.code?.includes('NETWORK')) {
              console.log(`Retrying update after network error... attempt ${attempts} of ${maxAttempts}`);
              // Wait before retrying (1s, 2s, then 3s)
              await new Promise(r => setTimeout(r, attempts * 1000));
              continue;
            }
            
            // For schema errors, try with even more minimal data
            if (result.error.code === 'PGRST204') {
              console.log('Schema error detected. Trying minimal update without optional fields...');
              // Retry with only the most basic fields
              const minimalResult = await supabase
                .from("profiles")
                .update({
                  first_name: data.first_name,
                  last_name: data.last_name,
                  social: socialData
                })
                .eq("id", user.id);
                
              if (minimalResult.error) {
                console.error(`Minimal update failed on attempt ${attempts}:`, minimalResult.error);
                throw minimalResult.error;
              }
            } else {
              // For other errors, throw
              throw result.error;
            }
          }
          
          // If we got here, the update was successful
          updateSuccess = true;
          console.log("Profile updated successfully!");
        } catch (err) {
          console.error(`Update attempt ${attempts} failed:`, err);
          if (attempts >= maxAttempts) throw err;
          // Wait before next retry
          await new Promise(r => setTimeout(r, 1000));
        }
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      throw error;
    }
  };

  return (
    <ProfileLayout activeTab="edit">
      <ProfileEditForm 
        profile={profile} 
        onSubmit={handleProfileUpdate} 
        isSubmitting={false}
      />
    </ProfileLayout>
  );
} 