import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/auth';
import { Profile, dbToProfile } from '@/types/profile';
import { useToast } from '@/hooks/use-toast';
import { 
  User, Edit, MapPin, Calendar, Languages, 
  Instagram, Facebook, ExternalLink, Briefcase,
  Mail, Phone, ArrowRight, Award, Film, Clock,
  Bell, Home
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import ProfileLayout from '@/components/layouts/ProfileLayout';
import { getYouTubeEmbedUrl, isValidYouTubeUrl } from '@/utils/videoUtils';

// Add custom CSS for no-scrollbar class
const noScrollbarStyle = `
  /* Hide scrollbar but allow scrolling */
  .no-scrollbar {
    -ms-overflow-style: none;  /* IE and Edge */
    scrollbar-width: none;  /* Firefox */
    -webkit-overflow-scrolling: touch; /* Smooth scrolling on iOS */
    overflow-x: auto; /* Ensure horizontal scrolling works */
    scroll-behavior: smooth; /* Smooth scrolling animation */
    scroll-snap-type: x proximity; /* Improve touch scrolling */
  }
  .no-scrollbar::-webkit-scrollbar {
    display: none;  /* Chrome, Safari and Opera */
  }
  
  /* Add scroll snapping for touch devices */
  .no-scrollbar > * {
    scroll-snap-align: start;
  }
`;

export default function MyProfile() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = React.useState('about');

  // Simple navigation function that works on all devices
  const safeNavigate = (path: string) => {
    // Always use React Router's navigate to prevent page refreshes
    navigate(path);
  };
  
  // Handle button clicks consistently
  const handleButtonClick = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    safeNavigate(path);
  };

  const { data: profile, isLoading, error } = useQuery<Profile>({
    queryKey: ['my-profile', user?.id],
    queryFn: async () => {
      if (!user?.id) throw new Error('User not found');

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (error) throw error;
      if (!data) throw new Error('Profile not found');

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
        date_of_birth: string | null;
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
        introduction_video: string | null;
        additional_videos: string | null;
      };

      // Ensure data has all required fields for DbProfile
      const profileData = {
        ...data,
        // Add missing fields if they don't exist
        date_of_birth: ((data as unknown) as DatabaseProfile).date_of_birth ?? null,
        introduction_video: (data as any).introduction_video ?? null,
        additional_videos: (data as any).additional_videos ?? null,
        skills: Array.isArray(data.skills) ? data.skills.join(',') : data.skills ?? null,
        languages: Array.isArray(data.languages) ? data.languages.join(',') : data.languages ?? null,
        social: typeof data.social === 'object' && data.social !== null ? {
          facebook: (data.social as SocialData).facebook ?? null,
          instagram: (data.social as SocialData).instagram ?? null,
          imdb: (data.social as SocialData).imdb ?? null,
          website: (data.social as SocialData).website ?? null
        } : null
      };

      return dbToProfile(profileData);
    },
    enabled: !!user?.id,
    retry: 1
  });

  if (isLoading) {
    return (
      <ProfileLayout activeTab="view">
        <ProfileSkeleton />
      </ProfileLayout>
    );
  }

  if (error) {
    toast({
      title: 'Error loading profile',
      description: error instanceof Error ? error.message : 'An error occurred',
      variant: 'destructive'
    });
    return null;
  }

  if (!profile) {
    return (
      <ProfileLayout activeTab="view">
        <Card className="w-full max-w-3xl mx-auto">
          <CardContent className="p-6 text-center">
            <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <User className="w-10 h-10 text-blue-500" />
            </div>
            <h2 className="text-2xl font-bold mb-2">No Profile Found</h2>
            <p className="text-gray-600 mb-4">
              You need to create your profile to showcase your talent.
            </p>
            <Button onClick={() => safeNavigate('/profile/edit')}>
              Create Your Profile
            </Button>
          </CardContent>
        </Card>
      </ProfileLayout>
    );
  }

  // Initialize profile name for avatar fallback
  const initials = `${profile.first_name?.[0] || ''}${profile.last_name?.[0] || ''}`;

  return (
    <ProfileLayout activeTab="view">
      {/* Add the style tag for no-scrollbar */}
      <style>{noScrollbarStyle}</style>
      
      {/* Desktop navigation */}
      <div className="hidden sm:block">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-2">
          <div className="mb-2 sm:mb-0">
            {/* Empty div to maintain layout */}
          </div>
          <div className="flex items-center gap-2">
            <Button 
              variant="ghost"
              className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md text-gray-700 bg-transparent hover:bg-gray-100"
              onClick={() => safeNavigate('/')}
            >
              <Home className="h-4 w-4" />
              Home
            </Button>
            {profile.isProfilePublic && (
              <Button 
                variant="ghost"
                className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md text-gray-700 bg-transparent hover:bg-gray-100"
                onClick={() => safeNavigate(profile.username ? `/actor/u/${profile.username}` : `/actor/${user?.id}`)}
              >
                <ExternalLink className="h-4 w-4" />
                View Public Profile
              </Button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-4">
          <Button 
            variant="default" 
            className="flex items-center gap-2"
            onClick={() => safeNavigate('/my-profile')}
          >
            <User className="h-4 w-4" />
            View Profile
          </Button>
          <Button 
            variant="ghost" 
            className="flex items-center gap-2" 
            onClick={() => safeNavigate('/profile/edit')}
          >
            <Edit className="h-4 w-4" />
            Edit Profile
          </Button>
          <Button 
            variant="ghost" 
            className="flex items-center gap-2" 
            onClick={() => safeNavigate('/notifications')}
          >
            <Bell className="h-4 w-4" />
            Notifications
          </Button>
        </div>
      </div>

      {/* Mobile-optimized navigation for smaller screens */}
      <div className="sm:hidden fixed top-[60px] left-0 right-0 bg-white z-10 border-b border-gray-200 shadow-sm px-4 py-2">
        <div className="overflow-x-auto pb-1 flex items-center gap-2 no-scrollbar whitespace-nowrap flex-nowrap">
          <Button 
            variant="ghost"
            className="inline-flex flex-shrink-0 items-center gap-1 px-3 py-1.5 text-sm font-medium rounded-md text-gray-700 bg-transparent hover:bg-gray-100"
            onClick={() => safeNavigate('/')}
          >
            <Home className="h-4 w-4" />
            Home
          </Button>
          
          {profile.isProfilePublic && (
            <Button 
              variant="ghost"
              className="inline-flex flex-shrink-0 items-center gap-1 px-3 py-1.5 text-sm font-medium rounded-md text-gray-700 bg-transparent hover:bg-gray-100"
              onClick={() => safeNavigate(profile.username ? `/actor/u/${profile.username}` : `/actor/${user?.id}`)}
            >
              <ExternalLink className="h-4 w-4" />
              View Public
            </Button>
          )}
          
          <Button 
            variant="default"
            className="inline-flex flex-shrink-0 items-center gap-1 px-3 py-1.5 text-sm font-medium rounded-md text-white bg-primary"
            onClick={() => safeNavigate('/my-profile')}
          >
            <User className="h-4 w-4" />
            View Profile
          </Button>
          
          <Button 
            variant="ghost"
            className="inline-flex flex-shrink-0 items-center gap-1 px-3 py-1.5 text-sm font-medium rounded-md text-gray-700 bg-transparent hover:bg-gray-100"
            onClick={() => safeNavigate('/profile/edit')}
          >
            <Edit className="h-4 w-4" />
            Edit Profile
          </Button>
          
          <Button 
            variant="ghost"
            className="inline-flex flex-shrink-0 items-center gap-1 px-3 py-1.5 text-sm font-medium rounded-md text-gray-700 bg-transparent hover:bg-gray-100"
            onClick={() => safeNavigate('/notifications')}
          >
            <Bell className="h-4 w-4" />
            Notifications
          </Button>
        </div>
      </div>
      
      {/* Content area with margin to avoid overlap with fixed mobile navigation */}
      <div className="mt-14 sm:mt-0">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Left Column - Profile Summary */}
          <div className="w-full lg:w-1/3">
            <Card className="mb-4">
              <CardHeader className="relative pb-0">
                <div className="flex flex-col">
                  <div className="flex items-start gap-4">
                    <Avatar className="h-20 w-20 sm:h-24 sm:w-24">
                      <AvatarImage src={profile.profileImage || undefined} alt={`${profile.first_name} ${profile.last_name}`} />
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
                      {!profile.isProfileComplete && (
                        <Badge variant="outline" className="mt-2 text-amber-600 border-amber-600">
                          Profile Incomplete
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="space-y-6">
                  <div>
                    <h3 className="text-sm font-medium text-gray-500 text-left">Screen Age Range</h3>
                    <p className="flex items-center mt-1">
                      <Clock className="h-4 w-4 mr-2 text-gray-400" />
                      {profile.screenAgeMin} - {profile.screenAgeMax} years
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
                      {profile.date_of_birth && (
                        <p className="flex items-center">
                          <Calendar className="h-4 w-4 mr-2 text-gray-400" />
                          Date of Birth: {profile.date_of_birth}
                        </p>
                      )}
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
                          WhatsApp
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
            <Tabs value={activeTab} onValueChange={setActiveTab} defaultValue="about" className="w-full">
              <TabsList className="grid w-full grid-cols-3 mb-4">
                <TabsTrigger value="about" className="text-xs sm:text-sm">About</TabsTrigger>
                <TabsTrigger value="skills" className="text-xs sm:text-sm">Skills & Languages</TabsTrigger>
                <TabsTrigger value="media" className="text-xs sm:text-sm">Media</TabsTrigger>
              </TabsList>
              
              {/* About Tab */}
              <TabsContent value="about">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-left">About Me</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {profile.education && (
                      <div>
                        <h3 className="text-base font-medium text-left flex items-center gap-2">
                          <Briefcase className="h-4 w-4" />
                          Education & Training
                        </h3>
                        <p className="mt-2 text-gray-700 text-left">{profile.education}</p>
                      </div>
                    )}
                    
                    <Separator />
                    
                    {profile.introduction && (
                      <div>
                        <h3 className="text-base font-medium text-left flex items-center gap-2">
                          <User className="h-4 w-4" />
                          Introduction
                        </h3>
                        <p className="mt-2 text-gray-700 text-left">{profile.introduction}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
              
              {/* Skills Tab */}
              <TabsContent value="skills" className="mt-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Skills & Languages</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {profile.skills && profile.skills.length > 0 && (
                      <div>
                        <h3 className="text-base font-medium flex items-center gap-2 mb-3">
                          <Award className="h-4 w-4" />
                          Skills
                        </h3>
                        <div className="flex flex-wrap gap-2">
                          {profile.skills.map((skill, index) => (
                            <Badge key={index} variant="secondary" className="px-3 py-1 text-sm">
                              {skill}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    <Separator />
                    
                    {profile.languages && profile.languages.length > 0 && (
                      <div>
                        <h3 className="text-base font-medium flex items-center gap-2 mb-3">
                          <Languages className="h-4 w-4" />
                          Languages
                        </h3>
                        <div className="flex flex-wrap gap-2">
                          {profile.languages.map((language, index) => (
                            <Badge key={index} variant="outline" className="px-3 py-1 text-sm">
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
              <TabsContent value="media" className="mt-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Media & Gallery</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {profile.introduction_video && (
                      <div className="mb-6">
                        <h3 className="text-base font-medium mb-3">Introduction Video</h3>
                        <div className="aspect-video bg-gray-100 rounded-md flex items-center justify-center">
                          {isValidYouTubeUrl(profile.introduction_video) ? (
                            <iframe
                              className="w-full h-full rounded-md"
                              src={getYouTubeEmbedUrl(profile.introduction_video)}
                              title="Introduction Video"
                              allowFullScreen
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            />
                          ) : (
                            <div className="text-center p-4">
                              <Film className="h-10 w-10 mx-auto text-gray-400 mb-2" />
                              <p>No valid video URL provided</p>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                    
                    {/* Additional Videos */}
                    {profile.additional_videos && profile.additional_videos.length > 0 && (
                      <div className="mb-6">
                        <h3 className="text-base font-medium mb-3">Additional Videos</h3>
                        <div className="space-y-4">
                          {profile.additional_videos.map((video, index) => (
                            <div key={index} className="mb-4">
                              <div className="flex items-center mb-2">
                                <div className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold bg-secondary text-secondary-foreground mr-2`}>
                                  {video.platform}
                                </div>
                                <span className="text-sm text-gray-500 truncate">{video.url}</span>
                              </div>
                              {video.platform === 'youtube' && isValidYouTubeUrl(video.url) && (
                                <div className="aspect-video bg-gray-100 rounded-md">
                                  <iframe
                                    className="w-full h-full rounded-md"
                                    src={getYouTubeEmbedUrl(video.url)}
                                    title={`Additional Video ${index + 1}`}
                                    allowFullScreen
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                  />
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {/* Photos */}
                    {profile.photos && profile.photos.length > 0 ? (
                      <div>
                        <h3 className="text-base font-medium mb-3">Photos & Headshots</h3>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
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
                    ) : (
                      <div className="text-center py-6">
                        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                          <Film className="h-8 w-8 text-gray-400" />
                        </div>
                        <h3 className="text-lg font-medium mb-1">No Media Uploaded</h3>
                        <p className="text-gray-500 mb-4">Add photos to showcase your work</p>
                        <Button 
                          variant="outline"
                          onClick={() => safeNavigate('/profile/edit')}
                        >
                          Add Photos
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </ProfileLayout>
  );
}

function ProfileSkeleton() {
  return (
    <div className="flex flex-col lg:flex-row gap-6 animate-pulse">
      {/* Left Column Skeleton */}
      <div className="w-full lg:w-1/3">
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex flex-col items-center">
            <div className="h-24 w-24 rounded-full bg-gray-200 mb-4"></div>
            <div className="h-6 w-40 bg-gray-200 rounded mb-2"></div>
            <div className="h-4 w-32 bg-gray-200 rounded mb-6"></div>
          </div>
          
          <div className="space-y-4 mt-4">
            <div>
              <div className="h-4 w-28 bg-gray-200 rounded mb-2"></div>
              <div className="h-5 w-36 bg-gray-200 rounded"></div>
            </div>
            <div>
              <div className="h-4 w-20 bg-gray-200 rounded mb-2"></div>
              <div className="h-5 w-32 bg-gray-200 rounded"></div>
            </div>
            <div>
              <div className="h-4 w-24 bg-gray-200 rounded mb-2"></div>
              <div className="h-5 w-40 bg-gray-200 rounded mb-1"></div>
              <div className="h-5 w-36 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="h-5 w-32 bg-gray-200 rounded mb-4"></div>
          <div className="space-y-3">
            <div className="h-6 w-full bg-gray-200 rounded"></div>
            <div className="h-6 w-full bg-gray-200 rounded"></div>
            <div className="h-6 w-2/3 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
      
      {/* Right Column Skeleton */}
      <div className="w-full lg:w-2/3 space-y-6">
        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="h-6 w-40 bg-gray-200 rounded mb-4"></div>
          <div className="space-y-4">
            <div className="h-20 w-full bg-gray-200 rounded"></div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="h-6 w-32 bg-gray-200 rounded mb-4"></div>
          <div className="flex flex-wrap gap-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-8 w-20 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="h-6 w-36 bg-gray-200 rounded mb-4"></div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="aspect-square bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
} 