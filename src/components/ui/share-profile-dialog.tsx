import * as React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Copy, Share2, ExternalLink, AlertCircle, CheckCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface ShareProfileDialogProps {
  profile: {
    id: string;
    username: string | null;
    first_name: string | null;
    last_name: string | null;
    isProfilePublic?: boolean;
    is_profile_public?: boolean | null;
  };
  trigger?: React.ReactNode;
  className?: string;
}

export function ShareProfileDialog({ profile, trigger, className }: ShareProfileDialogProps) {
  const { toast } = useToast();
  const [isOpen, setIsOpen] = React.useState(false);
  const [copied, setCopied] = React.useState(false);

  // Determine if profile is public
  const isProfilePublic = profile.isProfilePublic ?? profile.is_profile_public ?? false;
  
  // Generate profile URLs
  const baseUrl = window.location.origin;
  const usernameUrl = profile.username ? `${baseUrl}/${profile.username}` : null;
  const idUrl = `${baseUrl}/actor/${profile.id}`;
  
  // Determine which URL to use as primary
  const primaryUrl = usernameUrl || idUrl;
  const hasCustomUsername = !!profile.username;
  
  // Profile name for display
  const profileName = `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || 'Profile';

  const handleCopyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast({
        title: "Link Copied!",
        description: "Profile link has been copied to your clipboard.",
        variant: "default"
      });
      
      // Reset copied state after 2 seconds
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy URL:', error);
      toast({
        title: "Copy Failed",
        description: "Unable to copy link. Please select and copy manually.",
        variant: "destructive"
      });
    }
  };

  const handleNativeShare = async () => {
    if (!navigator.share) {
      handleCopyUrl(primaryUrl);
      return;
    }

    try {
      await navigator.share({
        title: `${profileName} - Actor Profile on Castiko`,
        text: `Check out ${profileName}'s acting profile on Castiko!`,
        url: primaryUrl
      });
      
      toast({
        title: "Profile Shared",
        description: "Profile shared successfully!",
        variant: "default"
      });
    } catch (error) {
      // User cancelled or share failed, fallback to copy
      if (error instanceof Error && error.name !== 'AbortError') {
        handleCopyUrl(primaryUrl);
      }
    }
  };

  const handleOpenUrl = () => {
    window.open(primaryUrl, '_blank', 'noopener,noreferrer');
  };

  // Check if native sharing is supported
  const isNativeShareSupported = typeof navigator !== 'undefined' && 'share' in navigator;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button className={className}>
            <Share2 className="h-4 w-4 mr-2" />
            Share Profile
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="h-5 w-5" />
            Share {profileName}
          </DialogTitle>
          <DialogDescription>
            Share your profile with others by copying the link or using your device's share feature.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Profile Status Alert */}
          {!isProfilePublic ? (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                This profile is currently set to private. Make your profile public first to share it with others.
              </AlertDescription>
            </Alert>
          ) : (
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                Your profile is public and ready to share!
              </AlertDescription>
            </Alert>
          )}

          {/* Username Status */}
          {!hasCustomUsername && isProfilePublic && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>Tip:</strong> Set a custom username in your profile settings to get a shorter, more memorable link like castiko.com/yourname
              </AlertDescription>
            </Alert>
          )}

          {/* Primary URL */}
          <div className="space-y-2">
            <Label htmlFor="profile-url" className="text-sm font-medium">
              {hasCustomUsername ? 'Your Custom Profile URL' : 'Your Profile URL'}
            </Label>
            <div className="flex gap-2">
              <Input
                id="profile-url"
                value={primaryUrl}
                readOnly
                className="flex-1"
                onClick={(e) => e.currentTarget.select()}
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleCopyUrl(primaryUrl)}
                className="shrink-0"
              >
                {copied ? (
                  <CheckCircle className="h-4 w-4" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>

          {/* Alternative URL (if username exists, show ID URL as alternative) */}
          {hasCustomUsername && (
            <div className="space-y-2">
              <Label htmlFor="alt-profile-url" className="text-sm font-medium text-gray-600">
                Alternative URL (ID-based)
              </Label>
              <div className="flex gap-2">
                <Input
                  id="alt-profile-url"
                  value={idUrl}
                  readOnly
                  className="flex-1 text-sm"
                  onClick={(e) => e.currentTarget.select()}
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleCopyUrl(idUrl)}
                  className="shrink-0"
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          {isProfilePublic && (
            <div className="flex gap-2 pt-2">
              <Button
                onClick={handleNativeShare}
                className="flex-1"
                disabled={!isProfilePublic}
              >
                <Share2 className="h-4 w-4 mr-2" />
                {isNativeShareSupported ? 'Share' : 'Copy Link'}
              </Button>
              <Button
                variant="outline"
                onClick={handleOpenUrl}
                disabled={!isProfilePublic}
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                Preview
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
} 