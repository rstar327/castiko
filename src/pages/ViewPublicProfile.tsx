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
  // Base URL for the application
  const baseUrl = window.location.origin;
  
  // Prefer direct username URLs for simplicity and memorability
  if (username) {
    return `${baseUrl}/${username}`;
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
const createProfileViewNotification = async (profileOwnerId: string, viewerName: string = 'Someone') => {
  try {
    console.log('Creating profile view notification for user ID:', profileOwnerId);
    
    // Skip if no profile owner ID
    if (!profileOwnerId) {
      console.error('No profile owner ID provided for notification');
      return false;
    }

    // Check if the notifications table exists and has the expected structure
    try {
      const { count, error } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true });
        
      if (error) {
        console.error('Error checking notifications table:', error);
      } else {
        console.log('Notifications table exists with count:', count);
      }
    } catch (e) {
      console.error('Failed to check notifications table structure:', e);
    }
    
    // Simple, direct notification creation with proper metadata
    console.log('Inserting notification for profile ID:', profileOwnerId);
    const result = await supabase
      .from('notifications')
      .insert([{
        user_id: profileOwnerId,
        title: 'Profile View',
        message: `${viewerName} viewed your profile`,
        type: 'profile_view',
        read: false,
        metadata: {
          viewer_name: viewerName,
          timestamp: new Date().toISOString()
        },
        created_at: new Date().toISOString()
      }]);
    
    if (result.error) {
      console.error('Error creating profile view notification:', result.error);
      
      // Try alternative schema without 'created_at' field (it might be auto-generated)
      console.log('Trying alternative schema without created_at field');
      const resultAlt = await supabase
        .from('notifications')
        .insert([{
          user_id: profileOwnerId,
          title: 'Profile View',
          message: `${viewerName} viewed your profile`,
          type: 'profile_view',
          read: false,
          metadata: {
            viewer_name: viewerName,
            timestamp: new Date().toISOString()
          }
        }]);
        
      if (resultAlt.error) {
        console.error('Alternative insert also failed:', resultAlt.error);
        
        // Try using RPC function for more reliable insertion
        console.log('Trying force_insert_notification RPC');
        try {
          const { data: rpcData, error: rpcError } = await supabase.rpc('force_insert_notification', {
            user_id_param: profileOwnerId,
            title_param: 'Profile View',
            message_param: `${viewerName} viewed your profile` 
          });
          
          if (!rpcError && rpcData) {
            console.log('RPC notification successful:', rpcData);
            return true;
          }
          
          console.error('RPC notification failed:', rpcError);
        } catch (rpcErr) {
          console.error('RPC function error:', rpcErr);
        }
        
        // Last resort - try with minimal fields but still include metadata
        console.log('Trying minimal fields');
        const resultMinimal = await supabase
          .from('notifications')
          .insert([{
            user_id: profileOwnerId,
            title: 'Profile View', 
            message: `${viewerName} viewed your profile`,
            type: 'notification', // Adding required type field
            metadata: {
              viewer_name: viewerName
            }
          }]);
          
        if (resultMinimal.error) {
          console.error('Minimal insert also failed:', resultMinimal.error);
          
          // Absolute last resort - try without metadata
          const finalAttempt = await supabase
            .from('notifications')
            .insert([{
              user_id: profileOwnerId,
              title: 'Profile View', 
              message: `${viewerName} viewed your profile`,
              type: 'notification'
            }]);
            
          if (finalAttempt.error) {
            console.error('Final attempt also failed:', finalAttempt.error);
            return false;
          } else {
            console.log('Final attempt succeeded without metadata');
            return true;
          }
        } else {
          console.log('Minimal notification insert succeeded');
          return true;
        }
      } else {
        console.log('Alternative notification insert succeeded');
        return true;
      }
    } else {
      console.log('Notification creation successful!');
      return true;
    }
  } catch (error) {
    console.error('Failed to create profile view notification:', error);
    return false;
  }
};

