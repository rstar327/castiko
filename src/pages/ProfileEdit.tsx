import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ProfileLayout from "@/components/layouts/ProfileLayout";
import { useQuery, useQueryClient } from '@tanstack/react-query';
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
  const queryClient = useQueryClient();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Add a controlled loading state
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 300);
    
    return () => clearTimeout(timer);
  }, []);
  
  const { data: profile, isLoading: isProfileLoading, error } = useQuery<Profile, Error>({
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
          date_of_birth: (data as Record<string, unknown>).date_of_birth ?? null,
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
      <ProfileLayout activeTab="edit" hideFooter={true}>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
        </div>
      </ProfileLayout>
    );
  }
  
  if (error || !profile) {
    return (
      <ProfileLayout activeTab="edit" hideFooter={true}>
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
    
    setIsSubmitting(true);
    
    try {
      // Detect if on mobile device and apply specific optimizations
      const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
      
      // For mobile devices, show toast immediately to indicate processing
      if (isMobile) {
        toast.loading('Saving profile...', { duration: 5000 });
      }
      
      // Update local cache optimistically to improve UX
      const updatedProfile = { 
        ...profile, 
        ...data,
        social: {
          ...data.social
        }
      };
      queryClient.setQueryData(['profile-edit', user.id], updatedProfile);
      queryClient.setQueryData(['profile', user.id], updatedProfile);

      console.log('Updating profile with data:', data);
      
      // Prepare the social data as a JSON object
      const socialData = {
        facebook: data.social?.facebook || "",
        instagram: data.social?.instagram || "",
        imdb: data.social?.imdb || "",
        website: data.social?.website || "",
        date_of_birth: data.social?.date_of_birth || "",
        education: data.education || "",
        introduction_video: data.introduction_video || "",
        introduction: data.introduction || "",
        additional_videos: Array.isArray(data.additional_videos)
          ? data.additional_videos
          : []
      };
      
      // Start with basic fields that are most likely to succeed
      const basicFields = {
        first_name: data.first_name,
        last_name: data.last_name,
        is_profile_public: !!data.isProfilePublic,
        whatsapp_link: data.whatsapp_link || "",
        updated_at: new Date().toISOString()
      };
      
      // Update the basic fields first
      const { error: basicError } = await supabase
        .from('profiles')
        .update(basicFields)
        .eq('id', user.id);
      
      if (basicError) {
        console.error('Failed to update basic fields:', basicError);
      } else {
        console.log('Basic fields updated successfully');
      }
      
      // For mobile devices, add a small delay between requests to avoid overwhelming the device
      if (isMobile) {
        await new Promise(resolve => setTimeout(resolve, 300));
      }
      
      // Now try to update each field individually to handle schema cache issues
      const fieldUpdates = [
        { name: 'phone_number', value: data.phone_number || null },
        { name: 'height', value: data.height?.toString() || null },
        { name: 'location', value: data.location || null },
        { name: 'screen_age_min', value: typeof data.screenAgeMin === 'number' ? data.screenAgeMin : 0 },
        { name: 'screen_age_max', value: typeof data.screenAgeMax === 'number' ? data.screenAgeMax : 0 },
        { name: 'social', value: socialData },
        { name: 'skills', value: Array.isArray(data.skills) ? data.skills : [] },
        { name: 'languages', value: Array.isArray(data.languages) ? data.languages : [] },
        { name: 'profile_image', value: data.profile_image || null },
        { name: 'photos', value: Array.isArray(data.photos) ? data.photos : [] },
        { name: 'introduction_video', value: data.introduction_video || null },
        { name: 'additional_videos', value: Array.isArray(data.additional_videos) ? data.additional_videos : [] }
      ];
      
      // Update each field individually
      let successCount = 0;
      let totalFields = fieldUpdates.length;
      
      for (const field of fieldUpdates) {
        if (field.value !== null) {
          try {
            const updateObj = { 
              [field.name]: field.value,
              updated_at: new Date().toISOString()
            };
            
            const { error: fieldError } = await supabase
              .from('profiles')
              .update(updateObj)
              .eq('id', user.id);
            
            if (fieldError) {
              console.warn(`Could not update ${field.name}:`, fieldError);
            } else {
              console.log(`${field.name} updated successfully`);
              successCount++;
            }
          } catch (err) {
            console.error(`Error updating ${field.name}:`, err);
          }
          
          // Add a small delay between updates to avoid rate limiting
          // Use a longer delay on mobile to prevent overwhelming the device
          await new Promise(resolve => setTimeout(resolve, isMobile ? 200 : 100));
        }
      }
      
      // Update education and introduction directly as separate fields
      if (data.education) {
        try {
          const { error: educationError } = await supabase
            .from('profiles')
            .update({
              education: data.education,
              updated_at: new Date().toISOString()
            })
            .eq('id', user.id);
            
          if (educationError) {
            console.warn('Could not update education:', educationError);
          } else {
            console.log('Education field updated successfully');
            successCount++;
          }
        } catch (err) {
          console.error('Error updating education field:', err);
        }
      }
      
      if (data.introduction) {
        try {
          const { error: introError } = await supabase
            .from('profiles')
            .update({
              introduction: data.introduction,
              updated_at: new Date().toISOString()
            })
            .eq('id', user.id);
            
          if (introError) {
            console.warn('Could not update introduction:', introError);
          } else {
            console.log('Introduction field updated successfully');
            successCount++;
          }
        } catch (err) {
          console.error('Error updating introduction field:', err);
        }
      }
      
      // Try to update all fields in a single request as a fallback
      // This is especially important if individual updates failed
      if (successCount < totalFields) {
        try {
          const allFields = {
            first_name: data.first_name,
            last_name: data.last_name,
            phone_number: data.phone_number || null,
            height: data.height?.toString() || null,
            location: data.location || null,
            screen_age_min: typeof data.screenAgeMin === 'number' ? data.screenAgeMin : 0,
            screen_age_max: typeof data.screenAgeMax === 'number' ? data.screenAgeMax : 0,
            skills: Array.isArray(data.skills) ? data.skills : [],
            languages: Array.isArray(data.languages) ? data.languages : [],
            profile_image: data.profile_image || null,
            photos: Array.isArray(data.photos) ? data.photos : [],
            social: socialData,
            education: data.education || null,
            introduction: data.introduction || null,
            is_profile_public: !!data.isProfilePublic,
            whatsapp_link: data.whatsapp_link || "",
            introduction_video: data.introduction_video || null,
            additional_videos: Array.isArray(data.additional_videos) ? data.additional_videos : [],
            updated_at: new Date().toISOString()
          };
          
          const { error: allFieldsError } = await supabase
            .from('profiles')
            .update(allFields)
            .eq('id', user.id);
          
          if (allFieldsError) {
            console.warn('Could not update all fields together:', allFieldsError);
          } else {
            console.log('All fields updated successfully together');
          }
        } catch (err) {
          console.error('Error updating all fields together:', err);
        }
      }

      // Success notification and redirect
      toast.success('Profile updated successfully!');
      
      // Invalidate queries to ensure fresh data
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      queryClient.invalidateQueries({ queryKey: ['my-profile'] });
      queryClient.invalidateQueries({ queryKey: ['profile-edit'] });
      
      // For mobile devices, add a small delay before navigation to ensure toast is visible
      if (isMobile) {
        await new Promise(resolve => setTimeout(resolve, 800));
      }
      
      // Navigate to profile view
      navigate('/profile');
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error('Failed to update profile. Please try again.');
      
      // On mobile, scroll to top to ensure error message is visible
      if (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) {
        window.scrollTo(0, 0);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ProfileLayout activeTab="edit" hideFooter={true}>
      <div className="pb-0 px-0 mx-auto max-w-4xl">
        <ProfileEditForm 
          profile={profile} 
          onSubmit={handleProfileUpdate} 
          isSubmitting={isSubmitting}
        />
      </div>
    </ProfileLayout>
  );
} 