import React from 'react';
import { useParams, Navigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { 
  User, MapPin, Calendar, Languages, 
  Instagram, Facebook, ExternalLink, Briefcase,
  Phone, Film, Clock, Award
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { getYouTubeEmbedUrl, isValidYouTubeUrl } from '@/utils/videoUtils';
import SimpleFooter from '@/components/shared/SimpleFooter';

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
  social: SocialLinks | null;
  is_profile_complete: boolean | null;
  is_profile_public: boolean | null;
  profile_image: string | null;
  photos: string[] | null;
  username: string | null;
  whatsapp_link: string | null;
}

type ViewPublicProfileProps = {
  isUsernameRoute?: boolean;
}

export default function ViewPublicProfile({ isUsernameRoute = false }: ViewPublicProfileProps) {
  // For username-based route, we use the username param; otherwise use the id param
  const { id, username } = useParams<{ id: string; username: string }>();
  const [activeTab, setActiveTab] = React.useState('about');
  const [profileId, setProfileId] = React.useState<string | null>(isUsernameRoute ? null : id || null);
  
  // If we're using a username route, first fetch the user ID
  const { data: userIdData, isLoading: isLoadingUserId, error: userIdError } = useQuery({
    queryKey: ['username-lookup', username],
    queryFn: async () => {
      if (!username || !isUsernameRoute) return null;
      
      const { data, error } = await supabase
        .from('profiles')
        .select('id')
        .eq('username', username)
        .eq('is_profile_public', true)
        .single();
        
      if (error) throw error;
      if (!data) throw new Error('Profile not found');
      
      setProfileId(data.id);
      return data.id;
    },
    enabled: isUsernameRoute && !!username,
    refetchOnWindowFocus: false,
    staleTime: Infinity,
    retry: false,
  });

  // Main profile data query - uses profileId from either direct route or username lookup
  const { data: profile, isLoading: isLoadingProfile, error: profileError } = useQuery({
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
        social: data.social as SocialLinks || {},
        is_profile_complete: !!data.is_profile_complete,
        is_profile_public: !!data.is_profile_public,
        profile_image: data.profile_image || '',
        photos: Array.isArray(data.photos) ? data.photos : [],
        username: data.username || '',
        whatsapp_link: data.whatsapp_link || '',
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
    <div className="container mx-auto px-4 py-4 sm:py-8">
      {/* Show profile found message for debugging - can be removed in production */}
      <div className="mb-4 p-2 bg-green-100 text-green-800 rounded text-sm">
        Profile found: {profile.first_name} {profile.last_name}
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
                    <p className="flex items-center">
                      <Phone className="h-4 w-4 mr-2 text-gray-400" />
                      {profile.phone_number}
                    </p>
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
              </div>
            </CardContent>
          </Card>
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
                        {isValidYouTubeUrl(profile.introduction) ? 'YouTube video link available in Media tab' : profile.introduction}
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
                  {profile.introduction && typeof profile.introduction === 'string' && isValidYouTubeUrl(profile.introduction) && (
                    <div className="mb-4 sm:mb-6">
                      <h3 className="text-base font-medium mb-2 sm:mb-3">Introduction Video</h3>
                      <div className="aspect-video bg-gray-100 rounded-md">
                        <iframe
                          className="w-full h-full rounded-md"
                          src={getYouTubeEmbedUrl(profile.introduction)}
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
                   !(profile.introduction && typeof profile.introduction === 'string' && isValidYouTubeUrl(profile.introduction)) && (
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
      <SimpleFooter />
    </div>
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