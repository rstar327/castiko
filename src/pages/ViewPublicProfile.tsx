import React, { useEffect, useState } from 'react';
import { useParams, Navigate, Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Session } from '@supabase/supabase-js';
import { 
  User, MapPin, Calendar, Languages, 
  Instagram, Facebook, ExternalLink, Briefcase,
  Phone, Film, Clock, Award, ArrowLeft, Share2
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { getYouTubeEmbedUrl, isValidYouTubeUrl } from '@/utils/videoUtils';
import SimpleFooter from '@/components/shared/SimpleFooter';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/auth';
import { toast } from '@/hooks/use-toast';

// Define types to match the database structure
type SocialLinks = {
  facebook?: string;
  instagram?: string;
  imdb?: string;
  website?: string;
}

type ProfileData = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  phone_number: string | null;
  height: string | null;
  location: string | null;
  screen_age_min: number | null;
  screen_age_max: number | null;
  skills: string[] | null;
  languages: string[] | null;
  education: string | null;
  introduction: string | null;
  introduction_video: string | null;
  social: SocialLinks | null;
  is_profile_complete: boolean | null;
  is_profile_public: boolean | null;
  profile_image: string | null;
  photos: string[] | null;
  username: string | null;
  whatsapp_link: string | null;
  date_of_birth: string | null;
}

type ViewPublicProfileProps = {
  isUsernameRoute?: boolean;
}

// Custom hook to check authentication state directly from Supabase
function useDirectAuthCheck() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionData, setSessionData] = useState<Session | null>(null);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const hasSession = !!data.session;
        setIsLoggedIn(hasSession);
        setSessionData(data.session);
      } catch (error) {
        console.error('Error checking authentication:', error);
        setIsLoggedIn(false);
        setSessionData(null);
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, []);

  return { isLoggedIn, isLoading, sessionData };
}

// Utility function to generate a shareable profile URL
export const generateShareableProfileUrl = (username: string | null, userId: string): string => {
  // Base URL for the application (should be configurable per environment)
  const baseUrl = window.location.origin;
  
  // Prefer username-based URLs if available (better for SEO and memorability)
  if (username) {
    return `${baseUrl}/actor/u/${username}`;
  }
  
  // Fall back to ID-based URL if no username is set
  return `${baseUrl}/actor/${userId}`;
};

// Utility function to share profile via browser's share API if available
export const shareProfile = async (name: string, username: string | null, userId: string): Promise<void> => {
  const url = generateShareableProfileUrl(username, userId);
  const title = `${name}'s Actor Profile on Castiko`;
  const text = `Check out ${name}'s actor profile on Castiko!`;
  
  // Use Share API if available (mobile devices, newer browsers)
  if (navigator.share) {
    try {
      await navigator.share({
        title,
        text,
        url
      });
    } catch (error) {
      console.error('Error sharing profile:', error);
      // Fallback to clipboard if share fails
      copyToClipboard(url);
    }
  } else {
    // Fallback for browsers without share API
    copyToClipboard(url);
  }
};

// Helper function to copy URL to clipboard
const copyToClipboard = (text: string): void => {
  navigator.clipboard.writeText(text)
    .then(() => {
      toast({
        title: "Link copied!",
        description: "Share this link with anyone to show your public profile.",
      });
    })
    .catch(err => {
      console.error('Failed to copy:', err);
      toast({
        title: "Failed to copy link",
        description: "Please try again or manually copy the URL.",
        variant: "destructive",
      });
    });
};

