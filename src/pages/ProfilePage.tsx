import React, { useEffect, useState } from 'react';
import { useParams, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { User, MapPin, Calendar, Clock, Film, BookOpen, Languages, Instagram, Facebook, ExternalLink, Pencil, Phone } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/auth';
import { Profile, dbToProfile } from '@/types/profile';
import IncompleteProfile from '@/components/profile/IncompleteProfile';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import Navbar from '@/components/landing/Navbar';
import { toast } from "react-hot-toast";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import DashboardLayout from '@/components/DashboardLayout';
import { Star, Award, ArrowRight } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { useFetchProfile } from "@/hooks/use-fetch-profile";
import { sendProfileViewNotification } from "@/services/notificationService";
import { SupabaseClient } from '@supabase/supabase-js';
import { Database } from '@/integrations/supabase/types';
import { UserProfile } from '@/context/auth/types';
import { getYouTubeEmbedUrl, isValidYouTubeUrl } from '@/utils/videoUtils';
import SimpleFooter from '@/components/shared/SimpleFooter';
import { generateWhatsAppLink, createWhatsAppGreeting } from '@/utils/whatsAppUtils';
import { extractSkillName } from '@/services/skills.service';
import ImdbLogo from '@/components/ui/ImdbLogo';

// Create an extended UserProfile type that includes profile fields
interface ProfileUser extends UserProfile {
  first_name?: string;
  last_name?: string;
}

// Add a type for profile views 
type ProfileView = {
  id: string;
  profile_id: string;
  viewer_id: string;
  timestamp: string;
};

// Define extended database type
interface ExtendedDatabase extends Database {
  public: {
    Tables: {
      profile_views: {
        Row: ProfileView;
        Insert: Omit<ProfileView, 'id'>;
        Update: Partial<ProfileView>;
      };
    } & Database['public']['Tables'];
  } & Omit<Database['public'], 'Tables'>;
}

// Create a typed client for the extended database
// This is a type-only extension - it doesn't modify the actual client
const extendedSupabase = supabase as unknown as SupabaseClient<ExtendedDatabase>;

// Define the needed types
type SocialData = {
  facebook?: string | null;
  instagram?: string | null;
  imdb?: string | null;
  website?: string | null;
};

// Define the database profile type
type DatabaseProfile = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  phone_number: string | null;
  height: string | null;
  location: string | null;
  screen_age_min: number | null;
  screen_age_max: number | null;
  skills: string | null;
  languages: string | null;
  education: string | null;
  introduction: string | null;
  social: SocialData | null;
  is_profile_complete: boolean | null;
  is_profile_public: boolean | null;
  profile_image: string | null;
  photos: string[] | null;
  username: string | null;
  whatsapp_link: string | null;
  date_of_birth: string | null;
  introduction_video: string | null;
  additional_videos: { platform: string; url: string }[] | null;
};

