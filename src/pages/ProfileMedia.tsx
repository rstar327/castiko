import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/auth';
import { Profile } from '@/types/profile';
import { useToast } from '@/hooks/use-toast';
import ProfileLayout from '@/components/layouts/ProfileLayout';
import { ProfileImageUpload } from '@/components/profile/ProfileImageUpload';
import { GalleryUpload } from '@/components/profile/GalleryUpload';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Film, ImageIcon, Upload, Youtube } from 'lucide-react';
import { getYouTubeEmbedUrl, isValidYouTubeUrl } from '@/utils/videoUtils';

// Define the social type for type checking
type SocialData = {
  facebook?: string | null;
  instagram?: string | null;
  imdb?: string | null;
  website?: string | null;
};

export default function ProfileMedia() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [youtubeUrl, setYoutubeUrl] = React.useState('');
  const [isSaving, setIsSaving] = React.useState(false);

  // Fetch profile data
  const { data: profile, isLoading, error } = useQuery<Profile>({
    queryKey: ['profile-media', user?.id],
    queryFn: async () => {
      if (!user?.id) {
        throw new Error('No user ID found');
      }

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

      // Transform database data to Profile type
      const profileData = {
        ...data,
        screenAgeMin: data.screen_age_min ?? 0,
        screenAgeMax: data.screen_age_max ?? 0,
        isProfileComplete: data.is_profile_complete ?? false,
        profileImage: data.profile_image ?? '',
        isProfilePublic: data.is_profile_public ?? true,
        date_of_birth: (data as any).date_of_birth ?? null,
        skills: ((data as any).skills && typeof (data as any).skills === 'string') ? 
                (data as any).skills.split(',') : 
                Array.isArray((data as any).skills) ? (data as any).skills : [],
        languages: ((data as any).languages && typeof (data as any).languages === 'string') ? 
                  (data as any).languages.split(',') : 
                  Array.isArray((data as any).languages) ? (data as any).languages : [],
        social: typeof data.social === 'object' && data.social !== null ? {
          facebook: (data.social as SocialData).facebook ?? null,
          instagram: (data.social as SocialData).instagram ?? null,
          imdb: (data.social as SocialData).imdb ?? null,
          website: (data.social as SocialData).website ?? null
        } : null
      } as unknown as Profile;

      return profileData;
    },
    enabled: !!user?.id,
    refetchOnWindowFocus: false
  });

  React.useEffect(() => {
    // Set YouTube URL from profile if it exists
    if (profile?.introduction && (
      profile.introduction.includes('youtube.com') || 
      profile.introduction.includes('youtu.be')
    )) {
      setYoutubeUrl(profile.introduction);
    }
  }, [profile]);

  // Handle profile image upload
  const handleProfileImageUploaded = async (url: string) => {
    if (!user?.id) return;

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ profile_image: url })
        .eq('id', user.id);

      if (error) throw error;

      // Invalidate query to refresh profile data
      queryClient.invalidateQueries({ queryKey: ['profile-media'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      queryClient.invalidateQueries({ queryKey: ['my-profile'] });

      toast({
        title: 'Profile image updated',
        description: 'Your profile image has been updated successfully.',
      });
    } catch (error) {
      console.error('Error updating profile image:', error);
      toast({
        title: 'Update failed',
        description: error instanceof Error ? error.message : 'Could not update profile image',
        variant: 'destructive'
      });
    }
  };

  // Handle gallery images upload
  const handleGalleryImagesUploaded = async (urls: string[]) => {
    if (!user?.id) return;

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ photos: urls })
        .eq('id', user.id);

      if (error) throw error;

      // Invalidate query to refresh profile data
      queryClient.invalidateQueries({ queryKey: ['profile-media'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      queryClient.invalidateQueries({ queryKey: ['my-profile'] });

      toast({
        title: 'Gallery updated',
        description: 'Your photo gallery has been updated successfully.',
      });
    } catch (error) {
      console.error('Error updating gallery:', error);
      toast({
        title: 'Update failed',
        description: error instanceof Error ? error.message : 'Could not update photo gallery',
        variant: 'destructive'
      });
    }
  };

  // Handle YouTube URL save
  const handleSaveYoutubeUrl = async () => {
    if (!user?.id) return;

    // Validate URL
    if (youtubeUrl && !isValidYouTubeUrl(youtubeUrl)) {
      toast({
        title: 'Invalid URL',
        description: 'Please enter a valid YouTube URL.',
        variant: 'destructive'
      });
      return;
    }

    setIsSaving(true);

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ introduction: youtubeUrl })
        .eq('id', user.id);

      if (error) throw error;

      // Invalidate query to refresh profile data
      queryClient.invalidateQueries({ queryKey: ['profile-media'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      queryClient.invalidateQueries({ queryKey: ['my-profile'] });

      toast({
        title: 'Video URL saved',
        description: 'Your introduction video has been updated successfully.',
      });
    } catch (error) {
      console.error('Error updating video URL:', error);
      toast({
        title: 'Update failed',
        description: error instanceof Error ? error.message : 'Could not update video URL',
        variant: 'destructive'
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <ProfileLayout activeTab="media">
        <div className="space-y-6 animate-pulse">
          <Card>
            <CardHeader>
              <div className="h-6 w-48 bg-gray-200 rounded-md"></div>
              <div className="h-4 w-64 bg-gray-100 rounded-md"></div>
            </CardHeader>
            <CardContent>
              <div className="h-48 w-48 bg-gray-200 rounded-full mx-auto"></div>
            </CardContent>
          </Card>
        </div>
      </ProfileLayout>
    );
  }

  if (error || !profile) {
    return (
      <ProfileLayout activeTab="media">
        <Card className="mb-6">
          <CardContent className="p-6 text-center">
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Film className="w-10 h-10 text-red-500" />
            </div>
            <h2 className="text-2xl font-bold mb-2">Profile Error</h2>
            <p className="text-gray-600 mb-4">
              {error instanceof Error ? error.message : 'Could not load profile media'}
            </p>
            <Button onClick={() => navigate('/profile')}>
              Back to Profile
            </Button>
          </CardContent>
        </Card>
      </ProfileLayout>
    );
  }

  return (
    <ProfileLayout activeTab="media">
      <Tabs defaultValue="images" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-6">
          <TabsTrigger value="images">
            <ImageIcon className="h-4 w-4 mr-2" />
            Images & Photos
          </TabsTrigger>
          <TabsTrigger value="video">
            <Youtube className="h-4 w-4 mr-2" />
            Introduction Video
          </TabsTrigger>
        </TabsList>

        <TabsContent value="images" className="space-y-6">
          {/* Profile Image Section */}
          <Card>
            <CardHeader>
              <CardTitle>Profile Image</CardTitle>
              <CardDescription>This image will be shown as your main profile picture</CardDescription>
            </CardHeader>
            <CardContent>
              <ProfileImageUpload 
                onImageUploaded={handleProfileImageUploaded}
                currentImage={profile.profileImage || undefined}
              />
            </CardContent>
          </Card>

          {/* Gallery Section */}
          <Card>
            <CardHeader>
              <CardTitle>Photo Gallery</CardTitle>
              <CardDescription>
                Add multiple photos to showcase your appearance and work
              </CardDescription>
            </CardHeader>
            <CardContent>
              <GalleryUpload 
                onImagesUploaded={handleGalleryImagesUploaded}
                currentImages={profile.photos || []}
                maxImages={9}
              />
            </CardContent>
            <CardFooter className="text-xs text-gray-500">
              You can upload up to 9 images. Each image should be less than 5MB.
            </CardFooter>
          </Card>
        </TabsContent>

        <TabsContent value="video" className="space-y-6">
          {/* YouTube Video Section */}
          <Card>
            <CardHeader>
              <CardTitle>Introduction Video</CardTitle>
              <CardDescription>
                Add a YouTube video to introduce yourself to casting directors
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="youtube-url">YouTube Video URL</Label>
                <div className="flex mt-1.5">
                  <Input
                    id="youtube-url"
                    placeholder="https://www.youtube.com/watch?v=..."
                    value={youtubeUrl}
                    onChange={(e) => setYoutubeUrl(e.target.value)}
                    className="flex-1"
                  />
                  <Button 
                    className="ml-2" 
                    onClick={handleSaveYoutubeUrl}
                    disabled={isSaving}
                  >
                    {isSaving ? 'Saving...' : 'Save'}
                  </Button>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Paste the full URL of your YouTube video
                </p>
              </div>

              {/* Preview */}
              {youtubeUrl && isValidYouTubeUrl(youtubeUrl) && (
                <div className="mt-4">
                  <h3 className="text-sm font-medium mb-2">Preview</h3>
                  <div className="aspect-video bg-gray-100 rounded-md overflow-hidden">
                    <iframe
                      className="w-full h-full"
                      src={getYouTubeEmbedUrl(youtubeUrl)}
                      title="YouTube video"
                      allowFullScreen
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    />
                  </div>
                </div>
              )}

              <div className="bg-blue-50 border border-blue-200 rounded-md p-4 text-blue-800 text-sm">
                <h4 className="font-medium mb-1 flex items-center">
                  <Film className="h-4 w-4 mr-1" />
                  Video Tips
                </h4>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Keep your introduction video short (1-2 minutes)</li>
                  <li>Make sure you have good lighting and clear audio</li>
                  <li>Show your personality and range as an actor</li>
                  <li>Mention relevant experience and skills</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </ProfileLayout>
  );
} 