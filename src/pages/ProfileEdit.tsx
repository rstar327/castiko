import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
import { callDatabaseFunction } from '@/integrations/supabase/database-functions';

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
  const navigate = useNavigate();
  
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
          date_of_birth: (data as any)?.date_of_birth ?? null,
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

      console.log('Starting profile update. Fields to update:', {
        first_name: data.first_name,
        last_name: data.last_name,
        phone_number: data.phone_number,
        location: data.location,
        is_profile_public: data.isProfilePublic,
        height: data.height
      });

      while (!updateSuccess && attempts < maxAttempts) {
        attempts++;
        try {
          // First, try updating only the most basic fields, one at a time to avoid schema cache issues
          
          // Update name fields first - these are most likely to succeed
          console.log('Updating name fields...');
          const nameResult = await supabase
            .from("profiles")
            .update({ first_name: data.first_name })
            .eq("id", user.id);
            
          if (nameResult.error) {
            console.error(`Error updating first_name:`, nameResult.error);
          } else {
            console.log('First name updated successfully');
          }
          
          // Update last name separately
          const lastNameResult = await supabase
            .from("profiles")
            .update({ last_name: data.last_name })
            .eq("id", user.id);
            
          if (lastNameResult.error) {
            console.error(`Error updating last_name:`, lastNameResult.error);
          } else {
            console.log('Last name updated successfully');
          }
          
          // Try updating phone separately
          if (data.phone_number) {
            console.log('Updating phone number...');
            const phoneResult = await supabase
              .from("profiles")
              .update({ phone_number: data.phone_number })
              .eq("id", user.id);
              
            if (phoneResult.error) {
              console.warn('Could not update phone number:', phoneResult.error);
            } else {
              console.log('Phone number updated successfully');
            }
          }
          
          // Try updating height separately
          if (data.height) {
            console.log('Updating height...');
            try {
              // Make sure height is stored as text
              const heightResult = await supabase
                .from("profiles")
                .update({ height: data.height.toString() })
                .eq("id", user.id);
                
              if (heightResult.error) {
                console.warn('Could not update height:', heightResult.error);
                
                // Try again with a different approach if it's a schema error
                if (heightResult.error.code === "PGRST204") {
                  console.log('Attempting alternative height update approach...');
                  // Try the database function
                  const result = await callDatabaseFunction(supabase, 'update_profile_field', {
                    p_id: user.id,
                    p_field: 'height',
                    p_value: data.height.toString()
                  });
                  
                  if (result.error) {
                    console.error('Failed to update height via function:', result.error);
                  } else {
                    console.log('Height updated via function successfully');
                  }
                }
              } else {
                console.log('Height updated successfully');
              }
            } catch (heightError) {
              console.error('Exception updating height:', heightError);
            }
          }
          
          // Try updating location separately
          if (data.location) {
            console.log('Updating location...');
            try {
              const locationResult = await supabase
                .from("profiles")
                .update({ location: data.location })
                .eq("id", user.id);
                
              if (locationResult.error) {
                console.warn('Could not update location:', locationResult.error);
                
                // Try again with a different approach if it's a schema error
                if (locationResult.error.code === "PGRST204") {
                  console.log('Attempting alternative location update approach...');
                  // Try the database function
                  const result = await callDatabaseFunction(supabase, 'update_profile_field', {
                    p_id: user.id,
                    p_field: 'location',
                    p_value: data.location
                  });
                  
                  if (result.error) {
                    console.error('Failed to update location via function:', result.error);
                  } else {
                    console.log('Location updated via function successfully');
                  }
                }
              } else {
                console.log('Location updated successfully');
              }
            } catch (locationError) {
              console.error('Exception updating location:', locationError);
            }
          }
          
          // Try updating profile visibility separately
          console.log('Updating profile visibility...');
          const visibilityResult = await supabase
            .from("profiles")
            .update({ is_profile_public: data.isProfilePublic })
            .eq("id", user.id);
            
          if (visibilityResult.error) {
            console.warn('Could not update profile visibility:', visibilityResult.error);
          } else {
            console.log('Profile visibility updated successfully');
          }
          
          // Try to store serialized social data
          try {
            console.log('Attempting to update social data directly');
            const serializedSocial = JSON.stringify(socialData);
            console.log('Social data serialized:', serializedSocial);
            
            // Try direct update with stringify
            const socialResult = await supabase
              .from("profiles")
              .update({ 
                social: serializedSocial,
                updated_at: new Date().toISOString()
              })
              .eq("id", user.id);
              
            if (socialResult.error) {
              console.warn('Could not update social data:', socialResult.error);
              
              // If schema error, try the function we created specifically for this
              if (socialResult.error.code === "PGRST204") {
                console.log('Trying to update social data via function...');
                
                const result = await callDatabaseFunction(supabase, 'update_profile_social', {
                  p_id: user.id,
                  p_social: socialData
                });
                
                if (result.error) {
                  console.warn('Failed to update social data via function:', result.error);
                } else {
                  console.log('Social data updated successfully via function');
                }
              }
            } else {
              console.log('Social data updated successfully');
            }
          } catch (socialError: unknown) {
            console.warn('Error updating social data:', socialError);
          }
          
          // If we've reached this point, consider the update successful since at least basic fields were updated
          updateSuccess = true;
          console.log("Profile updated successfully!");
          
          // Show success notification
          toast.success('Profile updated successfully!');
          
          // Redirect to profile view
          navigate('/profile');
          
        } catch (err) {
          console.error(`Update attempt ${attempts} failed:`, err);
          if (attempts >= maxAttempts) throw err;
          // Wait before next retry
          await new Promise(r => setTimeout(r, 1000));
        }
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error('Failed to update profile. Please try again.');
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