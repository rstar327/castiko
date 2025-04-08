import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/auth';
import { ProfileEditForm } from '@/components/profile/ProfileEditForm';
import { dbToProfile, DbProfile } from '@/types/profile';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { ExclamationTriangleIcon } from '@radix-ui/react-icons';

// Define the social type for type checking
type SocialData = {
  facebook?: string | null;
  instagram?: string | null;
  imdb?: string | null;
  website?: string | null;
};

export const ConfigWarning: React.FC<ConfigWarningProps> = ({
  title = "Configuration Error",
  description = "There's an issue with your Supabase configuration.",
  showFixInstructions = true,
}) => {
  return (
    <Alert variant="destructive" className="mb-6">
      <ExclamationTriangleIcon className="h-4 w-4 mt-1" />
      <AlertTitle className="text-lg font-semibold">{title}</AlertTitle>
      <AlertDescription>
        <p className="mb-4">{description}</p>
        
        {showFixInstructions && (
          <div className="space-y-4 text-sm">
            <p className="font-semibold">How to fix this:</p>
            <ol className="list-decimal pl-5 space-y-2">
              <li>Open the <code className="bg-destructive/20 px-1 rounded">.env</code> file in your project root</li>
              <li>Update the Supabase URL to use your actual project ID:
                <pre className="bg-destructive/20 p-2 rounded my-2 overflow-x-auto">
                  VITE_SUPABASE_URL=https://your-actual-project-id.supabase.co
                </pre>
              </li>
              <li>Update the Supabase anon key with your actual key</li>
              <li>Restart your development server</li>
            </ol>
            
            <div className="mt-4">
              <a href="https://supabase.com/dashboard/project/_/settings/api" target="_blank" rel="noopener noreferrer">
                <Button variant="outline" className="text-white bg-destructive hover:bg-destructive/90">
                  Open Supabase Dashboard
                </Button>
              </a>
            </div>
          </div>
        )}
      </AlertDescription>
    </Alert>
  );
};

export default function ProfileEditPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const { data: profile, isLoading } = useQuery({
    queryKey: ['profile', user?.id],
    queryFn: async () => {
      if (!user?.id) throw new Error('User not found');

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (error) throw error;
      if (!data) throw new Error('Profile not found');

      // Transform database data to Profile type
      const profileData = {
        ...data,
        date_of_birth: (data as any).date_of_birth ?? null,
        social: typeof data.social === 'object' && data.social !== null ? {
          facebook: (data.social as SocialData).facebook ?? null,
          instagram: (data.social as SocialData).instagram ?? null,
          imdb: (data.social as SocialData).imdb ?? null,
          website: (data.social as SocialData).website ?? null
        } : null
      } as unknown as DbProfile;

      return dbToProfile(profileData);
    },
    enabled: !!user?.id
  });

  const handleSubmit = async (formData: any) => {
    if (!user?.id) return;

    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          ...formData,
          updated_at: new Date().toISOString()
        })
        .eq('id', user.id);

      if (error) throw error;

      toast({
        title: 'Profile updated successfully'
      });
    } catch (error) {
      console.error('Error updating profile:', error);
      toast({
        title: 'Error updating profile',
        description: error instanceof Error ? error.message : 'An error occurred',
        variant: 'destructive'
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!profile) {
    return <div>Profile not found</div>;
  }

  return <ProfileEditForm profile={profile} onSubmit={handleSubmit} />;
} 