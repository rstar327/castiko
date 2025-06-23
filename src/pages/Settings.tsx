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
import { CheckCircle, Copy, AlertCircle, Check, X, Loader2 } from 'lucide-react';

// Get the base URL from the current environment
const baseURL = window.location.origin;

const Settings = () => {
  const { toast } = useToast();
  const { user, updateUser } = useAuth();
  const [isPublic, setIsPublic] = useState(true);
  const [username, setUsername] = useState('');
  const [originalUsername, setOriginalUsername] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [savedProfileUrl, setSavedProfileUrl] = useState('');
  
  // Username availability checking states
  const [isCheckingUsername, setIsCheckingUsername] = useState(false);
  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null);
  const [usernameError, setUsernameError] = useState<string>('');
  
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
          const currentUsername = data.username || '';
          setUsername(currentUsername);
          setOriginalUsername(currentUsername);
        }
      } catch (error) {
        console.error('Error loading profile settings:', error);
      }
    }
    
    fetchProfileData();
  }, [user?.id]);

  // Debounced username availability check
  const checkUsernameAvailability = useCallback(async (usernameToCheck: string) => {
    if (!usernameToCheck || usernameToCheck.length < 3) {
      setUsernameAvailable(null);
      setUsernameError('');
      return;
    }

    // If username hasn't changed from original, it's available
    if (usernameToCheck === originalUsername) {
      setUsernameAvailable(true);
      setUsernameError('');
      return;
    }

    setIsCheckingUsername(true);
    setUsernameError('');

    try {
      const { data: existingUser, error: checkError } = await supabase
        .from('profiles')
        .select('id, username')
        .eq('username', usernameToCheck)
        .neq('id', user?.id || '')
        .maybeSingle();

      if (checkError) {
        console.error('Error checking username:', checkError);
        setUsernameError('Error checking username availability');
        setUsernameAvailable(null);
        return;
      }

      if (existingUser) {
        setUsernameAvailable(false);
        setUsernameError('This username is already taken. Please choose another one.');
      } else {
        setUsernameAvailable(true);
        setUsernameError('');
      }
    } catch (error) {
      console.error('Username check error:', error);
      setUsernameError('Error checking username availability');
      setUsernameAvailable(null);
    } finally {
      setIsCheckingUsername(false);
    }
  }, [user?.id, originalUsername]);

  // Debounce username checking
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (username && username.length >= 3) {
        checkUsernameAvailability(username);
      } else {
        setUsernameAvailable(null);
        setUsernameError('');
        setIsCheckingUsername(false);
      }
    }, 500); // 500ms debounce

    return () => clearTimeout(timeoutId);
  }, [username, checkUsernameAvailability]);
  
  const handleUsernameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Only allow alphanumeric characters and underscores
    const sanitizedValue = e.target.value.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase();
    setUsername(sanitizedValue);
    
    // Reset availability state when user types
    if (sanitizedValue !== username) {
      setUsernameAvailable(null);
      setUsernameError('');
    }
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

    // Additional validation before saving
    if (username && username.length < 3) {
      toast({
        title: "Invalid Username",
        description: "Username must be at least 3 characters long.",
        variant: "destructive"
      });
      return;
    }

    if (username && usernameAvailable === false) {
      toast({
        title: "Username Unavailable",
        description: "This username is already taken. Please choose another one.",
        variant: "destructive"
      });
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      // Double-check username availability before saving (in case of race conditions)
      if (username && username !== originalUsername) {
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
          setUsernameAvailable(false);
          setUsernameError('This username is already taken. Please choose another one.');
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
  const canSave = isValidUsername && (usernameAvailable !== false) && !isCheckingUsername;

  // Get username status icon and styling
  const getUsernameStatus = () => {
    if (!username || username.length < 3) return null;
    
    if (isCheckingUsername) {
      return <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />;
    }
    
    if (usernameAvailable === true) {
      return <Check className="h-4 w-4 text-green-500" />;
    }
    
    if (usernameAvailable === false) {
      return <X className="h-4 w-4 text-red-500" />;
    }
    
    return null;
  };

  const getUsernameInputClassName = () => {
    let baseClass = "rounded-l-none flex-1 min-w-0";
    
    if (!isValidUsername) {
      return `${baseClass} border-red-500`;
    }
    
    if (username && username.length >= 3) {
      if (isCheckingUsername) {
        return `${baseClass} border-blue-300`;
      }
      if (usernameAvailable === true) {
        return `${baseClass} border-green-500`;
      }
      if (usernameAvailable === false) {
        return `${baseClass} border-red-500`;
      }
    }
    
    return baseClass;
  };
  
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
            <div className="flex items-center">
              <div className="flex-1 mr-4 text-left">
                <Label htmlFor="profile-visibility" className="text-base text-left">Profile Visibility</Label>
                <p className="text-sm text-gray-500 mt-1 text-left">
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
                      className={getUsernameInputClassName()}
                      placeholder="yourname" 
                      value={username}
                      onChange={handleUsernameChange}
                    />
                    {username && username.length >= 3 && (
                      <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                        {getUsernameStatus()}
                      </div>
                    )}
                  </div>
                </div>
                
                {/* Username validation messages */}
                {!isValidUsername && username.length > 0 && (
                  <div className="flex items-center gap-2 text-red-500 text-sm mt-1">
                    <AlertCircle className="h-4 w-4" />
                    <span>Username must be at least 3 characters long</span>
                  </div>
                )}
                
                {usernameError && (
                  <div className="flex items-center gap-2 text-red-500 text-sm mt-1">
                    <AlertCircle className="h-4 w-4" />
                    <span>{usernameError}</span>
                  </div>
                )}
                
                {isCheckingUsername && (
                  <div className="flex items-center gap-2 text-blue-500 text-sm mt-1">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Checking availability...</span>
                  </div>
                )}
                
                {usernameAvailable === true && username && isValidUsername && (
                  <div className="flex items-center gap-2 text-green-600 text-sm mt-1">
                    <Check className="h-4 w-4" />
                    <span>Username is available!</span>
                  </div>
                )}
                
                {username && isValidUsername && usernameAvailable !== false && (
                  <div className="text-green-600 text-sm mt-2 break-all">
                    <span className="block sm:inline">Your profile will be accessible at: </span>
                    <span className="font-mono">{baseURL}/{username}</span>
                  </div>
                )}
                
                {username && isValidUsername && isPublic && usernameAvailable !== false && (
                  <p className="text-sm text-gray-500 mt-2">
                    Anyone can view your profile at this URL without needing to log in
                  </p>
                )}
                
                {!isPublic && username && usernameAvailable !== false && (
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
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              'Save Settings'
            )}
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
