import React, { useState, useEffect } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/auth';
import { supabase } from '@/integrations/supabase/client';

// Get the base URL from the current environment
const baseURL = window.location.origin;

const Settings = () => {
  const { toast } = useToast();
  const { user, updateUser } = useAuth();
  const [isPublic, setIsPublic] = useState(true);
  const [username, setUsername] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Load user profile data when component mounts
  useEffect(() => {
    async function fetchProfileData() {
      if (!user?.id) return;
      
      try {
        // Get user profile from profiles table
        const { data, error } = await supabase
          .from('profiles')
          .select('is_profile_public, username')
          .eq('id', user.id)
          .single();
        
        if (error) {
          console.error('Error fetching profile:', error);
          return;
        }
        
        if (data) {
          // Set the profile visibility state
          setIsPublic(data.is_profile_public ?? true);
          // Set the username state
          setUsername(data.username || '');
        }
      } catch (error) {
        console.error('Error loading profile settings:', error);
      }
    }
    
    fetchProfileData();
  }, [user?.id]);
  
  const handleUsernameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Only allow alphanumeric characters and underscores
    const sanitizedValue = e.target.value.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase();
    setUsername(sanitizedValue);
  };
  
  const handleSaveSettings = async () => {
    if (!user?.id) {
      toast({
        title: "Authentication Error",
        description: "You must be logged in to save settings.",
        variant: "destructive"
      });
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      // Check if username already exists (if changed)
      if (username) {
        const { data: existingUser, error: checkError } = await supabase
          .from('profiles')
          .select('id')
          .eq('username', username)
          .neq('id', user.id)
          .maybeSingle();
        
        if (checkError) {
          throw new Error('Error checking username availability');
        }
        
        if (existingUser) {
          toast({
            title: "Username Unavailable",
            description: "This username is already taken. Please choose another one.",
            variant: "destructive"
          });
          setIsSubmitting(false);
          return;
        }
      }
      
      // Update profile in the profiles table
      const { error } = await supabase
        .from('profiles')
        .update({
          is_profile_public: isPublic,
          username: username || null,
          updated_at: new Date().toISOString()
        })
        .eq('id', user.id);
      
      if (error) {
        throw new Error('Failed to update profile settings');
      }
      
      // Also update the user metadata
      await updateUser({
        user_metadata: {
          is_profile_public: isPublic,
          username
        }
      });
      
      toast({
        title: "Settings saved",
        description: "Your profile settings have been updated successfully."
      });
      
      // Generate shareable URL for user feedback
      const profileUrl = username ? `${baseURL}/${username}` : '';
      
      if (profileUrl) {
        toast({
          title: "Profile URL Created",
          description: `Your profile is now accessible at: ${profileUrl}`
        });
      }
    } catch (error) {
      console.error('Error saving settings:', error);
      toast({
        title: "Settings Error",
        description: error instanceof Error ? error.message : "Failed to save settings. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const handleDeleteAccount = () => {
    // In a real app, this would show a confirmation dialog and then delete
    toast({
      title: "Account deletion requested",
      description: "Please check your email to confirm account deletion.",
      variant: "destructive"
    });
  };
  
  const isValidUsername = username.length >= 3 || username.length === 0;
  
  return (
    <DashboardLayout title="Settings">
      <div className="space-y-8">
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-6">Profile Settings</h2>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="profile-visibility" className="text-base">Profile Visibility</Label>
                <p className="text-sm text-gray-500 mt-1">
                  When enabled, your profile will be publicly visible and shareable
                </p>
              </div>
              <Switch 
                id="profile-visibility" 
                checked={isPublic} 
                onCheckedChange={setIsPublic}
              />
            </div>
            
            <Separator className="my-6" />
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="username">Profile URL</Label>
                <div className="flex mt-1">
                  <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm">
                    {baseURL}/
                  </span>
                  <Input 
                    id="username" 
                    className={`rounded-l-none ${!isValidUsername ? 'border-red-500' : ''}`}
                    placeholder="yourname" 
                    value={username}
                    onChange={handleUsernameChange}
                  />
                </div>
                {!isValidUsername && (
                  <p className="text-red-500 text-sm mt-1">
                    Username must be at least 3 characters long
                  </p>
                )}
                {username && isValidUsername && (
                  <p className="text-green-600 text-sm mt-1">
                    Your profile will be accessible at: {baseURL}/{username}
                  </p>
                )}
                {username && isValidUsername && isPublic && (
                  <p className="text-sm text-gray-500 mt-2">
                    Anyone can view your profile at this URL without needing to log in
                  </p>
                )}
                {!isPublic && username && (
                  <p className="text-amber-600 text-sm mt-2">
                    Note: Your profile is currently set to private. Enable "Profile Visibility" above to make it publicly accessible.
                  </p>
                )}
              </div>
            </div>
          </div>
          
          <Button 
            onClick={handleSaveSettings} 
            className="mt-6"
            disabled={isSubmitting || !isValidUsername}
          >
            {isSubmitting ? 'Saving...' : 'Save Settings'}
          </Button>
        </Card>
        
        <Card className="p-6 border-red-200">
          <h2 className="text-xl font-semibold text-red-600 mb-6">Danger Zone</h2>
          
          <p className="text-gray-600 mb-4">
            Once you delete your account, there is no going back. Please be certain.
          </p>
          
          <Button 
            variant="destructive" 
            onClick={handleDeleteAccount}
          >
            Delete Account
          </Button>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Settings;
