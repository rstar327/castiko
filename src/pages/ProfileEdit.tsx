import React, { useState, useEffect } from 'react';
import { ProfileEditForm } from "@/components/profile/ProfileEditForm";
import ProfileLayout from "@/components/layouts/ProfileLayout";
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/auth';
import { dbToProfile, DbProfile } from '@/types/profile';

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
  const handleProfileUpdate = async (data: any) => {
    if (!user?.id) return;
    
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          ...data,
          updated_at: new Date().toISOString()
        })
        .eq("id", user.id);
      
      if (error) throw error;
    } catch (error) {
      console.error("Error updating profile:", error);
      throw error;
    }
  };

  return (
    <ProfileLayout activeTab="edit">
      <ProfileEditForm profile={profile} onSubmit={handleProfileUpdate} />
    </ProfileLayout>
  );
} 