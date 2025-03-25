import React from 'react';
import { useAuth } from '@/context/auth';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Eye, EyeOff, Info } from 'lucide-react';

interface ProfileVisibilityProps {
  isPublic: boolean;
  onVisibilityChange: (isPublic: boolean) => void;
}

export function ProfileVisibility({ isPublic, onVisibilityChange }: ProfileVisibilityProps) {
  const [isPending, setIsPending] = React.useState(false);
  const [currentVisibility, setCurrentVisibility] = React.useState(isPublic);
  const { user } = useAuth();
  const { toast } = useToast();

  // Update local state when prop changes
  React.useEffect(() => {
    setCurrentVisibility(isPublic);
  }, [isPublic]);

  const handleToggle = async (checked: boolean) => {
    setCurrentVisibility(checked);
    
    // Only save to DB if we have a user
    if (user?.id) {
      setIsPending(true);
      
      try {
        const { error } = await supabase
          .from('profiles')
          .update({ is_profile_public: checked })
          .eq('id', user.id);
          
        if (error) throw error;
        
        // Notify parent component
        onVisibilityChange(checked);
        
        toast({
          title: 'Visibility updated',
          description: checked 
            ? 'Your profile is now public and visible to everyone.' 
            : 'Your profile is now private and only visible to you.',
        });
      } catch (error) {
        console.error('Error updating profile visibility:', error);
        
        // Revert UI state on error
        setCurrentVisibility(isPublic);
        
        toast({
          title: 'Error',
          description: 'Failed to update profile visibility. Please try again.',
          variant: 'destructive'
        });
      } finally {
        setIsPending(false);
      }
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {currentVisibility ? (
            <Eye className="h-5 w-5 text-green-500" />
          ) : (
            <EyeOff className="h-5 w-5 text-amber-500" />
          )}
          Profile Visibility
        </CardTitle>
        <CardDescription>
          Control who can see your profile information
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between py-2">
          <div className="space-y-0.5">
            <Label 
              htmlFor="public-profile" 
              className="text-base font-medium"
            >
              Public Profile
            </Label>
            <p className="text-sm text-gray-500">
              Allow casting directors and others to discover your profile
            </p>
          </div>
          <Switch 
            id="public-profile" 
            checked={currentVisibility}
            onCheckedChange={handleToggle}
            disabled={isPending}
          />
        </div>
        
        {!currentVisibility && (
          <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-md flex items-start gap-3">
            <Info className="h-5 w-5 text-amber-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm text-amber-800">
                Your profile is currently private. Only you can see it.
              </p>
              <p className="text-sm text-amber-700 mt-1">
                Make it public to be discovered by casting directors.
              </p>
            </div>
          </div>
        )}
      </CardContent>
      <CardFooter className="flex justify-between border-t pt-4">
        <p className="text-xs text-gray-500">
          Last updated: {new Date().toLocaleDateString()}
        </p>
        {isPending && (
          <p className="text-xs text-gray-500">Updating...</p>
        )}
      </CardFooter>
    </Card>
  );
} 