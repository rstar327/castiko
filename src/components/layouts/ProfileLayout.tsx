import React, { useEffect, useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/auth';
import { User, Settings, Image, Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';

interface ProfileLayoutProps {
  children: React.ReactNode;
  activeTab?: 'view' | 'edit' | 'media' | 'settings';
}

export default function ProfileLayout({ 
  children,
  activeTab = 'view' 
}: ProfileLayoutProps) {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isPageTransitioning, setIsPageTransitioning] = useState(false);
  
  // Prevent flickering during transitions
  useEffect(() => {
    setIsPageTransitioning(true);
    const timer = setTimeout(() => {
      setIsPageTransitioning(false);
    }, 150);
    
    return () => clearTimeout(timer);
  }, [location.pathname]);

  // Fetch profile visibility status
  const { data: profileData, isLoading: isProfileLoading } = useQuery({
    queryKey: ['profile-visibility', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('is_profile_public')
          .eq('id', user.id)
          .single();
          
        if (error) throw error;
        return data;
      } catch (error) {
        console.error('Error fetching profile visibility:', error);
        return null;
      }
    },
    enabled: !!user?.id,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });

  const isProfilePublic = profileData?.is_profile_public ?? true;

  const tabs = [
    {
      id: 'view',
      label: 'View Profile',
      icon: <User className="h-4 w-4 mr-2" />,
      path: '/my-profile'
    },
    {
      id: 'edit',
      label: 'Edit Profile',
      icon: <Settings className="h-4 w-4 mr-2" />,
      path: '/profile/edit'
    },
    {
      id: 'media',
      label: 'Media & Photos',
      icon: <Image className="h-4 w-4 mr-2" />,
      path: '/profile/media'
    }
  ];

  if (isPageTransitioning) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-pulse rounded-lg h-16 w-16 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Navigation Bar */}
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center">
            <h1 className="text-xl font-bold text-gray-900">My Profile</h1>
            {isAuthenticated && !isProfileLoading && (
              <div className="ml-4 flex items-center">
                {isProfilePublic ? (
                  <div className="flex items-center text-green-600 bg-green-50 px-2 py-1 rounded-full text-xs">
                    <Eye className="h-3 w-3 mr-1" />
                    <span>Public</span>
                  </div>
                ) : (
                  <div className="flex items-center text-amber-600 bg-amber-50 px-2 py-1 rounded-full text-xs">
                    <EyeOff className="h-3 w-3 mr-1" />
                    <span>Private</span>
                  </div>
                )}
              </div>
            )}
          </div>

          <nav>
            <Link 
              to="/dashboard" 
              className="flex items-center text-sm text-gray-600 hover:text-gray-900"
            >
              <ArrowLeft className="h-4 w-4 mr-1" />
              Back to Dashboard
            </Link>
          </nav>
        </div>
      </header>

      {/* Profile Tabs */}
      <div className="container mx-auto px-4 py-4 sticky top-16 bg-gray-50 z-10">
        <div className="flex overflow-x-auto pb-2">
          {tabs.map((tab) => (
            <Link
              key={tab.id}
              to={tab.path}
              className={`flex items-center px-4 py-2 whitespace-nowrap mr-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-primary text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
            >
              {tab.icon}
              {tab.label}
            </Link>
          ))}
        </div>
      </div>

      <Separator />

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        {children}
      </main>
    </div>
  );
} 