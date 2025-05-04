import React, { useEffect, useState } from 'react';
import { useParams, Navigate, Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Session } from '@supabase/supabase-js';
import { 
  User, MapPin, Calendar, Languages, 
  Instagram, Facebook, ExternalLink, Briefcase,
  Phone, Film, Clock, Award, ArrowLeft, Share2, Heart,
  Home, Menu, X
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { getYouTubeEmbedUrl, isValidYouTubeUrl } from '@/utils/videoUtils';
import SimpleFooter from '@/components/shared/SimpleFooter';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/auth';
import { toast } from '@/hooks/use-toast';
import { extractSkillName } from '@/services/skills.service';
import ImdbLogo from '@/components/ui/ImdbLogo';
import type { UserProfile } from '@/context/auth/types';
import { sendProfileViewNotification, triggerProfileViewNotification } from '@/services/notificationService';

// Define types to match the database structure
type SocialLinks = {
  facebook?: string;
  instagram?: string;
  imdb?: string;
  website?: string;
}

type VideoItem = {
  platform: string;
  url: string;
};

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
  additional_videos: VideoItem[] | null;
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

// Animation wrapper component for sections
const Section = ({ children }: { children: React.ReactNode }) => (
  <div
    className="mb-8"
  >
    {children}
  </div>
);

// Custom hook to check authentication state directly from Supabase
function useDirectAuthCheck() {
  const [isLoggedIn, setIsLoggedIn] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false); // Changed to start with false to avoid unnecessary loading state
  const [sessionData, setSessionData] = React.useState<Session | null>(null);

  React.useEffect(() => {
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

// Utility function to generate a proper WhatsApp link
const generateWhatsAppLink = (phoneNumber: string | null): string => {
  if (!phoneNumber) return '';
  
  // Remove any non-digit characters from the phone number
  const cleanNumber = phoneNumber.replace(/\D/g, '');
  
  // Ensure the phone number has proper international format
  // If the number doesn't start with +, assume it needs a country code
  const formattedNumber = cleanNumber.startsWith('00') 
    ? cleanNumber.substring(2) // Remove leading 00 if present
    : cleanNumber.startsWith('+') 
      ? cleanNumber.substring(1) // Remove leading + if present
      : cleanNumber;
      
  // Create WhatsApp web link with a default message
  const defaultMessage = encodeURIComponent('Hello, I found your profile on Castiko!');
  return `https://wa.me/${formattedNumber}?text=${defaultMessage}`;
};

// Validate and fix WhatsApp links
const validateWhatsAppLink = (link: string | null): string => {
  if (!link) return '';
  
  // Default message for WhatsApp
  const defaultMessage = encodeURIComponent('Hello, I found your profile on Castiko!');
  
  try {
    // Check if it's already a valid WhatsApp link
    if (link.startsWith('https://wa.me/')) {
      // If it doesn't have a text parameter, add our default message
      if (!link.includes('?text=')) {
        const phoneNumber = link.replace('https://wa.me/', '').split('?')[0];
        return `https://wa.me/${phoneNumber}?text=${defaultMessage}`;
      }
      return link;
    }
    
    if (link.startsWith('https://api.whatsapp.com/send') ||
        link.startsWith('https://web.whatsapp.com/')) {
      return link;
    }
    
    // If it looks like a phone number, format it correctly
    if (/^[+\d\s()-]+$/.test(link)) {
      return generateWhatsAppLink(link);
    }
    
    // If it's another URL format, try to extract the phone number
    const url = new URL(link);
    if (url.pathname.includes('send') && url.searchParams.has('phone')) {
      const phone = url.searchParams.get('phone');
      if (phone) return generateWhatsAppLink(phone);
    }
    
    // Return original link if we can't determine how to fix it
    return link;
  } catch (e) {
    // If not a valid URL, treat as a phone number
    if (/^[+\d\s()-]+$/.test(link)) {
      return generateWhatsAppLink(link);
    }
    
    // Return a safe fallback
    return '';
  }
};

// Add new interface for profile view notification
interface ProfileViewNotification {
  user_id: string;
  title: string;
  message: string;
  type: string;
  read?: boolean;
}

// Function to create a profile view notification
const createProfileViewNotification = async (
  profileOwnerId: string, 
  currentUser: UserProfile | null, 
  isAuthenticated: boolean
) => {
  try {
    console.log('Creating profile view notification:', {
      profileOwnerId,
      isAuthenticated,
      viewerIsLoggedIn: !!currentUser,
      viewerId: currentUser?.id || 'anonymous'
    });
    
    // Skip sending notification if viewing your own profile
    if (isAuthenticated && currentUser?.id === profileOwnerId) {
      console.log('User is viewing their own profile, skipping notification');
      return false;
    }
    
    // Get viewer name for authenticated users
    let viewerName = 'Someone';
    if (isAuthenticated && currentUser) {
      viewerName = 
        currentUser.user_metadata?.firstName ||
        currentUser.user_metadata?.full_name ||
        currentUser.email || 
        'A registered user';
      
      console.log('Authenticated viewer name:', viewerName);
    } else {
      console.log('Anonymous viewer');
    }
    
    // Try multiple methods to ensure notification is created
    let result = null;
    
    // Method 1: Use the enhanced service function first (which now has its own fallbacks)
    try {
      console.log('Attempting method 1: enhanced service function');
      result = await sendProfileViewNotification(
        profileOwnerId,
        isAuthenticated && currentUser ? currentUser.id : 'anonymous', 
        viewerName
      );
      console.log('Method 1 result:', !!result);
    } catch (err) {
      console.error('Method 1 failed:', err);
    }
    
    // If Method 1 failed, try direct trigger function
    if (!result) {
      try {
        console.log('Attempting method 2: direct trigger function');
        result = await triggerProfileViewNotification(profileOwnerId, viewerName);
        console.log('Method 2 result:', !!result);
      } catch (err) {
        console.error('Method 2 failed:', err);
      }
    }
    
    // If that failed too, try direct insert as last resort
    if (!result) {
      try {
        console.log('Attempting method 3: direct insert');
        const { data, error } = await supabase
          .from('notifications')
          .insert({
            user_id: profileOwnerId,
            title: 'Profile View',
            message: `${viewerName} viewed your profile`,
            type: 'info',
            read: false,
            metadata: {
              viewer_id: isAuthenticated && currentUser ? currentUser.id : 'anonymous',
              viewer_name: viewerName,
              timestamp: new Date().toISOString()
            }
          })
          .select()
          .single();
          
        result = !error && data;
        console.log('Method 3 result:', !!result, error ? error.message : '');
      } catch (err) {
        console.error('Method 3 failed:', err);
      }
    }
    
    // If all the above failed, try RPC function
    if (!result) {
      try {
        console.log('Attempting method 4: RPC function');
        const { data, error } = await supabase.rpc('track_profile_view', {
          profile_id_param: profileOwnerId,
          viewer_id_param: isAuthenticated && currentUser ? currentUser.id : null,
          viewer_name_param: viewerName,
          is_anonymous: !isAuthenticated || !currentUser
        });
        
        result = !error && data?.success;
        console.log('Method 4 result:', !!result, error ? error.message : '');
      } catch (err) {
        console.error('Method 4 failed:', err);
      }
    }
    
    // Final fallback - absolute last resort
    if (!result) {
      try {
        console.log('Attempting method 5: minimal direct insert');
        const { error } = await supabase
          .from('notifications')
          .insert({
            user_id: profileOwnerId,
            title: 'Profile View',
            message: 'Someone viewed your profile',
            type: 'info',
            read: false
          });
          
        result = !error;
        console.log('Method 5 result:', !!result, error ? error.message : '');
      } catch (err) {
        console.error('Method 5 failed:', err);
      }
    }
    
    if (result) {
      console.log('Profile view notification created successfully');
      return true;
    } else {
      console.error('All notification methods failed');
      return false;
    }
  } catch (error) {
    console.error('Failed to create profile view notification:', error);
    return false;
  }
};

export default function ViewPublicProfile({ isUsernameRoute = false }: ViewPublicProfileProps) {
  // For username-based route, we use the username param; otherwise use the id param
  const { id, username } = useParams();
  const [profileId, setProfileId] = React.useState<string | null>(isUsernameRoute ? null : id || null);
  
  // State to control burger menu
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);
  
  // Add state to track if notification has been sent
  const [notificationSent, setNotificationSent] = useState(false);
  
  // Auth handling - prioritize direct Supabase check for reliability but don't block UI on it
  const { isLoggedIn, isLoading: authLoading, sessionData } = useDirectAuthCheck();
  const auth = useAuth();
  
  // Use direct auth check as the primary source of truth
  const isUserAuthenticated = isLoggedIn;
  
  // Toggle menu function
  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };
  
  // Close menu function
  const closeMenu = () => {
    setIsMenuOpen(false);
  };
  
  // Close menu when clicking outside or pressing Escape
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const menu = document.getElementById('burger-menu');
      const menuButton = document.getElementById('menu-button');
      
      if (menu && !menu.contains(event.target as Node) && 
          menuButton && !menuButton.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    
    const handleEscapeKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
      }
    };

    if (isMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleEscapeKey);
    }
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscapeKey);
    };
  }, [isMenuOpen]);
  
  // Silently log auth state without warnings - only in development
  React.useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log('Auth state (no impact on page access):', { 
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
  
  // Function to safely navigate back - simpler version that works for any user
  const handleBackToProfile = (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    
    // Check if there's a previous page in the navigation stack
    if (window.history.length > 1) {
      try {
        navigate(-1);
      } catch (error) {
        // If navigate(-1) fails, fall back to direct navigation to home
        safeNavigate('/');
      }
    } else {
      // If no previous page, go to the home page
      safeNavigate('/');
    }
  };
  
  // Function to handle profile sharing
  const handleShareProfile = () => {
    if (!profile) return;
    
    const fullName = `${profile.first_name || ''} ${profile.last_name || ''}`.trim();
    shareProfile(fullName, profile.username, profile.id);
  };
  
  // Query to get the user ID from a username route - works for all users
  const { data: userIdData, isLoading: isLoadingUserId, error: userIdError } = useQuery<string, Error>({
    queryKey: ['username-to-id', username],
    queryFn: async () => {
      if (!username) throw new Error('Username is required');

      // This query is accessible to any user - no authentication required
      const { data, error } = await supabase
        .from('profiles')
        .select('id, first_name, last_name')
        .eq('username', username)
        .eq('is_profile_public', true)
        .single();

      if (error) {
        console.error('Error fetching profile by username:', error);
        throw new Error('Profile not found or not public');
      }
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
  // Works for any user - authenticated or not
  const { data: profile, isLoading: isLoadingProfile, error: profileError } = useQuery<ProfileData, Error>({
    queryKey: ['actor-profile', profileId],
    queryFn: async () => {
      if (!profileId) throw new Error('Profile ID not found');

      // This query is accessible to any user - no authentication required
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', profileId)
        .eq('is_profile_public', true)
        .single();

      if (error) {
        console.error('Error fetching profile by ID:', error);
        throw new Error('Profile not found or not public');
      }
      if (!data) throw new Error('Profile not found');

      // Normalize the data to ensure all fields are properly typed
      type ProfileDataWithExtras = typeof data & {
        introduction_video?: string;
        additional_videos?: VideoItem[];
        date_of_birth?: string;
      };
      
      const dataWithExtras = data as ProfileDataWithExtras;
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
        introduction_video: dataWithExtras.introduction_video || '',
        additional_videos: Array.isArray(dataWithExtras.additional_videos) 
          ? dataWithExtras.additional_videos 
          : [],
        social: data.social as SocialLinks || {},
        is_profile_complete: !!data.is_profile_complete,
        is_profile_public: !!data.is_profile_public,
        profile_image: data.profile_image || '',
        photos: Array.isArray(data.photos) ? data.photos : [],
        username: data.username || '',
        whatsapp_link: data.whatsapp_link || '',
        date_of_birth: dataWithExtras.date_of_birth || '',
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

  // Add new useEffect to send notification when profile is loaded
  React.useEffect(() => {
    // Only send notification once when profile is loaded and if not already sent
    if (profile && !notificationSent) {
      console.log('Attempting to send profile view notification...');
      
      // Get current user or null if not authenticated
      const currentUserObj = auth.user || null;
      const viewerName = currentUserObj ? 
        (currentUserObj.user_metadata?.firstName || 
         currentUserObj.user_metadata?.full_name || 
         currentUserObj.email || 
         'A registered user') : 'Someone';
      
      // First try the track_profile_view RPC function (most reliable)
      supabase.rpc('track_profile_view', {
        profile_id_param: profile.id,
        viewer_id_param: currentUserObj?.id || null,
        viewer_name_param: viewerName,
        is_anonymous: !currentUserObj
      }).then(({ data, error }) => {
        if (error) {
          console.error('Failed to track profile view with RPC:', error);
          // Fallback to the regular notification method
          return createProfileViewNotification(profile.id, currentUserObj, isUserAuthenticated);
        } else {
          console.log('Profile view tracked successfully with RPC:', data);
          setNotificationSent(true);
          return true;
        }
      }).catch(err => {
        console.error('Error tracking profile view:', err);
        // Fallback to the regular notification method
        return createProfileViewNotification(profile.id, currentUserObj, isUserAuthenticated);
      }).then(success => {
        if (success) {
          setNotificationSent(true);
        }
      });
    }
  }, [profile, notificationSent, isUserAuthenticated, auth.user]);
  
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
    
    // Determine specific error message based on the error
    let errorTitle = "Profile Not Found";
    let errorMessage = "This profile is either private or does not exist.";
    
    if (error instanceof Error) {
      if (error.message.includes("not public")) {
        errorTitle = "Private Profile";
        errorMessage = "This profile is set to private by the user.";
      } else if (error.message.includes("not found")) {
        errorTitle = "Profile Not Found";
        errorMessage = "The requested profile could not be found.";
      }
    }
    
    return (
      <div className="container mx-auto px-4 py-4 sm:py-8">
        <Card>
          <CardContent className="p-6 text-center">
            <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <User className="w-10 h-10 text-blue-500" />
            </div>
            <h2 className="text-2xl font-bold mb-2">{errorTitle}</h2>
            <p className="text-gray-600">
              {errorMessage}
            </p>
            <div className="mt-6">
              <Link to="/" className="text-purple-800 hover:underline">
                Return to Home
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Initialize profile name for avatar fallback
  const initials = `${profile.first_name?.[0] || ''}${profile.last_name?.[0] || ''}`;

  return (
    <div className="font-catamaran bg-[#f6f6f4] text-[#2b2b2b] min-h-screen">
      {/* Header with back button and menu */}
      <div className="bg-purple-800 text-white p-4 flex justify-between items-center relative">
        {/* Simple back button that works for all users */}
        <Link to="/"
          className="text-2xl p-2 -m-2 rounded-full hover:bg-purple-700 transition-colors"
          aria-label="Go back to home"
        >
          <ArrowLeft size={24} />
        </Link>
        <button 
          onClick={toggleMenu} 
          className="p-2 -m-2 rounded-full hover:bg-purple-700 transition-colors focus:outline-none"
          id="menu-button"
          aria-label={isMenuOpen ? "Close menu" : "Open menu"}
        >
          {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
        
        {/* Burger Menu Dropdown for all users */}
        {isMenuOpen && (
          <div 
            id="burger-menu"
            className="absolute top-full right-0 mt-1 bg-white rounded-md shadow-lg py-2 w-64 max-w-[90vw] z-50 border border-gray-200 animate-in fade-in slide-in-from-top-5 duration-200"
          >
            <div className="px-4 py-2 border-b border-gray-100">
              <h3 className="font-semibold" style={{ color: "#780177" }}>Castiko Menu</h3>
            </div>
            
            <Link 
              to="/" 
              className="flex items-center px-4 py-3 hover:bg-gray-100 transition-colors duration-200"
              onClick={closeMenu}
              style={{ color: "#780177" }}
            >
              <Home size={18} className="mr-3" style={{ color: "#780177" }} />
              <span>Home</span>
            </Link>
            
            {/* Show login/signup for non-authenticated users */}
            {!isUserAuthenticated && (
              <>
                <Link 
                  to="/signup" 
                  className="flex items-center px-4 py-3 hover:bg-gray-100 transition-colors duration-200 font-medium"
                  onClick={closeMenu}
                  style={{ color: "#780177" }}
                >
                  <User size={18} className="mr-3" style={{ color: "#780177" }} />
                  <span>Create Your Profile</span>
                </Link>
                <Link 
                  to="/login" 
                  className="flex items-center px-4 py-3 hover:bg-gray-100 transition-colors duration-200"
                  onClick={closeMenu}
                  style={{ color: "#780177" }}
                >
                  <User size={18} className="mr-3" style={{ color: "#780177" }} />
                  <span>Login</span>
                </Link>
              </>
            )}
            
            {/* Show profile link for authenticated users */}
            {isUserAuthenticated && (
              <Link 
                to="/my-profile" 
                className="flex items-center px-4 py-3 hover:bg-gray-100 transition-colors duration-200 font-medium"
                onClick={closeMenu}
                style={{ color: "#780177" }}
              >
                <User size={18} className="mr-3" style={{ color: "#780177" }} />
                <span>My Profile</span>
              </Link>
            )}
          </div>
        )}
      </div>
      
      <div className="max-w-4xl mx-auto px-4 py-6">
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
          
        {/* Profile Header Section */}
        <Section>
          <div className="flex flex-col items-center mb-6">
            {/* Square Profile Image - maintain width but make it square */}
            <div className="w-40 aspect-square overflow-hidden mb-4">
              {profile.profile_image ? (
                <img
                  src={profile.profile_image}
                  alt={`${profile.first_name} ${profile.last_name}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-purple-200 flex items-center justify-center">
                  <span className="text-4xl text-purple-800">{initials}</span>
                  </div>
                )}
                </div>
                
            {/* Center aligned name and info */}
            <div className="text-center">
              <h1 className="text-2xl md:text-4xl font-bold mb-2" style={{ color: "#780177" }}>
                {profile.first_name} {profile.last_name}
              </h1>
              <p className="text-base md:text-lg mb-4">
                {profile.introduction ? 
                  profile.introduction : 
                  'Actor profile'}
              </p>
              <div className="flex justify-center space-x-4 mt-2">
                {profile.social?.instagram && (
                        <a 
                          href={`https://instagram.com/${profile.social.instagram}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                    className="bg-pink-500 p-2 rounded-full text-white"
                        >
                    <Instagram size={20} />
                        </a>
                      )}
                {profile.social?.imdb && (
                        <a 
                          href={`https://www.imdb.com/name/${profile.social.imdb}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="bg-yellow-400 p-2 rounded-full text-white"
                        >
                          <ImdbLogo className="w-5 h-5" />
                        </a>
                      )}
                {profile.social?.website && (
                        <a 
                          href={profile.social.website} 
                          target="_blank" 
                          rel="noopener noreferrer"
                    className="bg-blue-500 p-2 rounded-full text-white"
                        >
                    <ExternalLink size={20} />
                        </a>
                      )}
                    </div>
                  </div>
          </div>
        </Section>

        {/* Profile Details Cards */}
        <Section>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <Card className="p-4">
              <div className="text-2xl">↕️</div>
              <p>{profile.height}</p>
            </Card>
            {profile.screen_age_min && profile.screen_age_max && (
              <Card className="p-4">
                <div className="text-2xl">🗓</div>
                <p>{profile.screen_age_min} - {profile.screen_age_max} yrs</p>
              </Card>
            )}
            {profile.location && (
              <Card className="p-4">
                <div className="text-2xl">📍</div>
                <p>{profile.location}</p>
              </Card>
            )}
            {(profile.whatsapp_link || profile.phone_number) && (
              <Card className="p-4">
                {(() => {
                  const whatsappUrl = profile.whatsapp_link 
                    ? validateWhatsAppLink(profile.whatsapp_link) 
                    : generateWhatsAppLink(profile.phone_number);
                  
                  // Log WhatsApp URL in development environment for debugging
                  if (process.env.NODE_ENV === 'development') {
                    console.log('WhatsApp URL:', {
                      original: profile.whatsapp_link || profile.phone_number,
                      processed: whatsappUrl
                    });
                  }
                  
                  return (
                    <a 
                      href={whatsappUrl}
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex flex-col items-center justify-center"
                      aria-label="Contact on WhatsApp"
                    >
                      <div className="bg-green-500 hover:bg-green-600 transition-colors duration-200 text-white p-2 rounded-full w-10 h-10 flex items-center justify-center">
                        <Phone size={18} />
                      </div>
                      <span className="text-xs mt-1 text-green-600">WhatsApp</span>
                    </a>
                  );
                })()}
              </Card>
            )}
          </div>
        </Section>

        {/* Photos Gallery */}
        {profile.photos && profile.photos.length > 0 && (
          <Section>
            <h2 className="text-xl font-bold text-purple-800 mb-2 text-left">Photos & Headshots</h2>
            <div className="grid grid-cols-2 gap-2 max-w-2xl mx-auto">
              {profile.photos.length > 0 && (
                <div className="row-span-2 col-span-1">
                  <img
                    src={profile.photos[0]}
                    className="w-full h-full object-cover rounded-2xl aspect-[3/4]"
                    alt="Gallery 1"
                  />
                </div>
              )}
              <div className="grid grid-cols-1 gap-2">
                {profile.photos.length > 1 && (
                  <div>
                    <img
                      src={profile.photos[1]}
                      className="w-full h-full object-cover rounded-2xl aspect-[4/3]"
                      alt="Gallery 2"
                    />
                  </div>
                )}
                {profile.photos.length > 2 && (
                  <div>
                    <img
                      src={profile.photos[2]}
                      className="w-full h-full object-cover rounded-2xl aspect-[4/3]"
                      alt="Gallery 3"
                    />
                  </div>
                )}
              </div>
              <div className="col-span-2 grid grid-cols-2 gap-2">
                {profile.photos.slice(3, 5).map((photo, i) => (
                  <div key={i + 3}>
                    <img
                      src={photo}
                      className="w-full h-full object-cover rounded-2xl aspect-square"
                      alt={`Gallery ${i + 4}`}
                    />
                  </div>
                ))}
              </div>
            </div>
          </Section>
        )}

        {/* Introduction Video */}
        {profile.introduction_video && isValidYouTubeUrl(profile.introduction_video) && (
          <Section>
            <h2 className="text-xl font-bold text-purple-800 mb-2 text-left">Intro</h2>
            <div className="w-full mx-auto max-w-[800px] md:max-w-[700px] sm:max-w-[90%] md:w-[80%] rounded-2xl overflow-hidden">
              <div className="relative w-full" style={{ paddingBottom: "75%" }}>  {/* 4:3 aspect ratio (75%) */}
                <iframe
                  className="absolute top-0 left-0 w-full h-full rounded-2xl"
                  src={getYouTubeEmbedUrl(profile.introduction_video)}
                  title="Introduction Video"
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                ></iframe>
              </div>
            </div>
          </Section>
        )}

        {/* Languages Section */}
        {profile.languages && profile.languages.length > 0 && (
          <Section>
            <h2 className="text-xl font-bold text-purple-800 mb-2 text-left">Languages</h2>
            <p className="text-left">{profile.languages.join(', ')}</p>
          </Section>
        )}

        {/* Skills Section */}
        {profile.skills && profile.skills.length > 0 && (
          <Section>
            <h2 className="text-xl font-bold text-purple-800 mb-2 text-left">Skills</h2>
            <p className="text-left">
              {profile.skills.map(skill => extractSkillName(skill)).join(', ')}
            </p>
          </Section>
        )}

        {/* Education Section */}
        {profile.education && (
          <Section>
            <h2 className="text-xl font-bold text-purple-800 mb-2 text-left">Education</h2>
            <p className="text-left">{profile.education}</p>
          </Section>
        )}

        {/* Work Links Section */}
        {profile.additional_videos && Array.isArray(profile.additional_videos) && profile.additional_videos.length > 0 && (
          <Section>
            <h2 className="text-xl font-bold text-purple-800 mb-6 text-left">Work Links</h2>
            <div className="flex flex-col gap-8">
              {profile.additional_videos.map((video, index) => {
                // Handle both string format and object format
                const videoUrl = typeof video === 'string' ? video : video?.url;
                
                // Skip if no valid URL
                if (!videoUrl || typeof videoUrl !== 'string') return null;
                
                // Only show YouTube videos
                if (isValidYouTubeUrl(videoUrl)) {
                  return (
                    <div key={index} className="w-full mx-auto max-w-[800px] md:max-w-[700px] sm:max-w-[90%] md:w-[80%] rounded-2xl overflow-hidden">
                      <div className="relative w-full" style={{ paddingBottom: "75%" }}>  {/* 4:3 aspect ratio (75%) */}
                        <iframe
                          className="absolute top-0 left-0 w-full h-full rounded-2xl"
                          src={getYouTubeEmbedUrl(videoUrl)}
                          title={`Work video ${index + 1}`}
                          frameBorder="0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        ></iframe>
                      </div>
                    </div>
                  );
                }
                return null;
              })}
            </div>
          </Section>
        )}

        {/* Footer Section */}
        <Section>
          <div className="text-center text-sm mt-10">
            <div className="relative py-4">
              <svg className="w-full" viewBox="0 0 960 60" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M0 30C240 70 720 70 960 30" stroke="#800080" strokeWidth="3"/>
              </svg>
            </div>
            <p className="text-gray-600 mt-6">Made with love on</p>
            <div className="my-3 flex justify-center">
              <img src="/logo-transparent.png" alt="Castiko" className="h-16" />
            </div>
            {!isUserAuthenticated ? (
              <div>
                <div className="max-w-md mx-auto bg-blue-50 p-4 rounded-lg mb-4 text-blue-800 text-sm border border-blue-100">
                  <p className="mb-2 font-medium">You're viewing this profile as a guest</p>
                  <p>No login is required to view public profiles! Create your own free profile to connect with others.</p>
                </div>
                <Link to="/signup">
                  <button className="mt-4 bg-purple-800 text-white py-3 px-8 rounded-full w-full max-w-md mx-auto flex items-center justify-center">
                    <span className="text-lg">Make Your Own Free Profile</span>
                    <span className="bg-emerald-400 rounded-full p-1 ml-4">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                      </svg>
                    </span>
                  </button>
                </Link>
              </div>
            ) : (
              <button 
                className="mt-6 bg-purple-800 text-white py-3 px-8 rounded-full w-full max-w-md mx-auto flex items-center justify-center"
                onClick={(e) => handleButtonClick(e, '/my-profile')}
              >
                <span className="text-lg">Go to My Profile</span>
                <span className="bg-emerald-400 rounded-full p-1 ml-4">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                  </svg>
                </span>
              </button>
            )}
            <div className="flex justify-center mt-8 mb-4 text-lg">
              <a 
                href="https://buymeacoffee.com/shivtandan" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="text-black hover:underline"
              >
                Donate
              </a>
              <span className="mx-4">|</span>
              <Link to="/" className="text-black hover:underline">
                Home
              </Link>
            </div>
          </div>
        </Section>
      </div>
    </div>
  );
}

function PublicProfileSkeleton() {
  return (
    <div className="font-catamaran bg-[#f6f6f4] text-[#2b2b2b] min-h-screen">
      <div className="bg-purple-800 text-white p-4 flex justify-between items-center">
        <span className="p-2 -m-2 rounded-full">
          <ArrowLeft size={24} />
        </span>
        <span className="p-2 -m-2 rounded-full">
          <Menu size={24} />
        </span>
      </div>
          
      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="flex flex-col md:flex-row items-center md:items-start md:space-x-6 animate-pulse">
          <div className="bg-gray-200 w-40 h-40 mb-4 md:mb-0"></div>
          <div className="text-center md:text-left w-full">
            <div className="h-8 bg-gray-200 w-3/4 mb-2"></div>
            <div className="h-4 bg-gray-200 w-full mb-4"></div>
            <div className="flex justify-center md:justify-start space-x-4">
              <div className="bg-gray-200 p-2 w-10 h-10 rounded-full"></div>
              <div className="bg-gray-200 p-2 w-10 h-10 rounded-full"></div>
              <div className="bg-gray-200 p-2 w-10 h-10 rounded-full"></div>
            </div>
          </div>
        </div>

        <div className="my-8 grid grid-cols-2 md:grid-cols-4 gap-4 animate-pulse">
          <div className="bg-gray-200 p-4 h-20 rounded-lg"></div>
          <div className="bg-gray-200 p-4 h-20 rounded-lg"></div>
          <div className="bg-gray-200 p-4 h-20 rounded-lg"></div>
          <div className="bg-gray-200 p-4 h-20 rounded-lg"></div>
        </div>
        
        <div className="my-8 animate-pulse">
          <div className="h-6 bg-gray-200 w-48 mb-4"></div>
          <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-gray-200 aspect-square rounded-md"></div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
} 