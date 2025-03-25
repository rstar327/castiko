import React from 'react';
import { useNavigate } from 'react-router-dom';
import { UserCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';

const IncompleteProfile = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto w-20 h-20 mb-4">
            <UserCircle className="w-full h-full text-gray-400" />
          </div>
          <CardTitle className="text-2xl font-bold">Complete Your Profile</CardTitle>
          <CardDescription>
            Please complete your profile to make it visible to casting directors and production houses.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm text-amber-800">
            <p>Your profile is incomplete. To make the most of Castiko:</p>
            <ul className="list-disc ml-4 mt-2 space-y-1">
              <li>Add your basic information</li>
              <li>Upload your headshots and portfolio</li>
              <li>List your skills and experience</li>
              <li>Connect your social profiles</li>
            </ul>
          </div>
          <Button 
            className="w-full"
            onClick={() => navigate('/profile/edit')}
          >
            Complete Your Profile
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default IncompleteProfile; 