export default function ViewPublicProfile({ isUsernameRoute = false }: ViewPublicProfileProps) {
  const params = useParams();
  const id = params.id as string;
  const username = params.username as string;
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const { isLoggedIn, isLoading: authLoading, sessionData } = useDirectAuthCheck();
  const [menuOpen, setMenuOpen] = useState(false);
  
  // For direct username routes like /:username, use the username param
  const userIdentifier = isUsernameRoute ? (username || id) : id;
  const isUsernameLookup = isUsernameRoute || !!username;

  // State to control burger menu
  const [notificationSent, setNotificationSent] = useState(false);
  
  // Auth handling - prioritize direct Supabase check for reliability but don't block UI on it
  const { isLoggedIn: directAuthLoggedIn, isLoading: directAuthLoading, sessionData: directAuthSessionData } = useDirectAuthCheck();
  const auth = useAuth();
  
  // Use direct auth check as the primary source of truth
  const isUserAuthenticated = directAuthLoggedIn;
  
  // Toggle menu function
  const toggleMenu = () => {
    setMenuOpen(!menuOpen);
  };
  
  // Close menu function
  const closeMenu = () => {
    setMenuOpen(false);
  };
  
  // Close menu when clicking outside or pressing Escape
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const menu = document.getElementById('burger-menu');
      const menuButton = document.getElementById('menu-button');
      
      if (menu && !menu.contains(event.target as Node) && 
          menuButton && !menuButton.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    
    const handleEscapeKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };

    if (menuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleEscapeKey);
    }
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscapeKey);
    };
  }, [menuOpen]);
  
  // Silently log auth state without warnings - only in development
  React.useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log('Auth state (no impact on page access):', { 
        directCheck: directAuthLoggedIn,
        contextAuth: auth.isAuthenticated,
        sessionData: directAuthSessionData ? 'exists' : 'none'
      });
    }
  }, [directAuthLoggedIn, auth.isAuthenticated, directAuthSessionData]);
  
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
  
  // Fetch profile data based on URL parameter
  const { data: profile, isLoading, error } = useQuery({
    queryKey: ['public-profile', userIdentifier, isUsernameLookup],
    queryFn: async (): Promise<ProfileData> => {
      // Make sure we have an identifier to look up
      if (!userIdentifier) throw new Error('No profile identifier provided');

      // Determine which field to query based on the route type
      const fieldName = isUsernameLookup ? 'username' : 'id';
      
      console.log(`Fetching profile with ${fieldName} = ${userIdentifier}`);

      // Query the database
      const result = await supabase
        .from('profiles')
        .select('*')
        .eq(fieldName, userIdentifier)
        .single();
  
      if (result.error) {
        console.error('Error fetching profile:', result.error);
        throw result.error;
      }
      
      const data = result.data;
      
      if (!data) {
        throw new Error('Profile not found');
      }
      
      // Make sure public profiles are viewable
      if (!data.is_profile_public) {
        throw new Error('This profile is set to private');
      }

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
    enabled: !!userIdentifier,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    staleTime: Infinity,
    retry: false,
  });

  // Add notification useEffect
  React.useEffect(() => {
    // Only create notification once when profile is loaded 
    // and if notification hasn't already been sent
    if (profile && !notificationSent) {
      console.log('Profile loaded, creating notification for profile ID:', profile.id);
      
      // Get current user info for the notification
      const currentUserObj = auth.user || null;
      let viewerName = 'Someone';
      
      // Try to get the viewer's name if they're logged in
      if (currentUserObj) {
        // Skip notification if viewing your own profile
        if (currentUserObj.id === profile.id) {
          console.log('User is viewing their own profile, skipping notification');
          setNotificationSent(true);
          return;
        }
        
        viewerName = 
          currentUserObj.user_metadata?.firstName || 
          currentUserObj.user_metadata?.full_name || 
          currentUserObj.email || 
          'A registered user';
      }
      
      // Create the notification
      createProfileViewNotification(profile.id, viewerName)
        .then(success => {
          if (success) {
            console.log('Successfully created profile view notification');
          } else {
            console.error('Failed to create profile view notification');
          }
          setNotificationSent(true);
        });
    }
  }, [profile, notificationSent, auth.user]);
  
  // Combined loading state
  const isLoadingProfile = isLoading;
  
  // Combined error state
  const errorProfile = error;

  if (isLoadingProfile) {
    return (
      <div className="container mx-auto px-4 py-4 sm:py-8">
        <PublicProfileSkeleton />
      </div>
    );
  }

  if (errorProfile || !profile) {
    console.error('Error loading profile:', errorProfile);
    
    // Determine specific error message based on the error
    let errorTitle = "Profile Not Found";
    let errorMessage = "This profile is either private or does not exist.";
    
    if (errorProfile instanceof Error) {
      if (errorProfile.message.includes("not public")) {
        errorTitle = "Private Profile";
        errorMessage = "This profile is set to private by the user.";
      } else if (errorProfile.message.includes("not found")) {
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
          aria-label={menuOpen ? "Close menu" : "Open menu"}
        >
          {menuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
        
        {/* Burger Menu Dropdown for all users */}
        {menuOpen && (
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
      
      <div className="max-w-4xl mx-auto px-4 py-6 pb-24">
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
                  You're viewing a public actor profile. No login required! Feel free to browse and share this profile.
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

      {/* Share Profile Button - Fixed at bottom */}
      <div className="fixed bottom-4 left-1/2 transform -translate-x-1/2 z-50 w-full max-w-md px-4 md:px-0 ios-fixed">
        <div className="bg-[#780177] rounded-xl shadow-lg">
          <Button
            onClick={handleShareProfile}
            className="w-full py-5 bg-[#780177] hover:bg-[#5a145d] text-white rounded-xl"
            size="lg"
          >
            <span className="flex items-center justify-center gap-2">
              <Share2 className="h-4 w-4" />
              Share Profile
            </span>
          </Button>
        </div>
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