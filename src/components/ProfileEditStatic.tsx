import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/auth';
import { dbToProfile, DbProfile, Profile } from '@/types/profile';
import ProfileLayout from '@/components/layouts/ProfileLayout';
import { ProfileEditForm, ProfileFormData } from '@/components/forms/ProfileEditForm';

// Define the social type for type checking
type SocialData = {
  facebook?: string | null;
  instagram?: string | null;
  imdb?: string | null;
  website?: string | null;
};

export function ProfileEditPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const { data: profile, isLoading, error } = useQuery<Profile, Error>({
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

        console.log('Fetched profile data:', data);
        console.log('Date of birth from database:', (data as Record<string, unknown>).date_of_birth);
        console.log('Transformed profile data:', profileData);

        return dbToProfile(profileData);
      } catch (err) {
        console.error('Error fetching profile:', err);
        throw err;
      }
    },
    enabled: !!user?.id,
    staleTime: 60000, // Cache for 1 minute
  });
  
  // Handle profile update
  const handleProfileUpdate = async (data: ProfileFormData) => {
    if (!user?.id) return;
    
    setIsSubmitting(true);
    
    try {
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
      console.log('Date of birth being saved:', data.date_of_birth);
      
      // Prepare the social data as a JSON object
      const socialData = {
        facebook: data.social?.facebook || "",
        instagram: data.social?.instagram || "",
        imdb: data.social?.imdb || "",
        website: data.social?.website || ""
      };
      
      // Update all fields in a single request
      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          first_name: data.first_name,
          last_name: data.last_name,
          date_of_birth: data.date_of_birth || null,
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
        })
        .eq('id', user.id);

      if (updateError) {
        console.error('Failed to update profile:', updateError);
        toast.error('Failed to update profile');
        return;
      }

      // Success notification and redirect
      toast.success('Profile updated successfully!');
      
      // Invalidate queries to ensure fresh data
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      queryClient.invalidateQueries({ queryKey: ['my-profile'] });
      queryClient.invalidateQueries({ queryKey: ['profile-edit'] });
      
      // Navigate to profile view
      navigate('/profile');
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error('Failed to update profile. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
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

export default ProfileEditPage; 