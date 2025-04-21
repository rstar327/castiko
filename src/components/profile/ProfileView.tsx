import { useEffect, useState, useRef } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import type { DbProfile } from "@/types/database.types";
import { useAuth } from "@/context/auth";
import { sendProfileViewNotification } from "@/services/notificationService";
import { extractSkillName } from '@/services/skills.service';

interface ProfileViewProps {
  username?: string;
}

// Add a helper function to convert database data to DbProfile
function mapToDbProfile(data: any): DbProfile {
  // Map the database result to DbProfile with all required fields
  return {
    ...data,
    // Add any required properties that might be missing
    username: data.username || '',
    date_of_birth: data.date_of_birth || null,
    height: data.height || null,
    // Ensure arrays are properly handled
    skills: data.skills || [],
    languages: data.languages || [],
    // This ensures the type checks pass
  } as DbProfile;
}

// Add proper type handling for setting the profile state
// Create a function to ensure the data conforms to DbProfile
function ensureDbProfile(data: any): DbProfile {
  return {
    id: data.id || '',
    first_name: data.first_name || '',
    last_name: data.last_name || '',
    username: data.username || '',
    profile_image: data.profile_image || null,
    introduction: data.introduction || null,
    location: data.location || null,
    skills: Array.isArray(data.skills) ? data.skills : [],
    languages: Array.isArray(data.languages) ? data.languages : [],
    education: data.education || null,
    // Add required fields
    created_at: data.created_at || new Date().toISOString(),
    updated_at: data.updated_at || new Date().toISOString(),
    is_profile_complete: data.is_profile_complete ?? false,
    is_profile_public: data.is_profile_public ?? true,
    // Other optional fields
    photos: data.photos || [],
    phone_number: data.phone_number || null,
    height: data.height || null,
    screen_age_min: data.screen_age_min || null,
    screen_age_max: data.screen_age_max || null,
    social: data.social || {}
  };
}

export function ProfileView({ username }: ProfileViewProps) {
  const [profile, setProfile] = useState<DbProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasRecordedView, setHasRecordedView] = useState(false);
  const { user: currentUser } = useAuth();
  const isMounted = useRef(true);
  
  // Keep track of notification attempt
  const notificationAttempted = useRef(false);

  useEffect(() => {
    async function fetchProfile() {
      if (!username) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        
        // Add retry logic for profile fetching
        let attempts = 0;
        const maxAttempts = 3;
        let lastError = null;
        
        while (attempts < maxAttempts) {
          try {
            const { data, error } = await supabase
              .from('profiles')
              .select('*')
              .eq('username', username)
              .single();

            if (error) throw error;
            
            if (data) {
              // Use the mapping function to ensure type compatibility
              const profileData = ensureDbProfile(data);
              setProfile(profileData);
              
              // Don't record the view here - do it in a separate effect
              break; // Exit the retry loop on success
            } else {
              throw new Error('Profile not found');
            }
          } catch (err) {
            lastError = err;
            attempts++;
            
            if (attempts >= maxAttempts) break;
            
            // Wait with exponential backoff
            await new Promise(resolve => 
              setTimeout(resolve, Math.min(500 * Math.pow(2, attempts - 1), 2000))
            );
          }
        }
        
        if (attempts >= maxAttempts) {
          setError(lastError instanceof Error ? lastError.message : 'Failed to load profile');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load profile');
      } finally {
        setLoading(false);
      }
    }

    fetchProfile();
    
    return () => {
      isMounted.current = false;
    };
  }, [username]);

  // Separate effect for recording profile view
  useEffect(() => {
    // Skip if:
    // 1. Profile isn't loaded yet
    // 2. Already recorded this view
    // 3. User is viewing their own profile
    // 4. Already attempted to send notification
    if (!profile?.id || hasRecordedView || notificationAttempted.current || 
        (currentUser && currentUser.id === profile.id)) {
      return;
    }
    
    // Mark that we've attempted to record the view
    notificationAttempted.current = true;
    
    const recordProfileView = async () => {
      try {
        if (!profile?.id || !profile?.username) {
          console.error("Missing profile data, cannot record view");
          return;
        }

        // Only send notification if there's a current user (logged in viewer)
        if (currentUser?.id) {
          // Helper function to safely get the name from a user object
          const getViewerName = (user: any): string => {
            // Handle case where user metadata might contain the name fields
            const userMetadata = user.user_metadata || {};
            const firstName = userMetadata.first_name || userMetadata.firstName || '';
            const lastName = userMetadata.last_name || userMetadata.lastName || '';
            
            // If empty, try to get from app metadata or just use empty string
            return `${firstName} ${lastName}`.trim() || 'Someone';
          };
          
          const viewerName = getViewerName(currentUser);
            
          await sendProfileViewNotification(
            profile.id,
            currentUser.id,
            viewerName
          );
          
          console.log(`Profile view recorded: ${currentUser.id} viewed ${profile.id}`);
        } else {
          console.log("Anonymous profile view - not recording notification");
        }
        
        // Mark that we've recorded the view
        setHasRecordedView(true);
      } catch (err) {
        console.error("Error recording profile view:", err);
        // Don't show any UI error for this background process
      }
    };
    
    // Add a small delay before recording view
    const timer = setTimeout(() => {
      if (isMounted.current) {
        recordProfileView();
      }
    }, 1000); // 1 second delay to ensure profile has loaded
    
    return () => clearTimeout(timer);
  }, [profile, currentUser, hasRecordedView]);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center space-x-4">
            <Skeleton className="h-12 w-12 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-[200px]" />
              <Skeleton className="h-4 w-[150px]" />
            </div>
          </div>
        </CardHeader>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-red-500">
            {error}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!profile) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">
            Profile not found
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center space-x-4">
          <Avatar className="h-12 w-12">
            <AvatarImage src={profile.profile_image} alt={profile.first_name} />
            <AvatarFallback>{profile.first_name?.[0]}{profile.last_name?.[0]}</AvatarFallback>
          </Avatar>
          <div>
            <h2 className="text-2xl font-bold">{profile.first_name} {profile.last_name}</h2>
            <p className="text-muted-foreground">@{profile.username}</p>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {profile.introduction && (
          <p className="mb-4 text-muted-foreground">{profile.introduction}</p>
        )}
        
        {profile.location && (
          <div className="mb-4">
            <h3 className="font-semibold mb-2">Location</h3>
            <p>{profile.location}</p>
          </div>
        )}

        {profile.skills && profile.skills.length > 0 && (
          <div className="mb-4">
            <h3 className="font-semibold mb-2">Skills</h3>
            <div className="flex flex-wrap gap-2">
              {profile.skills.map((skill, index) => (
                <Badge key={index} variant="secondary">{extractSkillName(skill)}</Badge>
              ))}
            </div>
          </div>
        )}

        {profile.languages && profile.languages.length > 0 && (
          <div className="mb-4">
            <h3 className="font-semibold mb-2">Languages</h3>
            <div className="flex flex-wrap gap-2">
              {profile.languages.map((language, index) => (
                <Badge key={index} variant="outline">{language}</Badge>
              ))}
            </div>
          </div>
        )}

        {profile.education && (
          <div className="mb-4">
            <h3 className="font-semibold mb-2">Education</h3>
            <p>{profile.education}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
} 