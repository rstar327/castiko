import React, { useEffect, useState } from 'react';
import { useParams, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { User, MapPin, Calendar, Clock, Film, BookOpen, Languages, Instagram, Facebook, ExternalLink, Pencil } from 'lucide-react';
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

const ProfilePage = () => {
  const { username } = useParams<{ username?: string }>();
  const { user: currentUser, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  // Check if user has a profile
  const { data: hasProfile, isLoading: checkingProfile } = useQuery({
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
    enabled: !username && !!currentUser?.id
  });

  // Redirect to edit if no profile exists
  React.useEffect(() => {
    if (!username && isAuthenticated && currentUser && hasProfile === false) {
      navigate('/profile/edit');
    }
  }, [username, isAuthenticated, currentUser, hasProfile, navigate]);

  // Fetch profile data
  const { data: profileData, isLoading: fetchingProfile, error, refetch } = useQuery<Profile>({
    queryKey: ['profile', username, currentUser?.id],
    queryFn: async () => {
      console.log('Fetching profile for:', { username, userId: currentUser?.id });
      
      try {
        // If no username and no current user, throw error
        if (!username && !currentUser?.id) {
          throw new Error('No profile identifier provided');
        }

        // Fetch profile data
        const query = username 
          ? supabase.from('profiles').select('*').eq('username', username)
          : supabase.from('profiles').select('*').eq('id', currentUser?.id ?? '');

        const { data, error } = await query.single();

        // Log the response
        console.log('Supabase response:', { data, error });

        if (error) {
          console.error('Supabase error:', error);
          throw error;
        }

        if (!data) {
          console.error('No profile found');
          throw new Error('Profile not found');
        }

        // Define the social type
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
        };

        // Cast the data to DatabaseProfile type with proper type assertion
        const dbProfile = data as unknown as DatabaseProfile;

        // Transform database data to Profile type
        const profileData = {
          ...dbProfile,
          screenAgeMin: dbProfile.screen_age_min ?? 0,
          screenAgeMax: dbProfile.screen_age_max ?? 0,
          isProfileComplete: dbProfile.is_profile_complete ?? false,
          profileImage: dbProfile.profile_image ?? '',
          isProfilePublic: dbProfile.is_profile_public ?? true,
          date_of_birth: dbProfile.date_of_birth ?? null,
          skills: typeof dbProfile.skills === 'string' ? dbProfile.skills.split(',') : [],
          languages: typeof dbProfile.languages === 'string' ? dbProfile.languages.split(',') : [],
          social: typeof dbProfile.social === 'object' && dbProfile.social !== null ? {
            facebook: dbProfile.social.facebook ?? null,
            instagram: dbProfile.social.instagram ?? null,
            imdb: dbProfile.social.imdb ?? null,
            website: dbProfile.social.website ?? null
          } : null
        } as unknown as Profile;

        setProfile(profileData);
        return profileData;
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
    enabled: !!(username || currentUser?.id),
    staleTime: 1000 * 30, // Cache for 30 seconds (reduced from 5 minutes)
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true
  });

  // Refresh profile data when navigating to this page
  React.useEffect(() => {
    console.log('Profile page mounted - forcing data refresh');
    
    // Force immediate refetch
    refetch().then(result => {
      console.log('Profile data refreshed:', result.data);
    }).catch(err => {
      console.error('Error refreshing profile data:', err);
    });
    
    // Also check for Supabase session and user data
    supabase.auth.getSession().then(({ data }) => {
      console.log('Current session:', data.session);
    });
    
    // Set up polling to continuously check for updates
    const intervalId = setInterval(() => {
      console.log('Polling for profile updates');
      refetch({ cancelRefetch: false });
    }, 2000);
    
    return () => {
      console.log('Cleaning up profile page');
      clearInterval(intervalId);
    };
  }, [refetch]);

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
  if (error) {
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
              {error instanceof Error ? error.message : 'Failed to load profile'}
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
  if (!username && currentUser?.id === profile?.id && !profile.isProfileComplete) {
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
                    href={profile.whatsapp_link || `https://wa.me/${profile.phone_number.replace(/[^0-9]/g, '')}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-flex items-center px-4 py-2 bg-white text-primary font-medium rounded-md hover:bg-opacity-90 transition-colors"
                  >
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
                {/* Introduction Video */}
                {profile.introduction && (
                  <div className="bg-white rounded-lg shadow p-6">
                    <h2 className="text-xl font-semibold mb-4 flex items-center">
                      <Film className="w-5 h-5 mr-2 text-primary" />
                      Introduction
                    </h2>
                    <div className="aspect-video rounded-lg overflow-hidden bg-gray-100">
                      <iframe 
                        src={profile.introduction} 
                        title="Introduction Video"
                        className="w-full h-full"
                        allowFullScreen
                      ></iframe>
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
                          {skill}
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
                          href={`https://instagram.com/${profile.social.instagram}`} 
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
                          <span className="w-5 h-5 mr-2 font-bold text-center">IMDb</span>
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