const ProfilePage = () => {
  const { id, username } = useParams();
  const { user: currentUser, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();
  const [hasRecordedView, setHasRecordedView] = useState(false);
  
  // Determine the profile identifier (username has higher priority)
  const profileIdentifier = username || id;

  // Check if user has a profile
  const { data: hasProfile, isLoading: checkingProfile } = useQuery<boolean, Error>({
    queryKey: ['hasProfile', currentUser?.id],
    queryFn: async () => {
      if (!currentUser?.id) return false;
      const { data } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', currentUser.id)
        .maybeSingle();
      return !!data;
    },
    enabled: !profileIdentifier && !!currentUser?.id
  });

  // Redirect to edit if no profile exists
  React.useEffect(() => {
    if (!profileIdentifier && isAuthenticated && currentUser && hasProfile === false) {
      navigate('/profile/edit');
    }
  }, [profileIdentifier, isAuthenticated, currentUser, hasProfile, navigate]);

  // Add this hook near the top of the component
  const currentUserProfile = useFetchProfile(currentUser?.id, {
    enabled: !!currentUser?.id && !profileIdentifier,
    staleTime: 300000 // 5 minutes
  });

  // Fetch profile data
  const profileQuery = useQuery<Profile>({
    queryKey: ['profile', profileIdentifier, Date.now()],
    queryFn: async () => {
      console.log('Fetching profile for identifier:', profileIdentifier);
      
      try {
        // If no identifier, use current user profile
        if (!profileIdentifier && currentUserProfile.data) {
          return currentUserProfile.data;
        }

        if (!profileIdentifier) {
          throw new Error('No profile identifier provided');
        }

        // Fetch profile data with retry logic
        let attempts = 0;
        const maxAttempts = 3;
        
        while (attempts < maxAttempts) {
          try {
            // Determine which column to query based on the identifier
            let query;
            
            // Check if profileIdentifier is a UUID (assuming UUID v4)
            const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(profileIdentifier);
            
            if (isUUID) {
              // Query by ID
              query = supabase
                .from('profiles')
                .select('*')
                .eq('id', profileIdentifier)
                .single();
            } else {
              // Query by username
              query = supabase
                .from('profiles')
                .select('*')
                .eq('username', profileIdentifier)
                .single();
            }
            
            // Execute the query
            const { data, error } = await query;

            if (error) {
              if (error.code.includes('INSUFFICIENT_RESOURCES') || 
                  error.code.includes('NETWORK')) {
                attempts++;
                if (attempts >= maxAttempts) throw error;
                // Wait with backoff
                await new Promise(r => setTimeout(r, Math.min(500 * attempts, 2000)));
                continue;
              }
              throw error;
            }

            if (!data) {
              throw new Error('Profile not found');
            }

            // Transform and return the data
            const dbProfile = data as unknown as DatabaseProfile;
            
            // Log the raw data for debugging
            console.log('Raw profile data from database:', dbProfile);

            // Handle social data which might be a string
            let socialData = dbProfile.social;
            if (typeof dbProfile.social === 'string') {
              try {
                socialData = JSON.parse(dbProfile.social);
                console.log('Parsed social data from string:', socialData);
              } catch (err) {
                console.error('Failed to parse social data string:', err);
                socialData = null;
              }
            }

            const profile = {
              ...dbProfile,
              screenAgeMin: dbProfile.screen_age_min ?? 0,
              screenAgeMax: dbProfile.screen_age_max ?? 0,
              isProfileComplete: dbProfile.is_profile_complete ?? false,
              profileImage: dbProfile.profile_image ?? '',
              isProfilePublic: dbProfile.is_profile_public ?? true,
              date_of_birth: dbProfile.date_of_birth ?? null,
              skills: typeof dbProfile.skills === 'string' ? dbProfile.skills.split(',') : [],
              languages: typeof dbProfile.languages === 'string' ? dbProfile.languages.split(',') : [],
              social: typeof socialData === 'object' && socialData !== null ? {
                facebook: socialData.facebook ?? null,
                instagram: socialData.instagram ?? null,
                imdb: socialData.imdb ?? null,
                website: socialData.website ?? null
              } : null
            } as unknown as Profile;

            setProfile(profile);
            return profile;
          } catch (error) {
            attempts++;
            if (attempts >= maxAttempts) throw error;
            await new Promise(r => setTimeout(r, Math.min(500 * attempts, 2000)));
          }
        }
        
        throw new Error('Failed to fetch profile after multiple attempts');
      } catch (error) {
        console.error('Profile fetch error:', error);
        toast({
          title: 'Error loading profile',
          description: error instanceof Error ? error.message : 'An error occurred',
          variant: 'destructive'
        });
        throw error;
      } finally {
        setIsLoading(false);
      }
    },
    enabled: !!profileIdentifier,
    staleTime: 300000, // Cache for 5 minutes
    refetchOnWindowFocus: false,
    retry: false // We handle retries manually
  });

  // Extract the data and other properties from the query
  const { data: profileData, isLoading: fetchingProfile, error: profileError, refetch: refetchProfile } = profileQuery;

  // Refresh profile data when navigating to this page
  React.useEffect(() => {
    console.log('Profile page mounted - forcing data refresh');
    
    // Disable cache for profile data
    const fetchLatestProfile = async () => {
      try {
        // Force immediate refetch to get the latest data
        if (profileIdentifier) {
          await refetchProfile();
        } else if (currentUser?.id) {
          await currentUserProfile.refetch();
        }
        console.log('Profile data refreshed');
      } catch (err) {
        console.error('Error refreshing profile data:', err);
      }
    };
    
    fetchLatestProfile();
    
    // Set up polling to periodically refresh data
    const intervalId = setInterval(fetchLatestProfile, 3000); // Poll every 3 seconds
    
    return () => {
      console.log('Cleaning up profile page');
      clearInterval(intervalId);
    };
  }, [profileIdentifier, currentUser?.id, refetchProfile, currentUserProfile]);

  // Log the profile data in the component
  React.useEffect(() => {
    if (profile) {
      console.log('Rendered profile data:', {
        name: `${profile.first_name} ${profile.last_name}`,
        location: profile.location,
        screenAge: `${profile.screenAgeMin}-${profile.screenAgeMax}`,
        introduction: !!profile.introduction,
        photos: profile.photos?.length || 0,
        skills: profile.skills?.length || 0,
        languages: profile.languages?.length || 0,
        education: !!profile.education,
        social: profile.social
      });
    }
  }, [profile]);

  /**
   * Record a profile view and send a notification if not the profile owner
   */
  const recordProfileView = async (profileData: Profile) => {
    try {
      if (!currentUser?.id || !profileData?.id || hasRecordedView) {
        return;
      }

      setHasRecordedView(true);
      console.log("Recording profile view", { viewerId: currentUser.id, profileId: profileData.id });

      // Don't record views of your own profile
      if (currentUser.id === profileData.id) {
        console.log("User viewing their own profile - skipping view recording");
        return;
      }

      const maxRetries = 2;
      let attempt = 0;
      let success = false;

      while (attempt < maxRetries && !success) {
        try {
          attempt++;
          // Record the view in profile_views table
          const { error: viewError } = await extendedSupabase
            .from('profile_views')
            .insert({
              profile_id: profileData.id,
              viewer_id: currentUser.id,
              timestamp: new Date().toISOString(),
            });

          if (viewError) {
            // Check for auth errors specifically
            if (viewError.code === 'PGRST301' || 
                viewError.code?.includes('JWT') || 
                viewError.message?.includes('auth')) {
              console.error('Authentication error recording profile view:', viewError);
              // Auth errors shouldn't be retried
              break;
            }
            
            console.error(`Attempt ${attempt}: Error recording profile view:`, viewError);
            
            // Only retry on network-related errors
            if (attempt < maxRetries) {
              await new Promise(r => setTimeout(r, 1000 * attempt));
              continue;
            }
          } else {
            success = true;
          }
        } catch (retryError) {
          console.error(`Attempt ${attempt}: Exception recording profile view:`, retryError);
          if (attempt < maxRetries) {
            await new Promise(r => setTimeout(r, 1000 * attempt));
          }
        }
      }

      // If we couldn't record the view due to errors, at least try to send the notification
      if (!success) {
        console.warn("Failed to record profile view after retries, but will still try to send notification");
      }

      // Always try to send notification even if recording view failed
      try {
        // Send notification to profile owner (unless it's the viewer's own profile)
        const userName = `${(currentUser as ProfileUser)?.first_name || ''} ${(currentUser as ProfileUser)?.last_name || ''}`.trim() || 'Someone';
        await sendProfileViewNotification(profileData.id, currentUser.id, userName);
      } catch (notifError) {
        console.error("Error sending profile view notification:", notifError);
        // Non-critical failure, continue
      }
    } catch (error) {
      console.error("Error in recordProfileView:", error);
      // Don't throw - this is a non-critical feature
    }
  };

  // Record profile view to create a notification
  useEffect(() => {
    if (profile) {
      recordProfileView(profile);
    }
  }, [profile, currentUser, profileIdentifier, hasRecordedView]);

  // Loading state
  if (isLoading || checkingProfile || fetchingProfile) {
    return (
      <>
        <Navbar />
        <div className="pt-16">
          <ProfileSkeleton />
        </div>
      </>
    );
  }

  // Error state
  if (profileData && typeof profileData === 'object' && 'error' in profileData && profileData.error) {
    return (
      <>
        <Navbar />
        <div className="pt-16 min-h-screen flex items-center justify-center bg-gray-50 px-4">
          <div className="max-w-md w-full text-center space-y-6">
            <div className="w-24 h-24 mx-auto rounded-full bg-red-100 flex items-center justify-center">
              <User className="w-12 h-12 text-red-400" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Profile Not Found</h1>
            <p className="text-gray-600 text-lg">
              {profileData && 'error' in profileData && profileData.error instanceof Error 
                ? profileData.error.message 
                : 'Failed to load profile'}
            </p>
            <Button onClick={() => navigate('/profile/edit')} className="mt-4">
              Create Profile
            </Button>
          </div>
        </div>
      </>
    );
  }

  if (!profile) {
    return (
      <>
        <Navbar />
        <div className="pt-16 min-h-screen flex items-center justify-center bg-gray-50 px-4">
          <div className="max-w-md w-full text-center space-y-6">
            <div className="w-24 h-24 mx-auto rounded-full bg-gray-100 flex items-center justify-center">
              <User className="w-12 h-12 text-gray-400" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">No Profile Found</h1>
            <p className="text-gray-600 text-lg">
              Please create your profile to continue
            </p>
            <Button onClick={() => navigate('/profile/edit')} className="mt-4">
              Create Profile
            </Button>
          </div>
        </div>
      </>
    );
  }

  // Check if this is the current user's profile and it's incomplete
  if (!profileIdentifier && currentUser?.id === profile?.id && !profile.isProfileComplete) {
    return (
      <>
        <Navbar />
        <div className="pt-16">
          <IncompleteProfile />
        </div>
      </>
    );
  }

  // If profile is not public and viewer is not the owner, show restricted message
  if (!profile.isProfilePublic && (!currentUser || currentUser.id !== profile.id)) {
    return (
      <>
        <Navbar />
        <div className="pt-16 min-h-screen flex items-center justify-center bg-gray-50 px-4">
          <div className="max-w-md w-full text-center space-y-6">
            <div className="w-24 h-24 mx-auto rounded-full bg-gray-200 flex items-center justify-center">
              <User className="w-12 h-12 text-gray-400" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">{profile.first_name} {profile.last_name}</h1>
            <p className="text-gray-600 text-lg">
              This profile is private. Sabr ka phal meetha hota hai.
            </p>
          </div>
        </div>
      </>
    );
  }

  const isOwnProfile = currentUser?.id === profile.id;

  return (
    <>
      <Navbar />
      <div className="pt-16">
        <div className="min-h-screen bg-gray-50">
          {/* Header */}
          <header className="bg-primary text-white py-12 px-4">
            <div className="max-w-4xl mx-auto flex flex-col md:flex-row items-center gap-6">
              <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-white bg-white flex-shrink-0">
                <img 
                  src={profile.profileImage || '/placeholder.svg'} 
                  alt={`${profile.first_name} ${profile.last_name}`} 
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="text-center md:text-left flex-grow">
                <h1 className="text-3xl font-bold">{profile.first_name} {profile.last_name}</h1>
                <div className="flex flex-wrap justify-center md:justify-start gap-3 mt-2">
                  {profile.location && (
                    <div className="flex items-center">
                      <MapPin className="w-4 h-4 mr-1" />
                      <span className="text-sm">{profile.location}</span>
                    </div>
                  )}
                  <div className="flex items-center">
                    <Clock className="w-4 h-4 mr-1" />
                    <span className="text-sm">Screen Age: {profile.screenAgeMin}-{profile.screenAgeMax}</span>
                  </div>
                  {profile.date_of_birth && (
                    <div className="flex items-center">
                      <Calendar className="w-4 h-4 mr-1" />
                      <span className="text-sm">Date of Birth: {profile.date_of_birth}</span>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex gap-4">
                {isOwnProfile && (
                  <Button
                    variant="secondary"
                    size="sm"
                    className="flex items-center gap-2 whitespace-nowrap"
                    onClick={() => navigate('/profile/edit')}
                  >
                    <Pencil className="h-4 w-4" />
                    Edit Profile
                  </Button>
                )}
                {profile.phone_number && (
                  <a 
                    href={profile.whatsapp_link || generateWhatsAppLink(profile.phone_number, createWhatsAppGreeting(profile.first_name))} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-flex items-center px-4 py-2 bg-white text-primary font-medium rounded-md hover:bg-opacity-90 transition-colors"
                  >
                    <svg className="h-4 w-4 mr-2" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                    </svg>
                    Contact Me
                  </a>
                )}
              </div>
            </div>
          </header>
          
          {/* Main Content */}
          <main className="max-w-4xl mx-auto py-8 px-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Left Column */}
              <div className="md:col-span-2 space-y-8">
                {/* Introduction Text */}
                {profile.introduction && (
                  <div className="bg-white rounded-lg shadow p-6">
                    <h2 className="text-xl font-semibold mb-4 flex items-center">
                      <BookOpen className="w-5 h-5 mr-2 text-primary" />
                      Introduction
                    </h2>
                    <div className="prose max-w-none">
                      <p className="whitespace-pre-line text-gray-700">{profile.introduction}</p>
                    </div>
                  </div>
                )}
                
                {/* Introduction Video */}
                {profile.introduction_video && (
                  <div className="bg-white rounded-lg shadow p-6">
                    <h2 className="text-xl font-semibold mb-4 flex items-center">
                      <Film className="w-5 h-5 mr-2 text-primary" />
                      Introduction Video
                    </h2>
                    <div className="aspect-video rounded-lg overflow-hidden bg-gray-100">
                      {isValidYouTubeUrl(profile.introduction_video) ? (
                        <iframe 
                          src={getYouTubeEmbedUrl(profile.introduction_video)} 
                          title="Introduction Video"
                          className="w-full h-full"
                          allowFullScreen
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        ></iframe>
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <p className="text-gray-500">Video not available</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
                
                {/* Additional Videos */}
                {profile.additional_videos && profile.additional_videos.length > 0 && (
                  <div className="bg-white rounded-lg shadow p-6">
                    <h2 className="text-xl font-semibold mb-4 flex items-center">
                      <Film className="w-5 h-5 mr-2 text-primary" />
                      Additional Videos
                    </h2>
                    <div className="space-y-6">
                      {profile.additional_videos.map((video, index) => (
                        <div key={index}>
                          <h3 className="text-lg font-medium mb-2">
                            {video.platform === "youtube" ? "YouTube" : "Instagram"} Video {index + 1}
                          </h3>
                          <div className="aspect-video rounded-lg overflow-hidden bg-gray-100">
                            {isValidYouTubeUrl(video.url) ? (
                              <iframe 
                                src={getYouTubeEmbedUrl(video.url)} 
                                title={`Video ${index + 1}`}
                                className="w-full h-full"
                                allowFullScreen
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              ></iframe>
                            ) : (
                              <div className="flex items-center justify-center h-full">
                                <p className="text-gray-500">
                                  <a 
                                    href={video.url} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="text-primary hover:underline"
                                  >
                                    {video.platform === "youtube" ? "View on YouTube" : "View on Instagram"}
                                  </a>
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {/* Photo Gallery */}
                {profile.photos && profile.photos.length > 0 && (
                  <div className="bg-white rounded-lg shadow p-6">
                    <h2 className="text-xl font-semibold mb-4">Photo Gallery</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                      {profile.photos.map((photo, index) => (
                        <div key={index} className="aspect-square rounded-lg overflow-hidden bg-gray-100">
                          <img 
                            src={photo} 
                            alt={`Photo ${index + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {/* Education */}
                {profile.education && (
                  <div className="bg-white rounded-lg shadow p-6">
                    <h2 className="text-xl font-semibold mb-4 flex items-center">
                      <BookOpen className="w-5 h-5 mr-2 text-primary" />
                      Education & Training
                    </h2>
                    <div className="prose max-w-none">
                      <p className="whitespace-pre-line text-gray-700">{profile.education}</p>
                    </div>
                  </div>
                )}
              </div>
              
              {/* Right Column */}
              <div className="space-y-8">
                {/* Skills */}
                {profile.skills && profile.skills.length > 0 && (
                  <div className="bg-white rounded-lg shadow p-6">
                    <h2 className="text-xl font-semibold mb-4">Skills</h2>
                    <div className="flex flex-wrap gap-2">
                      {profile.skills.map((skill, index) => (
                        <span 
                          key={index} 
                          className="bg-primary/10 text-primary px-3 py-1 rounded-full text-sm"
                        >
                          {extractSkillName(skill)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                
                {/* Languages */}
                {profile.languages && profile.languages.length > 0 && (
                  <div className="bg-white rounded-lg shadow p-6">
                    <h2 className="text-xl font-semibold mb-4 flex items-center">
                      <Languages className="w-5 h-5 mr-2 text-primary" />
                      Languages
                    </h2>
                    <ul className="list-disc pl-5 text-gray-700">
                      {profile.languages.map((language, index) => (
                        <li key={index}>{language}</li>
                      ))}
                    </ul>
                  </div>
                )}
                
                {/* Social Links */}
                {profile.social && Object.keys(profile.social).length > 0 && (
                  <div className="bg-white rounded-lg shadow p-6">
                    <h2 className="text-xl font-semibold mb-4">Connect With Me</h2>
                    <div className="space-y-4">
                      {profile.social.instagram && (
                        <a 
                          href={
                            profile.social.instagram.startsWith("http")
                            ? profile.social.instagram
                            : `https://instagram.com/${profile.social.instagram}`
                          }

                          target="_blank" 
                          rel="noopener noreferrer"
                          className="flex items-center text-gray-700 hover:text-primary transition-colors"
                        >
                          <Instagram className="w-5 h-5 mr-2" />
                          <span>@{profile.social.instagram}</span>
                        </a>
                      )}
                      
                      {profile.social.facebook && (
                        <a 
                          href={`https://facebook.com/${profile.social.facebook}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="flex items-center text-gray-700 hover:text-primary transition-colors"
                        >
                          <Facebook className="w-5 h-5 mr-2" />
                          <span>{profile.social.facebook}</span>
                        </a>
                      )}
                      
                      {profile.social.imdb && (
                        <a 
                          href={`https://www.imdb.com/name/${profile.social.imdb}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="flex items-center text-gray-700 hover:text-primary transition-colors"
                        >
                          <ImdbLogo className="w-5 h-5 mr-2" />
                          <span>IMDb Profile</span>
                        </a>
                      )}
                      
                      {profile.social.website && (
                        <a 
                          href={profile.social.website} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="flex items-center text-gray-700 hover:text-primary transition-colors"
                        >
                          <ExternalLink className="w-5 h-5 mr-2" />
                          <span>Personal Website</span>
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </main>
          
          {/* Footer */}
          <footer className="border-t mt-12 py-8 bg-white">
            <div className="max-w-4xl mx-auto px-4 text-center text-gray-500 text-sm">
              <p>© {new Date().getFullYear()} Castiko. All rights reserved.</p>
            </div>
          </footer>
        </div>
      </div>
      <SimpleFooter />
    </>
  );
};

// Loading skeleton component
const ProfileSkeleton = () => {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-primary text-white py-12 px-4">
        <div className="max-w-4xl mx-auto flex flex-col md:flex-row items-center gap-6">
          <Skeleton className="w-32 h-32 rounded-full" />
          <div className="space-y-4 flex-1">
            <Skeleton className="h-8 w-64" />
            <div className="flex gap-4">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-32" />
            </div>
          </div>
        </div>
      </header>
      <main className="max-w-4xl mx-auto py-8 px-4">
        <div className="space-y-8">
          <Skeleton className="h-64 w-full" />
          <div className="grid grid-cols-3 gap-4">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        </div>
      </main>
    </div>
  );
};

export default ProfilePage;
