import React, { useState, useEffect, useCallback } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/auth';
import { supabase } from '@/integrations/supabase/client';
import { CheckCircle, Copy, Check, X, Loader2 } from 'lucide-react';

// Get the base URL from the current environment
const baseURL = window.location.origin;

// Debounce utility function
const useDebounce = (value: string, delay: number) => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
};

const Settings = () => {
  const { toast } = useToast();
  const { user, updateUser } = useAuth();
  const [isPublic, setIsPublic] = useState(true);
  const [username, setUsername] = useState('');
  const [originalUsername, setOriginalUsername] = useState(''); // Track original username
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [savedProfileUrl, setSavedProfileUrl] = useState('');
  
  // Username availability checking states
  const [isCheckingUsername, setIsCheckingUsername] = useState(false);
  const [usernameAvailability, setUsernameAvailability] = useState<{
    isAvailable: boolean | null;
    message: string;
    isChecking: boolean;
  }>({
    isAvailable: null,
    message: '',
    isChecking: false
  });

  // Debounce username for availability checking
  const debouncedUsername = useDebounce(username, 500);
  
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
          setOriginalUsername(data.username || ''); // Store original username
        }
      } catch (error) {
        console.error('Error loading profile settings:', error);
      }
    }
    
    fetchProfileData();
  }, [user?.id]);

  // Check username availability when debounced username changes
  useEffect(() => {
    const checkUsernameAvailability = async () => {
      // Don't check if username is empty, too short, or same as original
      if (!debouncedUsername || debouncedUsername.length < 3) {
        setUsernameAvailability({
          isAvailable: null,
          message: '',
          isChecking: false
        });
        return;
      }

      // Don't check if it's the same as the original username
      if (debouncedUsername === originalUsername) {
        setUsernameAvailability({
          isAvailable: true,
          message: 'This is your current username',
          isChecking: false
        });
        return;
      }

      setUsernameAvailability(prev => ({
        ...prev,
        isChecking: true
      }));

      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('id, username')
          .eq('username', debouncedUsername)
          .maybeSingle();

        if (error) {
          console.error('Error checking username availability:', error);
          setUsernameAvailability({
            isAvailable: null,
            message: 'Error checking availability. Please try again.',
            isChecking: false
          });
          return;
        }

        if (data) {
          // Username is taken
          setUsernameAvailability({
            isAvailable: false,
            message: 'This username is already taken. Please try another one.',
            isChecking: false
          });
        } else {
          // Username is available
          setUsernameAvailability({
            isAvailable: true,
            message: 'Great! This username is available.',
            isChecking: false
          });
        }
      } catch (error) {
        console.error('Error checking username availability:', error);
        setUsernameAvailability({
          isAvailable: null,
          message: 'Error checking availability. Please try again.',
          isChecking: false
        });
      }
    };

    checkUsernameAvailability();
  }, [debouncedUsername, originalUsername]);
  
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

    // Check if username is available before saving
    if (username && username !== originalUsername && !usernameAvailability.isAvailable) {
      toast({
        title: "Username Unavailable",
        description: "Please choose an available username before saving.",
        variant: "destructive"
      });
      return;
    }
    
    setIsSubmitting(true);
    
    try {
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

      // Update original username after successful save
      setOriginalUsername(username);
      
      // Generate shareable URL for user feedback
      const profileUrl = username ? `${baseURL}/${username}` : '';
      
      // Show success message
      setShowSuccessMessage(true);
      setSavedProfileUrl(profileUrl);
      
      // Hide success message after 5 seconds
      setTimeout(() => {
        setShowSuccessMessage(false);
      }, 5000);
      
      // Enhanced toast notifications
      toast({
        title: "✅ Settings Saved Successfully!",
        description: username 
          ? `Your profile settings have been updated. Your custom URL is ready!`
          : "Your profile settings have been updated successfully.",
        variant: "default"
      });
      
      if (profileUrl && isPublic) {
        // Additional toast for profile URL with copy functionality
        setTimeout(() => {
          toast({
            title: "🔗 Profile URL Created",
            description: `Your profile is now live at: ${profileUrl}`,
            variant: "default"
          });
        }, 1000);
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
  const canSave = isValidUsername && (username === originalUsername || usernameAvailability.isAvailable === true);
  
  return (
    <DashboardLayout title="Settings">
      <div className="space-y-8 max-w-full overflow-hidden">
        {/* Success Message Banner */}
        {showSuccessMessage && (
          <Alert className="border-green-200 bg-green-50 mx-auto max-w-full">
            <CheckCircle className="h-4 w-4 text-green-600 shrink-0" />
            <AlertDescription className="text-green-800 min-w-0">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <strong>Settings saved successfully!</strong>
                  {savedProfileUrl && (
                    <div className="mt-2">
                      <p className="text-sm">Your profile URL:</p>
                      <div className="mt-1 p-2 bg-white rounded border border-green-200 break-all overflow-hidden">
                        <span className="font-mono text-xs sm:text-sm text-green-700 block">
                          {savedProfileUrl}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
                {savedProfileUrl && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      navigator.clipboard.writeText(savedProfileUrl);
                      toast({
                        title: "Copied!",
                        description: "Profile URL copied to clipboard",
                        variant: "default"
                      });
                    }}
                    className="text-green-700 border-green-300 hover:bg-green-100 shrink-0 w-full sm:w-auto"
                  >
                    <Copy className="h-4 w-4 mr-1" />
                    Copy URL
                  </Button>
                )}
              </div>
            </AlertDescription>
          </Alert>
        )}

        <Card className="p-4 sm:p-6 max-w-full">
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
                <div className="flex mt-1 w-full">
                  <span className="inline-flex items-center px-2 sm:px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-xs sm:text-sm whitespace-nowrap">
                    {baseURL}/
                  </span>
                  <div className="relative flex-1">
                    <Input 
                      id="username" 
                      className={`rounded-l-none flex-1 min-w-0 pr-10 ${
                        !isValidUsername 
                          ? 'border-red-500' 
                          : usernameAvailability.isAvailable === false 
                            ? 'border-red-500' 
                            : usernameAvailability.isAvailable === true 
                              ? 'border-green-500' 
                              : ''
                      }`}
                      placeholder="yourname" 
                      value={username}
                      onChange={handleUsernameChange}
                    />
                    {/* Status Icon */}
                    <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                      {username && username.length >= 3 && (
                        <>
                          {usernameAvailability.isChecking ? (
                            <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
                          ) : usernameAvailability.isAvailable === true ? (
                            <Check className="h-4 w-4 text-green-500" />
                          ) : usernameAvailability.isAvailable === false ? (
                            <X className="h-4 w-4 text-red-500" />
                          ) : null}
                        </>
                      )}
                    </div>
                  </div>
                </div>
                
                {/* Username validation and availability messages */}
                {!isValidUsername && username.length > 0 && (
                  <p className="text-red-500 text-sm mt-1 flex items-center">
                    <X className="h-3 w-3 mr-1" />
                    Username must be at least 3 characters long
                  </p>
                )}
                
                {username && isValidUsername && usernameAvailability.message && (
                  <p className={`text-sm mt-1 flex items-center ${
                    usernameAvailability.isAvailable === true 
                      ? 'text-green-600' 
                      : usernameAvailability.isAvailable === false 
                        ? 'text-red-500' 
                        : 'text-gray-500'
                  }`}>
                    {usernameAvailability.isChecking ? (
                      <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                    ) : usernameAvailability.isAvailable === true ? (
                      <Check className="h-3 w-3 mr-1" />
                    ) : usernameAvailability.isAvailable === false ? (
                      <X className="h-3 w-3 mr-1" />
                    ) : null}
                    {usernameAvailability.message}
                  </p>
                )}
                
                {username && isValidUsername && usernameAvailability.isAvailable === true && (
                  <div className="text-green-600 text-sm mt-1 break-all">
                    <span className="block sm:inline">Your profile will be accessible at: </span>
                    <span className="font-mono">{baseURL}/{username}</span>
                  </div>
                )}
                
                {username && isValidUsername && isPublic && usernameAvailability.isAvailable === true && (
                  <p className="text-sm text-gray-500 mt-2">
                    Anyone can view your profile at this URL without needing to log in
                  </p>
                )}
                
                {!isPublic && username && usernameAvailability.isAvailable === true && (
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
            disabled={isSubmitting || !canSave}
          >
            {isSubmitting ? 'Saving...' : 'Save Settings'}
          </Button>
        </Card>
        
        <Card className="p-4 sm:p-6 border-red-200 max-w-full">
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