export default function ViewPublicProfile({ isUsernameRoute = false }: ViewPublicProfileProps) {
  // For username-based route, we use the username param; otherwise use the id param
  const { id, username } = useParams<{ id: string; username: string }>();
  const [activeTab, setActiveTab] = React.useState('about');
  const [profileId, setProfileId] = React.useState<string | null>(isUsernameRoute ? null : id || null);
  
  // Auth handling - prioritize direct Supabase check for reliability
  const { isLoggedIn, isLoading: authLoading, sessionData } = useDirectAuthCheck();
  const auth = useAuth();
  
  // Use direct auth check as the primary source of truth
  const isUserAuthenticated = isLoggedIn;
  
  // Silently log auth state without warnings
  React.useEffect(() => {
    // Simple debug log without warnings
    if (process.env.NODE_ENV === 'development') {
      console.log('Auth state:', { 
        directCheck: isLoggedIn,
        contextAuth: auth.isAuthenticated,
        sessionData: sessionData ? 'exists' : 'none'
      });
    }
  }, [isLoggedIn, auth.isAuthenticated, sessionData]);
  
  const navigate = useNavigate();
  
  // Simple navigation function that works on all devices
  const safeNavigate = (path: string) => {
    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    
    if (isMobile) {
      // On mobile, direct navigation is most reliable
      window.location.href = path;
    } else {
      // On desktop, use React Router's navigate
      navigate(path);
    }
  };
  
  // Handle button clicks consistently
  const handleButtonClick = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    safeNavigate(path);
  };
  
  // Function to safely navigate back
  const handleBackToProfile = (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    
    // Check if there's a previous page in the navigation stack
    if (window.history.length > 1) {
      try {
        navigate(-1);
      } catch (error) {
        // If navigate(-1) fails, fall back to direct navigation
        safeNavigate('/my-profile');
      }
    } else {
      // If no previous page, go to the my-profile page
      safeNavigate('/my-profile');
    }
  };
  
  // Function to handle profile sharing
  const handleShareProfile = () => {
    if (!profile) return;
    
    const fullName = `${profile.first_name || ''} ${profile.last_name || ''}`.trim();
    shareProfile(fullName, profile.username, profile.id);
  };
  
  // Query to get the user ID from a username route
  const { data: userIdData, isLoading: isLoadingUserId, error: userIdError } = useQuery<string, Error>({
    queryKey: ['username-to-id', username],
    queryFn: async () => {
      if (!username) throw new Error('Username is required');

      const { data, error } = await supabase
        .from('profiles')
        .select('id, first_name, last_name')
        .eq('username', username)
        .eq('is_profile_public', true)
        .single();

      if (error) throw error;
      if (!data) throw new Error('Profile not found');

      console.log('Successfully found ID for username:', username, data.id);
      setProfileId(data.id);
      return data.id;
    },
    enabled: isUsernameRoute && !!username,
    refetchOnWindowFocus: false,
    staleTime: Infinity,
    retry: false,
  });

  // Main profile data query - uses profileId from either direct route or username lookup
  const { data: profile, isLoading: isLoadingProfile, error: profileError } = useQuery<ProfileData, Error>({
    queryKey: ['actor-profile', profileId],
    queryFn: async () => {
      if (!profileId) throw new Error('Profile ID not found');

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', profileId)
        .eq('is_profile_public', true)
        .single();

      if (error) throw error;
      if (!data) throw new Error('Profile not found');

      // Normalize the data to ensure all fields are properly typed
      const profileData: ProfileData = {
        id: data.id,
        first_name: data.first_name || '',
        last_name: data.last_name || '',
        phone_number: data.phone_number || '',
        height: data.height || '',
        location: data.location || '',
        screen_age_min: data.screen_age_min || 0,
        screen_age_max: data.screen_age_max || 0,
        skills: Array.isArray(data.skills) 
          ? data.skills 
          : typeof data.skills === 'string' 
            ? (data.skills as string).split(',').map((s: string) => s.trim()) 
            : [],
        languages: Array.isArray(data.languages) 
          ? data.languages 
          : typeof data.languages === 'string' 
            ? (data.languages as string).split(',').map((s: string) => s.trim()) 
            : [],
        education: data.education || '',
        introduction: data.introduction || '',
        introduction_video: data.introduction_video || '',
        social: data.social as SocialLinks || {},
        is_profile_complete: !!data.is_profile_complete,
        is_profile_public: !!data.is_profile_public,
        profile_image: data.profile_image || '',
        photos: Array.isArray(data.photos) ? data.photos : [],
        username: data.username || '',
        whatsapp_link: data.whatsapp_link || '',
        date_of_birth: data.date_of_birth || '',
      };

      console.log('Successfully fetched profile data:', profileData);
      return profileData;
    },
    enabled: !!profileId,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    staleTime: Infinity,
    retry: false,
  });

  // Combined loading state
  const isLoading = (isUsernameRoute && isLoadingUserId) || isLoadingProfile;
  
  // Combined error state
  const error = userIdError || profileError;

  // If we're on a username route but found the ID, redirect to the ID-based URL for better SEO
  if (isUsernameRoute && userIdData && !isLoadingProfile && !profileError) {
    return <Navigate to={`/actor/${userIdData}`} replace />;
  }

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-4 sm:py-8">
        <PublicProfileSkeleton />
      </div>
    );
  }

  if (error || !profile) {
    console.error('Error loading profile:', error);
    return (
      <div className="container mx-auto px-4 py-4 sm:py-8">
        <Card>
          <CardContent className="p-6 text-center">
            <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <User className="w-10 h-10 text-blue-500" />
            </div>
            <h2 className="text-2xl font-bold mb-2">Profile Not Found</h2>
            <p className="text-gray-600">
              This profile is either private or does not exist.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Initialize profile name for avatar fallback
  const initials = `${profile.first_name?.[0] || ''}${profile.last_name?.[0] || ''}`;

  return (
    <>
      {/* Floating button for authenticated users - positioned outside the main container */}
      {isUserAuthenticated && (
        <div className="fixed top-4 sm:top-6 right-4 sm:right-6 z-50">
          <Button 
            onClick={(e) => handleBackToProfile(e)}
            className="bg-blue-600 hover:bg-blue-700 text-white shadow-md flex items-center gap-2 px-4 py-2"
          >
            <ArrowLeft size={18} />
            Back to Profile
          </Button>
        </div>
      )}
      
      {/* Main content with padding at the top on mobile when button is present */}
      <div className="container mx-auto px-4 py-4 sm:py-8 relative">
        <div className={isUserAuthenticated ? "mt-12 sm:mt-6 md:mt-8" : ""}>
          {/* Welcome banner for non-authenticated users */}
          {!isUserAuthenticated && (
            <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 mb-6 flex items-center">
              <div className="text-blue-600 mr-3">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="12" y1="16" x2="12" y2="12"></line>
                  <line x1="12" y1="8" x2="12.01" y2="8"></line>
                </svg>
              </div>
              <div>
                <h4 className="font-semibold text-blue-800">Welcome to Castiko!</h4>
                <p className="text-sm text-blue-700">
                  You're viewing a public actor profile. Feel free to browse - no login required. 
                  <Link to="/signup" className="ml-1 font-medium underline">Sign up</Link> to create your own profile.
                </p>
              </div>
            </div>
          )}
          
          {/* Debug section is hidden but code still executes for the auth checks */}
          <div className="hidden">
            {/* We run the auth checks in the useEffect hooks above but don't show UI */}
            {/* This section can be uncommented for debugging if needed */}
            {/* 
            <div className="mb-3 p-2 bg-gray-100 rounded">
              <div className="text-sm text-gray-700 mb-2">Debug section (remove for production)</div>
              <Button 
                onClick={() => console.log('Auth state:', { directCheck: isLoggedIn, sessionExists: !!sessionData })}
                className="bg-gray-600 text-white mb-2 mr-2"
                size="sm"
              >
                Log Auth State
              </Button>
              <Button 
                onClick={handleBackToProfile}
                className="bg-green-600 text-white mb-2"
                size="sm"
              >
                Test Navigation
              </Button>
              <div className="text-xs text-gray-500">
                Direct auth: {authLoading ? 'Loading...' : (isLoggedIn ? 'Logged in' : 'Not logged in')}
              </div>
            </div>
            */}
      </div>
      
      <div className="flex flex-col lg:flex-row gap-4 sm:gap-6">
        {/* Left Column - Profile Summary */}
        <div className="w-full lg:w-1/3">
          <Card className="mb-4">
            <CardHeader className="relative pb-0">
              <div className="flex flex-col">
                <div className="flex items-start gap-3 sm:gap-4">
                  <Avatar className="h-20 w-20 sm:h-24 sm:w-24">
                    <AvatarImage src={profile.profile_image || undefined} alt={`${profile.first_name} ${profile.last_name}`} />
                    <AvatarFallback className="text-xl">{initials}</AvatarFallback>
                  </Avatar>
                  <div>
                    <CardTitle className="text-xl sm:text-2xl font-bold text-left">
                      {profile.first_name} {profile.last_name}
                    </CardTitle>
                    {profile.location && (
                      <div className="flex items-center text-gray-500 mt-1">
                        <MapPin className="h-4 w-4 mr-1" />
                        <span>{profile.location}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="space-y-4 sm:space-y-6">
                {profile.date_of_birth && (
                  <div>
                    <h3 className="text-sm font-medium text-gray-500 text-left">Date of Birth</h3>
                    <p className="flex items-center mt-1">
                      <Calendar className="h-4 w-4 mr-2 text-gray-400" />
                      {profile.date_of_birth}
                    </p>
                  </div>
                )}
                
                <div>
                  <h3 className="text-sm font-medium text-gray-500 text-left">Screen Age Range</h3>
                  <p className="flex items-center mt-1">
                    <Clock className="h-4 w-4 mr-2 text-gray-400" />
                    {profile.screen_age_min} - {profile.screen_age_max} years
                  </p>
                </div>
                
                <div>
                  <h3 className="text-sm font-medium text-gray-500 text-left">Height</h3>
                  <p className="flex items-center mt-1">
                    <User className="h-4 w-4 mr-2 text-gray-400" />
                    {profile.height}
                  </p>
                </div>
                
                <div>
                  <h3 className="text-sm font-medium text-gray-500 text-left">Contact</h3>
                  <div className="mt-2 space-y-2">
                        {/* Phone number removed for privacy and simplification */}
                    {profile.whatsapp_link && (
                      <a 
                        href={profile.whatsapp_link} 
                        className="flex items-center text-green-600 hover:underline"
                        target="_blank" 
                        rel="noopener noreferrer"
                      >
                        <svg className="h-4 w-4 mr-2" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                        </svg>
                        Chat on WhatsApp
                      </a>
                    )}
                    {profile.phone_number && !profile.whatsapp_link && (
                      <a 
                        href={`https://wa.me/${profile.phone_number.replace(/\D/g, '')}`}
                        className="flex items-center text-green-600 hover:underline"
                        target="_blank" 
                        rel="noopener noreferrer"
                      >
                        <svg className="h-4 w-4 mr-2" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                        </svg>
                        Chat on WhatsApp
                      </a>
                    )}
                  </div>
                </div>
                
                {profile.social && Object.values(profile.social).some(v => v) && (
                  <div>
                    <h3 className="text-sm font-medium text-gray-500 text-left">Social Media</h3>
                    <div className="flex gap-3 mt-2">
                      {profile.social.instagram && (
                        <a 
                          href={`https://instagram.com/${profile.social.instagram}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-pink-600 hover:text-pink-700"
                        >
                          <Instagram className="h-5 w-5" />
                        </a>
                      )}
                      {profile.social.facebook && (
                        <a 
                          href={`https://facebook.com/${profile.social.facebook}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:text-blue-700"
                        >
                          <Facebook className="h-5 w-5" />
                        </a>
                      )}
                      {profile.social.imdb && (
                        <a 
                          href={`https://www.imdb.com/name/${profile.social.imdb}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-yellow-600 hover:text-yellow-700"
                        >
                          <Film className="h-5 w-5" />
                        </a>
                      )}
                      {profile.social.website && (
                        <a 
                          href={profile.social.website} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-gray-600 hover:text-gray-700"
                        >
                          <ExternalLink className="h-5 w-5" />
                        </a>
                      )}
                    </div>
                  </div>
                )}
                    
                    {/* Share Profile Button */}
                    <div className="mt-4 pt-2 border-t border-gray-100">
                      <Button 
                        onClick={handleShareProfile}
                        variant="outline" 
                        className="w-full flex items-center justify-center gap-2"
                      >
                        <Share2 className="h-4 w-4" />
                        Share this profile
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              {/* Information for non-authenticated users */}
              {!isUserAuthenticated && (
                <Card className="mb-4 border border-blue-100 bg-blue-50">
                  <CardContent className="p-4">
                    <div className="flex items-start">
                      <div className="text-blue-600 mr-2 mt-1">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="10"></circle>
                          <line x1="12" y1="16" x2="12" y2="12"></line>
                          <line x1="12" y1="8" x2="12.01" y2="8"></line>
                        </svg>
                      </div>
                      <div className="text-sm text-blue-700">
                        <p>You're viewing a public profile. Sign up to create your own profile and connect with actors.</p>
                      </div>
              </div>
            </CardContent>
          </Card>
              )}
        </div>

        {/* Right Column - Detailed Information */}
        <div className="w-full lg:w-2/3">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-3 mb-4">
              <TabsTrigger value="about" className="text-xs sm:text-sm px-1 sm:px-2">About</TabsTrigger>
              <TabsTrigger value="skills" className="text-xs sm:text-sm px-1 sm:px-2">Skills & Languages</TabsTrigger>
              <TabsTrigger value="media" className="text-xs sm:text-sm px-1 sm:px-2">Media</TabsTrigger>
            </TabsList>
            
            {/* About Tab */}
            <TabsContent value="about">
              <Card>
                <CardHeader className="pb-2 sm:pb-4">
                  <CardTitle className="text-left text-lg sm:text-xl">About Me</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 sm:space-y-6">
                  {profile.education && (
                    <div>
                      <h3 className="text-base font-medium text-left flex items-center gap-2">
                        <Briefcase className="h-4 w-4" />
                        Education & Training
                      </h3>
                      <p className="mt-2 text-gray-700 text-left text-sm sm:text-base">{profile.education}</p>
                    </div>
                  )}
                  
                  <Separator />
                  
                  {profile.introduction && (
                    <div>
                      <h3 className="text-base font-medium text-left flex items-center gap-2">
                        <User className="h-4 w-4" />
                        Introduction
                      </h3>
                      <p className="mt-2 text-gray-700 text-left text-sm sm:text-base">
                        {profile.introduction}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
            
            {/* Skills Tab */}
            <TabsContent value="skills">
              <Card>
                <CardHeader className="pb-2 sm:pb-4">
                  <CardTitle className="text-lg sm:text-xl">Skills & Languages</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 sm:space-y-6">
                  {profile.skills && profile.skills.length > 0 && (
                    <div>
                      <h3 className="text-base font-medium flex items-center gap-2 mb-2 sm:mb-3">
                        <Award className="h-4 w-4" />
                        Skills
                      </h3>
                      <div className="flex flex-wrap gap-1 sm:gap-2">
                        {profile.skills.map((skill, index) => (
                          <Badge key={index} variant="secondary" className="px-2 sm:px-3 py-1 text-xs sm:text-sm">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  <Separator />
                  
                  {profile.languages && profile.languages.length > 0 && (
                    <div>
                      <h3 className="text-base font-medium flex items-center gap-2 mb-2 sm:mb-3">
                        <Languages className="h-4 w-4" />
                        Languages
                      </h3>
                      <div className="flex flex-wrap gap-1 sm:gap-2">
                        {profile.languages.map((language, index) => (
                          <Badge key={index} variant="outline" className="px-2 sm:px-3 py-1 text-xs sm:text-sm">
                            {language}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
            
            {/* Media Tab */}
            <TabsContent value="media">
              <Card>
                <CardHeader className="pb-2 sm:pb-4">
                  <CardTitle className="text-lg sm:text-xl">Media & Gallery</CardTitle>
                </CardHeader>
                <CardContent>
                  {profile.introduction_video && typeof profile.introduction_video === 'string' && isValidYouTubeUrl(profile.introduction_video) && (
                    <div className="mb-4 sm:mb-6">
                      <h3 className="text-base font-medium mb-2 sm:mb-3">Introduction Video</h3>
                      <div className="aspect-video bg-gray-100 rounded-md">
                        <iframe
                          className="w-full h-full rounded-md"
                          src={getYouTubeEmbedUrl(profile.introduction_video)}
                          title="Introduction Video"
                          allowFullScreen
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        />
                      </div>
                    </div>
                  )}
                  
                  {/* Photos */}
                  {profile.photos && profile.photos.length > 0 && (
                    <div>
                      <h3 className="text-base font-medium mb-2 sm:mb-3">Photos & Headshots</h3>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-2 sm:gap-4">
                        {profile.photos.map((photo, index) => (
                          <div key={index} className="aspect-square bg-gray-100 rounded-md overflow-hidden">
                            <img 
                              src={photo} 
                              alt={`${profile.first_name} ${profile.last_name} - Photo ${index + 1}`}
                              className="w-full h-full object-cover" 
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {(!profile.photos || profile.photos.length === 0) && 
                   !(profile.introduction_video && typeof profile.introduction_video === 'string' && isValidYouTubeUrl(profile.introduction_video)) && (
                    <div className="text-center py-6">
                      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                        <Film className="h-8 w-8 text-gray-400" />
                      </div>
                      <h3 className="text-lg font-medium mb-1">No Media Available</h3>
                      <p className="text-gray-500 text-sm">This profile doesn't have any photos or videos</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
          
          {/* Call to action button for all users */}
          <div className="my-8 text-center">
            <Card className="py-6 px-4 border-2 border-blue-100 shadow-md">
              <CardContent className="flex flex-col items-center space-y-4">
                <h3 className="text-xl font-semibold text-blue-700">Looking to showcase your talent?</h3>
                <p className="text-gray-600">Create your own actor profile on Castiko and share your link with anyone.</p>
                {isUserAuthenticated ? (
                  <Button 
                    onClick={(e) => handleButtonClick(e, '/my-profile')}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-md text-base sm:text-lg font-medium"
                  >
                    Go to My Profile
                  </Button>
                ) : (
                  <div className="space-y-4 w-full">
                    <Button asChild className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-md text-base sm:text-lg font-medium w-full sm:w-auto">
                      <Link to="/signup">Get your own Castiko profile</Link>
                    </Button>
                    <p className="text-sm text-gray-500">
                      Castiko helps actors showcase their talents and get discovered.<br />
                      <span className="text-blue-600">No login required to view public profiles.</span>
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
          
      <SimpleFooter />
    </div>
      </div>
    </>
  );
}

function PublicProfileSkeleton() {
  return (
    <div className="flex flex-col lg:flex-row gap-4 sm:gap-6 animate-pulse">
      {/* Left Column Skeleton */}
      <div className="w-full lg:w-1/3">
        <div className="bg-white rounded-lg shadow p-4 sm:p-6 mb-4">
          <div className="flex items-start gap-3 sm:gap-4">
            <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-full bg-gray-200"></div>
            <div>
              <div className="h-5 sm:h-6 w-32 sm:w-40 bg-gray-200 rounded mb-2"></div>
              <div className="h-4 w-24 sm:w-32 bg-gray-200 rounded"></div>
            </div>
          </div>
          
          <div className="space-y-3 sm:space-y-4 mt-4 sm:mt-6">
            <div>
              <div className="h-3 sm:h-4 w-24 sm:w-28 bg-gray-200 rounded mb-2"></div>
              <div className="h-4 sm:h-5 w-28 sm:w-36 bg-gray-200 rounded"></div>
            </div>
            <div>
              <div className="h-3 sm:h-4 w-16 sm:w-20 bg-gray-200 rounded mb-2"></div>
              <div className="h-4 sm:h-5 w-24 sm:w-32 bg-gray-200 rounded"></div>
            </div>
            <div>
              <div className="h-3 sm:h-4 w-20 sm:w-24 bg-gray-200 rounded mb-2"></div>
              <div className="h-4 sm:h-5 w-32 sm:w-40 bg-gray-200 rounded mb-1"></div>
              <div className="h-4 sm:h-5 w-28 sm:w-36 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column Skeleton */}
      <div className="w-full lg:w-2/3">
        <div className="grid w-full grid-cols-3 gap-1 sm:gap-2 mb-4">
          <div className="h-8 sm:h-10 bg-gray-200 rounded"></div>
          <div className="h-8 sm:h-10 bg-gray-200 rounded"></div>
          <div className="h-8 sm:h-10 bg-gray-200 rounded"></div>
        </div>
        
        <div className="bg-white rounded-lg shadow p-4 sm:p-6">
          <div className="h-5 sm:h-6 w-32 sm:w-40 bg-gray-200 rounded mb-4"></div>
          <div className="space-y-3 sm:space-y-4">
            <div className="h-16 sm:h-20 w-full bg-gray-200 rounded"></div>
            <div className="h-3 sm:h-4 w-3/4 bg-gray-200 rounded"></div>
            <div className="h-3 sm:h-4 w-1/2 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    </div>
  );
} 