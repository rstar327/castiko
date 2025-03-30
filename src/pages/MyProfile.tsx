import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/auth';
import { Profile, dbToProfile } from '@/types/profile';
import { 
  User, Edit, MapPin, Calendar, Languages, 
  Instagram, Facebook, ExternalLink, Briefcase,
  Mail, Phone, ArrowRight, Award, Film, Clock
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import ProfileLayout from '@/components/layouts/ProfileLayout';

export default function MyProfile() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Fetch profile data
  const { data: profile, isLoading, error } = useQuery<Profile>({
    queryKey: ['my-profile', user?.id],
    queryFn: async () => {
      if (!user?.id) {
        throw new Error('No user ID found');
      }

      try {
        // Fetch profile data
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (error) {
          console.error('Error fetching profile:', error);
          throw error;
        }

        if (!data) {
          throw new Error('Profile not found');
        }

        // Use the utility function to transform database data to Profile type
        return dbToProfile(data);
      } catch (fetchError) {
        console.error('Error in profile fetch:', fetchError);
        
        // Create a minimal profile with default values if we can't fetch the real one
        if (user) {
          return {
            id: user.id,
            username: user.id,
            first_name: '',
            last_name: '',
            phone_number: '',
            height: '',
            location: '',
            screenAgeMin: 0,
            screenAgeMax: 0,
            skills: [],
            languages: [],
            education: '',
            introduction: '',
            social: {},
            isProfileComplete: false,
            isProfilePublic: true,
            profileImage: '',
            photos: [],
            whatsapp_link: '',
            date_of_birth: null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          } as Profile;
        }
        
        throw fetchError;
      }
    },
    enabled: !!user?.id,
    refetchOnWindowFocus: false,
    staleTime: 60000 // Only refetch after 1 minute
  });

  if (isLoading) {
    return (
      <ProfileLayout activeTab="view">
        <ProfileSkeleton />
      </ProfileLayout>
    );
  }

  if (error) {
    return (
      <ProfileLayout activeTab="view">
        <Card className="w-full max-w-3xl mx-auto">
          <CardContent className="p-6 text-center">
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <User className="w-10 h-10 text-red-500" />
            </div>
            <h2 className="text-2xl font-bold mb-2">Profile Error</h2>
            <p className="text-gray-600 mb-4">
              {error instanceof Error ? error.message : 'Failed to load profile'}
            </p>
            <Button onClick={() => navigate('/profile/edit')}>
              Create Your Profile
            </Button>
          </CardContent>
        </Card>
      </ProfileLayout>
    );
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
            <Button onClick={() => navigate('/profile/edit')}>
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
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left Column - Profile Summary */}
        <div className="w-full lg:w-1/3">
          <Card className="mb-6">
            <CardHeader className="relative pb-0">
              <div className="absolute top-4 right-4">
                <Button 
                  variant="ghost" 
                  size="icon"
                  onClick={() => navigate('/profile/edit')}
                >
                  <Edit className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex flex-col items-center">
                <Avatar className="h-24 w-24 mb-4">
                  <AvatarImage src={profile.profileImage || undefined} alt={`${profile.first_name} ${profile.last_name}`} />
                  <AvatarFallback className="text-xl">{initials}</AvatarFallback>
                </Avatar>
                <CardTitle className="text-center text-2xl font-bold mb-1">
                  {profile.first_name} {profile.last_name}
                </CardTitle>
                {profile.location && (
                  <div className="flex items-center text-gray-500 mb-2">
                    <MapPin className="h-4 w-4 mr-1" />
                    <span>{profile.location}</span>
                  </div>
                )}
                {!profile.isProfileComplete && (
                  <Badge variant="outline" className="mb-2 text-amber-600 border-amber-600">
                    Profile Incomplete
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="pt-4 pb-6">
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Screen Age Range</h3>
                  <p className="flex items-center mt-1">
                    <Clock className="h-4 w-4 mr-2 text-gray-400" />
                    {profile.screenAgeMin} - {profile.screenAgeMax} years
                  </p>
                </div>
                
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Height</h3>
                  <p className="flex items-center mt-1">
                    <User className="h-4 w-4 mr-2 text-gray-400" />
                    {profile.height}
                  </p>
                </div>
                
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Contact</h3>
                  <div className="mt-1 space-y-2">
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
                        WhatsApp
                      </a>
                    )}
                  </div>
                </div>
                
                {profile.social && Object.values(profile.social).some(v => v) && (
                  <div>
                    <h3 className="text-sm font-medium text-gray-500">Social Media</h3>
                    <div className="flex flex-wrap gap-3 mt-2">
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
            <CardFooter className="pt-0 flex justify-center">
              <Button
                variant="outline"
                className="w-full"
                onClick={() => navigate('/profile/edit')}
              >
                Edit Profile
              </Button>
            </CardFooter>
          </Card>
        </div>

        {/* Right Column - Detailed Information */}
        <div className="w-full lg:w-2/3">
          <Tabs defaultValue="about" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="about">About</TabsTrigger>
              <TabsTrigger value="skills">Skills & Languages</TabsTrigger>
              <TabsTrigger value="media">Media</TabsTrigger>
            </TabsList>
            
            {/* About Tab */}
            <TabsContent value="about" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>About Me</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {profile.education && (
                    <div>
                      <h3 className="text-base font-medium flex items-center gap-2">
                        <Briefcase className="h-4 w-4" />
                        Education & Training
                      </h3>
                      <p className="mt-2 text-gray-700 whitespace-pre-line">{profile.education}</p>
                    </div>
                  )}
                  
                  <Separator />
                  
                  {profile.introduction && (
                    <div>
                      <h3 className="text-base font-medium flex items-center gap-2">
                        <User className="h-4 w-4" />
                        Introduction
                      </h3>
                      <p className="mt-2 text-gray-700 whitespace-pre-line">{profile.introduction}</p>
                    </div>
                  )}

                  {profile.date_of_birth && (
                    <div>
                      <h3 className="text-base font-medium flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        Date of Birth
                      </h3>
                      <p className="mt-2 text-gray-700">
                        {new Date(profile.date_of_birth).toLocaleDateString()}
                      </p>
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
                  {profile.introduction && (
                    <div className="mb-6">
                      <h3 className="text-base font-medium mb-3">Introduction Video</h3>
                      <div className="aspect-video bg-gray-100 rounded-md flex items-center justify-center">
                        {profile.introduction.includes('youtube.com') || profile.introduction.includes('youtu.be') ? (
                          <iframe
                            className="w-full h-full rounded-md"
                            src={profile.introduction.replace('youtube.com/watch?v=', 'youtube.com/embed/')}
                            title="Introduction Video"
                            allowFullScreen
                          />
                        ) : (
                          <div className="text-center p-4">
                            <Film className="h-10 w-10 mx-auto text-gray-400 mb-2" />
                            <p>{profile.introduction}</p>
                          </div>
                        )}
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
                        onClick={() => navigate('/profile/edit')}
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