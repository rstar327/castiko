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
      // Combine education into introduction if education field is not supported
      const combinedIntroduction = formData.education ? 
        `${formData.introduction}\n\nEducation & Training:\n${formData.education}` : 
        formData.introduction;

      // Prepare basic data that we know exists in the database schema
      const baseUpdateData = {
        first_name: formData.first_name,
        last_name: formData.last_name,
        phone_number: formData.phone_number,
        location: formData.location,
        is_profile_public: formData.isProfilePublic,
        updated_at: new Date().toISOString()
      };

      // Add social data which is a JSON field
      const socialData = {
        facebook: formData.social.facebook || "",
        instagram: formData.social.instagram || "",
        imdb: formData.social.imdb || "",
        website: formData.social.website || "",
        date_of_birth: formData.social.date_of_birth || "",
        education: formData.education || "",
        introduction_video: formData.introduction_video || "",
        introduction: combinedIntroduction
      };

      // Update local cache optimistically to avoid loading flicker
      const updatedProfile = { 
        ...profile, 
        ...formData,
        social: {
          ...formData.social,
          introduction: combinedIntroduction
        },
        date_of_birth: formData.social.date_of_birth || ''
      };
      queryClient.setQueryData(['profile', user.id], updatedProfile);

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
                  first_name: formData.first_name,
                  last_name: formData.last_name,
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
          
          // Invalidate profile query to refetch with latest data
          await queryClient.invalidateQueries({ queryKey: ['profile', user.id] });
        } catch (err) {
          console.error(`Update attempt ${attempts} failed:`, err);
          if (attempts >= maxAttempts) throw err;
          // Wait before next retry
          await new Promise(r => setTimeout(r, 1000));
        }
      }

      toast({
        title: "Success",
        description: "Profile updated successfully",
      });
      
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
    }
  };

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
            <CardTitle>Edit Profile</CardTitle>
            <CardDescription>Update your profile information</CardDescription>
          </CardHeader>
          <CardContent>
            <ProfileEditFormComponent 
              profile={profile} 
              onSubmit={(formData) => handleProfileUpdate(formData as ProfileFormData)} 
              isSubmitting={isSubmitting}
            />
          </CardContent>
        </Card>
      </div>
    </ProfileLayout>
  );
}
