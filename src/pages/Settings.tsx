import React, { useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';

const Settings = () => {
  const { toast } = useToast();
  const [isPublic, setIsPublic] = useState(true);
  
  const handleSaveSettings = () => {
    // In a real app, this would save to backend
    toast({
      title: "Settings saved",
      description: "Your profile settings have been updated successfully."
    });
  };
  
  const handleDeleteAccount = () => {
    // In a real app, this would show a confirmation dialog and then delete
    toast({
      title: "Account deletion requested",
      description: "Please check your email to confirm account deletion.",
      variant: "destructive"
    });
  };
  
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
                <Label htmlFor="whatsapp">WhatsApp Contact</Label>
                <Input 
                  id="whatsapp" 
                  type="tel" 
                  placeholder="+91 98765 43210"
                  className="mt-1"
                />
                <p className="text-xs text-gray-500 mt-1">
                  This number will be used for the WhatsApp contact button
                </p>
              </div>
              
              <div>
                <Label htmlFor="username">Profile URL</Label>
                <div className="flex mt-1">
                  <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm">
                    castiko.com/actor/
                  </span>
                  <Input 
                    id="username" 
                    className="rounded-l-none"
                    placeholder="yourname" 
                  />
                </div>
              </div>
            </div>
          </div>
          
          <Button onClick={handleSaveSettings} className="mt-6">
            Save Settings
          </Button>
        </Card>
        
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-6">Notification Settings</h2>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="email-notifications" className="text-base">Email Notifications</Label>
                <p className="text-sm text-gray-500 mt-1">
                  Receive email when someone views your profile
                </p>
              </div>
              <Switch id="email-notifications" defaultChecked />
            </div>
            
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="app-notifications" className="text-base">In-App Notifications</Label>
                <p className="text-sm text-gray-500 mt-1">
                  Receive notifications in the app dashboard
                </p>
              </div>
              <Switch id="app-notifications" defaultChecked />
            </div>
          </div>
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
