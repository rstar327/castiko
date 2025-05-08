#!/bin/bash

# Fix script for Vite and React profile edit page issues
echo "🔧 Fixing ProfileEdit page and Vite dependency issues..."

# Kill any running Vite processes
echo "Stopping development servers..."
pkill -f vite || true

# Clear Vite cache
echo "Cleaning Vite cache..."
rm -rf node_modules/.vite

# Touch the ProfileEdit file to update its timestamp
echo "Updating ProfileEdit.tsx timestamp..."
touch src/pages/ProfileEdit.tsx

# Fix React components with tree-shaking issues
echo "Creating optimized import version..."
cat > src/pages/ProfileEditFixed.tsx << 'EOL'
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

export default function ProfileEdit() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uiReady, setUiReady] = useState(false);
  
  // Control UI rendering to avoid flash of loading state
  useEffect(() => {
    const timer = setTimeout(() => {
      setUiReady(true);
    }, 300);
    
    return () => clearTimeout(timer);
  }, []);
  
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

        return dbToProfile(profileData);
      } catch (err) {
        console.error('Error fetching profile:', err);
        throw err;
      }
    },
    enabled: !!user?.id,
    staleTime: 60000, // Cache for 1 minute
  });
  
  const isPageLoading = isLoading || !uiReady;
  
  // Handle profile update
  const handleProfileUpdate = async (data: ProfileFormData) => {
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
      
      // Update all fields in a single request first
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
      
      const { error: updateError } = await supabase
        .from('profiles')
        .update(allFields)
        .eq('id', user.id);

      if (updateError) {
        console.error('Failed to update profile in one request:', updateError);
        
        // If main update fails, try updating basic fields first
        const basicFields = {
          first_name: data.first_name,
          last_name: data.last_name,
          is_profile_public: !!data.isProfilePublic,
          updated_at: new Date().toISOString()
        };
        
        const { error: basicError } = await supabase
          .from('profiles')
          .update(basicFields)
          .eq('id', user.id);
          
        if (basicError) {
          console.error('Failed to update basic fields:', basicError);
        }
        
        // Then update each field individually
        for (const field of Object.keys(allFields)) {
          if (field !== 'id' && field !== 'updated_at') {
            const fieldValue = allFields[field];
            if (fieldValue !== undefined) {
              try {
                await supabase
                  .from('profiles')
                  .update({ [field]: fieldValue })
                  .eq('id', user.id);
                  
                // Small delay to avoid rate limiting
                await new Promise(r => setTimeout(r, 100));
              } catch (err) {
                console.error(`Error updating ${field}:`, err);
              }
            }
          }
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

  if (isPageLoading) {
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
EOL

# Copy optimized file over the original
echo "Backing up original ProfileEdit.tsx..."
cp src/pages/ProfileEdit.tsx src/pages/ProfileEdit.tsx.backup
echo "Updating ProfileEdit.tsx with optimized version..."
cp src/pages/ProfileEditFixed.tsx src/pages/ProfileEdit.tsx
rm src/pages/ProfileEditFixed.tsx

# Update vite.config.ts to optimize dependencies
echo "Updating Vite configuration..."
if ! grep -q "optimizeDeps:" vite.config.ts; then
  # If optimizeDeps is not already in the config, add it
  sed -i.bak '/plugins:/i \
  optimizeDeps: {\
    esbuildOptions: {\
      target: "es2020",\
    },\
    exclude: [],\
  },\
  ' vite.config.ts
fi

echo "✨ Fix complete! Now restart your development server with:"
echo "npm run dev -- --force"
echo "🔍 If the issue persists, try clearing your browser cache or using incognito mode." 