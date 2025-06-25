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
import { ShareProfileDialog } from '@/components/ui/share-profile-dialog';
import { testNotificationSystem } from '@/utils/testNotification';
import { debugNotificationSystem } from '@/utils/debugNotifications';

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

// Function to create a profile view notification - ENHANCED AND DEBUGGED VERSION
const createProfileViewNotification = async (profileOwnerId: string, viewerName: string = 'Someone'): Promise<boolean> => {
  console.log('🔔 ===== STARTING PROFILE VIEW NOTIFICATION =====');
  console.log(`Profile Owner ID: ${profileOwnerId}`);
  console.log(`Viewer Name: ${viewerName}`);
  
  try {
    // Skip if no profile owner ID
    if (!profileOwnerId) {
      console.error('❌ No profile owner ID provided for notification');
      return false;
    }

    // Check current authentication status
    console.log('🔍 Checking authentication status...');
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError) {
      console.error('❌ Auth check failed:', authError);
      } else {
      console.log('✅ Auth check successful. Current user:', authData.user?.id || 'Anonymous');
    }

    // Method 1: Try direct database insertion first (most reliable)
    console.log('🚀 Method 1: Direct database insertion');
    try {
      const notificationData = {
        user_id: profileOwnerId,
        title: 'Profile View',
        message: `${viewerName} viewed your profile`,
        type: 'info',
        read: false
      };
      
      console.log('📝 Notification data:', notificationData);
      
      const { data, error } = await supabase
        .from('notifications')
        .insert(notificationData)
        .select()
        .single();
        
      if (error) {
        console.error('❌ Direct insertion failed:', error);
        console.error('Error details:', {
          code: error.code,
          message: error.message,
          details: error.details,
          hint: error.hint
        });
      } else {
        console.log('✅ Direct insertion successful!', data);
        console.log('🔔 ===== NOTIFICATION CREATED SUCCESSFULLY =====');
        return true;
      }
    } catch (directError) {
      console.error('❌ Direct insertion exception:', directError);
    }

    // Method 2: Try the service function
    console.log('🚀 Method 2: Using service function');
    try {
      const serviceResult = await triggerProfileViewNotification(profileOwnerId, viewerName);
      
      if (serviceResult && (typeof serviceResult === 'object') && ('success' in serviceResult ? serviceResult.success !== false : true)) {
        console.log('✅ Service function successful:', serviceResult);
        console.log('🔔 ===== NOTIFICATION CREATED VIA SERVICE =====');
        return true;
      } else {
        console.error('❌ Service function failed:', serviceResult);
      }
    } catch (serviceError) {
      console.error('❌ Service function exception:', serviceError);
    }

    // Method 3: Try RPC function if available
    console.log('🚀 Method 3: Trying RPC function');
    try {
      const { data: rpcData, error: rpcError } = await supabase.rpc('track_profile_view', {
        profile_id_param: profileOwnerId,
        viewer_id_param: authData.user?.id || null,
        viewer_name_param: viewerName,
        is_anonymous: !authData.user
      });
      
      if (rpcError) {
        console.error('❌ RPC function failed:', rpcError);
      } else {
        console.log('✅ RPC function successful:', rpcData);
        if (rpcData && rpcData.success) {
          console.log('🔔 ===== NOTIFICATION CREATED VIA RPC =====');
            return true;
          }
      }
    } catch (rpcError) {
      console.error('❌ RPC function exception:', rpcError);
    }

    // Method 4: Absolute minimal insertion attempt
    console.log('🚀 Method 4: Minimal insertion attempt');
    try {
      const { data: minimalData, error: minimalError } = await supabase
            .from('notifications')
        .insert({
              user_id: profileOwnerId,
              title: 'Profile View', 
          message: 'Your profile was viewed'
        })
        .select()
        .single();
        
      if (minimalError) {
        console.error('❌ Minimal insertion failed:', minimalError);
          } else {
        console.log('✅ Minimal insertion successful:', minimalData);
        console.log('🔔 ===== NOTIFICATION CREATED (MINIMAL) =====');
            return true;
          }
    } catch (minimalException) {
      console.error('❌ Minimal insertion exception:', minimalException);
    }

    console.error('❌ ===== ALL NOTIFICATION METHODS FAILED =====');
    return false;
    
  } catch (error) {
    console.error('❌ ===== NOTIFICATION CREATION CRASHED =====', error);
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
  
  // Gallery modal state
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  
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

  // Gallery functions
  const openGallery = (index: number) => {
    setCurrentImageIndex(index);
    setIsGalleryOpen(true);
  };

  const closeGallery = () => {
    setIsGalleryOpen(false);
  };

  const nextImage = () => {
    if (profile?.photos && profile.photos.length > 0) {
      setCurrentImageIndex((prevIndex) => 
        prevIndex === profile.photos!.length - 1 ? 0 : prevIndex + 1
      );
    }
  };

  const prevImage = () => {
    if (profile?.photos && profile.photos.length > 0) {
      setCurrentImageIndex((prevIndex) => 
        prevIndex === 0 ? profile.photos!.length - 1 : prevIndex - 1
      );
    }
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

  // Gallery keyboard controls
  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isGalleryOpen) {
        if (event.key === 'Escape') {
          closeGallery();
        } else if (event.key === 'ArrowLeft') {
          prevImage();
        } else if (event.key === 'ArrowRight') {
          nextImage();
        }
      }
    };

    if (isGalleryOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }
    
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isGalleryOpen]);
  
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

  // Add notification useEffect - IMMEDIATE AND AGGRESSIVE VERSION
  React.useEffect(() => {
    console.log('🔍 === PROFILE VIEW NOTIFICATION EFFECT TRIGGERED ===');
    console.log('Profile loaded:', !!profile);
    console.log('Notification sent:', notificationSent);
    console.log('Profile ID:', profile?.id);
    console.log('Current user:', auth.user?.id || 'No user');
    
    // Only create notification once when profile is loaded 
    // and if notification hasn't already been sent
    if (profile && !notificationSent) {
      console.log('✅ Profile loaded, preparing to create notification for profile ID:', profile.id);
      
      // Get current user info for the notification
      const currentUserObj = auth.user || null;
      let viewerName = 'Someone';
      let isViewerAuthenticated = false;
      
      // Try to get the viewer's name if they're logged in
      if (currentUserObj) {
        isViewerAuthenticated = true;
        
        // Skip notification if viewing your own profile
        if (currentUserObj.id === profile.id) {
          console.log('ℹ️ User is viewing their own profile, skipping notification');
          setNotificationSent(true);
          return;
        }
        
        // Get viewer name from various possible locations
        viewerName = 
          currentUserObj.user_metadata?.firstName || 
          currentUserObj.user_metadata?.first_name ||
          currentUserObj.user_metadata?.full_name || 
          currentUserObj.email?.split('@')[0] ||
          currentUserObj.email || 
          'A registered user';
          
        console.log(`🔐 Authenticated user "${viewerName}" (${currentUserObj.id}) viewing profile`);
      } else {
        console.log('👤 Anonymous user viewing profile');
      }
      
      // Create the notification IMMEDIATELY with no delays
      const sendNotification = async () => {
        try {
          console.log(`🚀 IMMEDIATE notification send to ${profile.id} from "${viewerName}"`);
          console.log('📊 Notification context:', {
            profileId: profile.id,
            viewerName,
            isAuthenticated: isViewerAuthenticated,
            timestamp: new Date().toISOString()
          });
          
          const success = await createProfileViewNotification(profile.id, viewerName);
          
          if (success) {
            console.log('✅ Successfully created profile view notification');
            console.log('🎉 === NOTIFICATION PROCESS COMPLETED SUCCESSFULLY ===');
          } else {
            console.error('❌ Failed to create profile view notification');
            console.error('💥 === NOTIFICATION PROCESS FAILED ===');
            
            // AGGRESSIVE FALLBACK: Try again with minimal data
            console.log('🔄 Attempting aggressive fallback...');
            try {
              const { data: fallbackData, error: fallbackError } = await supabase
                .from('notifications')
                .insert({
                  user_id: profile.id,
                  title: 'Profile View',
                  message: `${viewerName} viewed your profile`,
                })
                .select()
                .single();
                
              if (fallbackError) {
                console.error('❌ Aggressive fallback also failed:', fallbackError);
              } else {
                console.log('✅ Aggressive fallback successful:', fallbackData);
              }
            } catch (fallbackException) {
              console.error('❌ Fallback exception:', fallbackException);
            }
          }
        } catch (error) {
          console.error('❌ Exception during notification creation:', error);
          console.error('💥 === NOTIFICATION PROCESS CRASHED ===');
        } finally {
          console.log('🏁 Setting notification sent flag to true');
          setNotificationSent(true);
        }
      };
      
      // Send notification IMMEDIATELY - no delays
      console.log('⚡ Sending notification IMMEDIATELY...');
      sendNotification();
      
    } else {
      if (!profile) {
        console.log('⚠️ No profile loaded yet, waiting...');
      } else if (notificationSent) {
        console.log('ℹ️ Notification already sent, skipping...');
      }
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

          
        {/* Profile Header Section */}
        <Section>
          <div className="flex flex-col items-center mb-6 rounded-lg">
            {/* Square Profile Image - maintain width but make it square */}
            <div className="w-40 aspect-square overflow-hidden mb-4 rounded-lg">
              {profile.profile_image ? (
                <img
                  src={profile.profile_image}
                  alt={`${profile.first_name} ${profile.last_name}`}
                  className="w-full h-full object-cover rounded-lg"
                />
              ) : (
                <div className="w-full h-full bg-purple-200 flex items-center justify-center rounded-lg">
                  <span className="text-4xl text-purple-800 rounded-lg">{initials}</span>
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
                <div className="row-span-2 col-span-1 cursor-pointer group" onClick={() => openGallery(0)}>
                  <div className="w-full bg-gray-100 rounded-2xl aspect-[3/4] overflow-hidden relative">
                    <img
                      src={profile.photos[0]}
                      className="w-full h-full object-contain hover:scale-105 transition-transform duration-300"
                      alt="Gallery 1"
                    />
                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-300 flex items-center justify-center">
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              <div className="grid grid-cols-1 gap-2">
                {profile.photos.length > 1 && (
                  <div className="cursor-pointer group" onClick={() => openGallery(1)}>
                    <div className="w-full bg-gray-100 rounded-2xl aspect-[4/3] overflow-hidden relative">
                      <img
                        src={profile.photos[1]}
                        className="w-full h-full object-contain hover:scale-105 transition-transform duration-300"
                        alt="Gallery 2"
                      />
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-300 flex items-center justify-center">
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                          <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
                          </svg>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                {profile.photos.length > 2 && (
                  <div className="cursor-pointer group" onClick={() => openGallery(2)}>
                    <div className="w-full bg-gray-100 rounded-2xl aspect-[4/3] overflow-hidden relative">
                      <img
                        src={profile.photos[2]}
                        className="w-full h-full object-contain hover:scale-105 transition-transform duration-300"
                        alt="Gallery 3"
                      />
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-300 flex items-center justify-center">
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                          <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
                          </svg>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <div className="col-span-2 grid grid-cols-2 gap-2">
                {profile.photos.slice(3, 5).map((photo, i) => (
                  <div key={i + 3} className="cursor-pointer group" onClick={() => openGallery(i + 3)}>
                    <div className="w-full bg-gray-100 rounded-2xl aspect-square overflow-hidden relative">
                      <img
                        src={photo}
                        className="w-full h-full object-contain hover:scale-105 transition-transform duration-300"
                        alt={`Gallery ${i + 4}`}
                      />
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-300 flex items-center justify-center">
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                          <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
                          </svg>
                        </div>
                      </div>
                    </div>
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

      {/* Share Profile Button - Fixed at bottom - Only for authenticated users */}
      {isUserAuthenticated && (
        <div className="fixed bottom-4 left-1/2 transform -translate-x-1/2 z-50 w-full max-w-md px-4 md:px-0 ios-fixed">
          <ShareProfileDialog 
            profile={profile} 
            trigger={
              <Button className="w-full py-5 bg-[#780177] hover:bg-[#5a145d] text-white rounded-xl shadow-lg" size="lg">
                <span className="flex items-center justify-center gap-2">
                  <Share2 className="h-4 w-4" />
                  Share Profile
                </span>
              </Button>
            }
          />
        </div>
      )}

      {/* Full-Screen Gallery Modal */}
      {isGalleryOpen && profile?.photos && profile.photos.length > 0 && (
        <div className="fixed inset-0 bg-black bg-opacity-95 z-[9999] flex items-center justify-center animate-in fade-in duration-300">
          {/* Close button */}
          <button
            onClick={closeGallery}
            className="absolute top-4 md:top-6 lg:top-8 right-4 md:right-6 lg:right-8 text-white hover:text-gray-300 hover:bg-black hover:bg-opacity-30 transition-all duration-300 z-10 p-2 md:p-3 rounded-full"
            aria-label="Close gallery"
          >
            <svg className="w-6 h-6 md:w-8 md:h-8 lg:w-10 lg:h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Previous button */}
          {profile.photos.length > 1 && (
            <button
              onClick={prevImage}
              className="absolute left-4 md:left-8 lg:left-12 top-1/2 transform -translate-y-1/2 text-white hover:text-gray-300 hover:bg-black hover:bg-opacity-30 transition-all duration-300 z-10 p-2 md:p-3 rounded-full"
              aria-label="Previous image"
            >
              <svg className="w-8 h-8 md:w-10 md:h-10 lg:w-12 lg:h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          )}

          {/* Next button */}
          {profile.photos.length > 1 && (
            <button
              onClick={nextImage}
              className="absolute right-4 md:right-8 lg:right-12 top-1/2 transform -translate-y-1/2 text-white hover:text-gray-300 hover:bg-black hover:bg-opacity-30 transition-all duration-300 z-10 p-2 md:p-3 rounded-full"
              aria-label="Next image"
            >
              <svg className="w-8 h-8 md:w-10 md:h-10 lg:w-12 lg:h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          )}

          {/* Main image */}
          <div className="flex items-center justify-center w-full h-full p-4 md:p-8 lg:p-12">
            <img
              src={profile.photos[currentImageIndex]}
              alt={`Gallery ${currentImageIndex + 1}`}
              className="max-w-[90vw] max-h-[85vh] md:max-w-[80vw] md:max-h-[80vh] lg:max-w-[70vw] lg:max-h-[75vh] object-contain rounded-lg shadow-2xl"
            />
          </div>

          {/* Image counter */}
          <div className="absolute bottom-4 md:bottom-6 lg:bottom-8 left-1/2 transform -translate-x-1/2 text-white bg-black bg-opacity-60 px-4 py-2 md:px-6 md:py-3 rounded-full text-sm md:text-base lg:text-lg font-medium backdrop-blur-sm">
            {currentImageIndex + 1} / {profile.photos.length}
          </div>

          {/* Click outside to close */}
          <div
            className="absolute inset-0 -z-10"
            onClick={closeGallery}
          />
        </div>
      )}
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
