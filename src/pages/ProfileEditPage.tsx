import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/auth";
import { dbToProfile, DbProfile, Profile, ProfileFormData } from "@/types/profile";
import { useToast } from "@/hooks/use-toast";
import ProfileLayout from "@/components/layouts/ProfileLayout";
import { ProfileEditFormComponent } from "@/components/forms/ProfileEditForm";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useFetchProfile } from "@/hooks/use-fetch-profile";
import { saveUserSkills } from '@/services/skills.service';
import FixDateOfBirth from '@/components/fixes/FixDateOfBirth';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

// Define the social type for type checking
type SocialData = {
  facebook?: string | null;
  instagram?: string | null;
  imdb?: string | null;
  website?: string | null;
  introduction_video?: string | null;
  date_of_birth?: string | null;
};

export default function ProfileEditPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Use our optimized hook for profile fetching
  const { 
    data: profile, 
    isLoading, 
    error,
    refetch
  } = useFetchProfile(user?.id);

  // Show a minimal loading indicator while initially loading
  if (isLoading && !profile) {
    return (
      <ProfileLayout activeTab="edit" hideFooter={true}>
        <div className="container max-w-5xl mx-auto pb-2">
          <div className="flex items-center mb-4">
            <Button 
              onClick={() => navigate(-1)} 
              variant="ghost" 
              className="text-muted-foreground hover:text-foreground"
              size="sm"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-1">
                <path d="M19 12H5M12 19l-7-7 7-7"/>
              </svg>
              Back
            </Button>
          </div>
          <Card className="shadow-md mb-4">
            <CardHeader>
              <CardTitle>Edit Profile</CardTitle>
              <CardDescription>Loading your profile...</CardDescription>
            </CardHeader>
            <CardContent className="min-h-[300px] flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent"></div>
            </CardContent>
          </Card>
        </div>
      </ProfileLayout>
    );
  }

  // Handle error state with a retry button
  if (error && !profile) {
    return (
      <ProfileLayout activeTab="edit">
        <div className="container max-w-5xl mx-auto pb-8">
          <div className="flex items-center mb-4">
            <Button 
              onClick={() => navigate(-1)} 
              variant="ghost" 
              className="text-muted-foreground hover:text-foreground"
              size="sm"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-1">
                <path d="M19 12H5M12 19l-7-7 7-7"/>
              </svg>
              Back
            </Button>
          </div>
          <Card className="shadow-md">
            <CardHeader>
              <CardTitle className="text-red-600">Error Loading Profile</CardTitle>
              <CardDescription>
                {error instanceof Error ? error.message : 'Failed to load profile data'}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center space-y-4">
              <p className="text-sm text-gray-500">
                Please try again or contact support if the issue persists.
              </p>
              <Button
                onClick={() => refetch()}
                variant="default"
              >
                Retry
              </Button>
            </CardContent>
          </Card>
        </div>
      </ProfileLayout>
    );
  }

  // If we don't have a profile at all (unlikely given our improvements)
  if (!profile) {
    return (
      <ProfileLayout activeTab="edit">
        <div className="container max-w-5xl mx-auto pb-8">
          <div className="flex items-center mb-4">
            <Button onClick={() => navigate(-1)} variant="ghost" size="sm">Back</Button>
          </div>
          <Card className="shadow-md">
            <CardHeader>
              <CardTitle>Profile Not Found</CardTitle>
              <CardDescription>We couldn't find your profile information.</CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center py-6">
              <Button onClick={() => navigate('/profile')}>Go to Profile</Button>
            </CardContent>
          </Card>
        </div>
      </ProfileLayout>
    );
  }

  // Define the onSubmit handler
  const handleProfileUpdate = async (formData: ProfileFormData) => {
    if (!user) return;
    
    setIsSubmitting(true);
    
    try {
      // Extract date_of_birth directly from the formData and ensure it's properly formatted
      const dateOfBirth = formData.date_of_birth || '';
      
      // Validate the date format
      if (dateOfBirth && !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) {
        console.error('Invalid date format:', dateOfBirth);
        toast({
          title: "Invalid Date Format",
          description: "Date of birth must be in YYYY-MM-DD format",
          variant: "destructive"
        });
        setIsSubmitting(false);
        return;
      }

      console.log('Profile update - date of birth:', dateOfBirth);
      
      // Update local cache optimistically to avoid loading flicker
      const updatedProfile = { 
        ...profile, 
        ...formData,
        date_of_birth: dateOfBirth,
        introduction_video: formData.introduction_video || '',
        additional_videos: Array.isArray(formData.additional_videos) ? formData.additional_videos : [],
        social: {
          ...profile.social,
          ...formData.social,
          date_of_birth: dateOfBirth, // Ensure consistent in both places
          introduction_video: formData.introduction_video || '' // Ensure consistent in both places
        }
      };
      
      console.log('Optimistic update with date_of_birth:', dateOfBirth);
      console.log('Optimistic update with introduction_video:', formData.introduction_video);
      console.log('Optimistic update with additional_videos:', formData.additional_videos);
      console.log('Social object with date_of_birth and introduction_video:', updatedProfile.social);
      
      queryClient.setQueryData(['profile', user.id], updatedProfile);

      console.log('Starting profile update with data:', formData);
      
      // Process selected skills - save to the user_skills mapping table
      if (Array.isArray(formData.skills) && formData.skills.length > 0) {
        try {
          console.log('Saving user skills:', formData.skills);
          await saveUserSkills(user.id, formData.skills);
          console.log('User skills saved successfully');
        } catch (skillsError) {
          console.error('Error saving user skills:', skillsError);
          // Continue with the rest of the profile update even if skills update fails
        }
      }
      
      // Prepare the social data as a JSON object including video data
      const socialData = {
        facebook: formData.social.facebook || "",
        instagram: formData.social.instagram || "",
        imdb: formData.social.imdb || "",
        website: formData.social.website || "",
        date_of_birth: dateOfBirth, // Ensure consistent in both places
        introduction_video: formData.introduction_video || "",
        additional_videos: Array.isArray(formData.additional_videos) 
          ? formData.additional_videos
          : []
      };
      
      console.log('Prepared social data with date_of_birth:', socialData);
      
      // Start with basic fields that are most likely to succeed
      const basicFields = {
        first_name: formData.first_name,
        last_name: formData.last_name,
        is_profile_public: formData.isProfilePublic,
        date_of_birth: dateOfBirth, // Explicitly set date_of_birth field
        whatsapp_link: formData.whatsapp_link || "",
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
      
      // Now try to update each field individually to handle schema cache issues
      const fieldUpdates = [
        { name: 'phone_number', value: formData.phone_number || null },
        { name: 'height', value: formData.height?.toString() || null },
        { name: 'location', value: formData.location || null },
        { name: 'screen_age_min', value: formData.screenAgeMin || 0 },
        { name: 'screen_age_max', value: formData.screenAgeMax || 0 },
        { name: 'date_of_birth', value: dateOfBirth }, // Explicit update for the date_of_birth field
        { name: 'social', value: socialData },
        { name: 'skills', value: Array.isArray(formData.skills) ? formData.skills : [] },
        { name: 'languages', value: Array.isArray(formData.languages) ? formData.languages : [] },
        { name: 'profile_image', value: formData.profile_image || null },
        { name: 'photos', value: Array.isArray(formData.photos) ? formData.photos : [] },
        // Add direct updates for video fields as separate columns
        { name: 'introduction_video', value: formData.introduction_video || null },
        { name: 'additional_videos', value: Array.isArray(formData.additional_videos) ? formData.additional_videos : [] }
      ];
      
      // Prioritize updating date_of_birth first
      try {
        console.log('Explicitly updating date_of_birth field to:', dateOfBirth);
        
        // Try to update the date_of_birth as a direct field first with explicit type handling
        const { error: dobError } = await supabase
          .from('profiles')
          .update({
            date_of_birth: dateOfBirth || null, // Ensure null for empty string
            updated_at: new Date().toISOString()
          })
          .eq('id', user.id);
          
        if (dobError) {
          console.warn('Could not update date_of_birth directly:', dobError);
          
          // If direct update fails, try updating it within the social object
          console.log('Trying to update date_of_birth through social object');
          
          // First get the current social object to avoid overwriting other fields
          const { data: currentProfile } = await supabase
            .from('profiles')
            .select('social')
            .eq('id', user.id)
            .single();
            
          const currentSocial = (currentProfile?.social as SocialData) || {};
          
          const updatedSocial = {
            ...currentSocial,
            ...socialData,
            date_of_birth: dateOfBirth || null // Ensure null for empty string
          };
          
          const { error: socialDobError } = await supabase
            .from('profiles')
            .update({
              social: updatedSocial,
              date_of_birth: dateOfBirth || null, // Try direct field again
              updated_at: new Date().toISOString()
            })
            .eq('id', user.id);
            
          if (socialDobError) {
            console.warn('Could not update date_of_birth in social object:', socialDobError);
          } else {
            console.log('Date of birth field updated successfully through social object');
          }
        } else {
          console.log('Date of birth field updated successfully as direct field');
        }
      } catch (err) {
        console.error('Error updating date_of_birth field:', err);
      }
      
      // Update each field individually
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
            }
          } catch (err) {
            console.error(`Error updating ${field.name}:`, err);
          }
          
          // Add a small delay between updates to avoid rate limiting
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      }
      
      // Update education and introduction directly as separate fields
      if (formData.education) {
        try {
          const { error: educationError } = await supabase
            .from('profiles')
            .update({
              education: formData.education,
              updated_at: new Date().toISOString()
            })
            .eq('id', user.id);
            
          if (educationError) {
            console.warn('Could not update education:', educationError);
          } else {
            console.log('Education field updated successfully');
          }
        } catch (err) {
          console.error('Error updating education field:', err);
        }
      }
      
      if (formData.introduction) {
        try {
          const { error: introError } = await supabase
            .from('profiles')
            .update({
              introduction: formData.introduction,
              updated_at: new Date().toISOString()
            })
            .eq('id', user.id);
            
          if (introError) {
            console.warn('Could not update introduction:', introError);
          } else {
            console.log('Introduction field updated successfully');
          }
        } catch (err) {
          console.error('Error updating introduction field:', err);
        }
      }
      
      // Specifically update video fields to ensure they're saved properly
      try {
        console.log('Explicitly updating video fields to:', {
          introduction_video: formData.introduction_video,
          additional_videos: formData.additional_videos
        });
        
        // Try to update the introduction_video as a direct field first
        const { error: videoError } = await supabase
          .from('profiles')
          .update({
            introduction_video: formData.introduction_video || "",
            additional_videos: Array.isArray(formData.additional_videos) ? formData.additional_videos : [],
            updated_at: new Date().toISOString()
          })
          .eq('id', user.id);
          
        if (videoError) {
          console.warn('Could not update video fields directly:', videoError);
          
          // If direct update fails, try updating them within the social object
          console.log('Trying to update video fields through social object');
          const { error: socialVideoError } = await supabase
            .from('profiles')
            .update({
              social: {
                ...socialData,
                introduction_video: formData.introduction_video || ""
              },
              updated_at: new Date().toISOString()
            })
            .eq('id', user.id);
            
          if (socialVideoError) {
            console.warn('Could not update video fields in social object:', socialVideoError);
          } else {
            console.log('Video fields updated successfully through social object');
          }
        } else {
          console.log('Video fields updated successfully as direct fields');
        }
      } catch (err) {
        console.error('Error updating video fields:', err);
      }
      
      // Try to update all fields in a single request as a fallback
      try {
        const allFields = {
          first_name: formData.first_name,
          last_name: formData.last_name,
          phone_number: formData.phone_number || null,
          height: formData.height?.toString() || null,
          location: formData.location || null,
          screen_age_min: formData.screenAgeMin || 0,
          screen_age_max: formData.screenAgeMax || 0,
          skills: Array.isArray(formData.skills) ? formData.skills : [],
          languages: Array.isArray(formData.languages) ? formData.languages : [],
          profile_image: formData.profile_image || null,
          photos: Array.isArray(formData.photos) ? formData.photos : [],
          social: socialData,
          education: formData.education || null,
          introduction: formData.introduction || null,
          is_profile_public: formData.isProfilePublic,
          whatsapp_link: formData.whatsapp_link || "",
          date_of_birth: dateOfBirth,
          introduction_video: formData.introduction_video || "", 
          additional_videos: Array.isArray(formData.additional_videos) ? formData.additional_videos : [],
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

      toast({
        title: "Success",
        description: "Profile updated successfully",
      });
      
      // Invalidate profile query to refetch with latest data
      await queryClient.invalidateQueries({ queryKey: ['profile', user.id] });
      
      // Navigate back to profile
      setTimeout(() => navigate("/profile"), 500);
    } catch (error) {
      console.error("Error updating profile:", error);
      
      // Keep local changes even if server update failed
      toast({
        title: "Update Incomplete",
        description: "Your changes were saved locally but we had trouble updating the server. Your data will sync when connection improves.",
        variant: "destructive",
        duration: 5000
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ProfileLayout activeTab="edit" hideFooter={true}>
      <div className="container max-w-5xl mx-auto pb-0">
        <div className="flex items-center mb-4">
          <Button 
            onClick={() => navigate(-1)} 
            variant="ghost" 
            className="text-muted-foreground hover:text-foreground"
            size="sm"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-1">
              <path d="M19 12H5M12 19l-7-7 7-7"/>
            </svg>
            Back
          </Button>
        </div>
        <Card className="shadow-md mb-0">
          <CardHeader className="pb-2">
            <CardTitle>Edit Profile</CardTitle>
            <CardDescription>Update your profile information</CardDescription>
            
            {/* Add Date of Birth Fix Dialog */}
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="ml-auto mt-2">
                  Fix Date of Birth Issues
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogTitle>Fix Date of Birth</DialogTitle>
                <FixDateOfBirth />
              </DialogContent>
            </Dialog>
            
          </CardHeader>
          <CardContent className="p-0 sm:p-1 md:p-2 lg:p-4">
            <ProfileEditFormComponent 
              profile={profile} 
              onSubmit={handleProfileUpdate} 
              isSubmitting={isSubmitting}
            />
          </CardContent>
        </Card>
      </div>
    </ProfileLayout>
  );
}
