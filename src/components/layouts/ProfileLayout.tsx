import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/context/auth';
import { User, Settings, Image, Eye, EyeOff } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

interface ProfileLayoutProps {
  children: React.ReactNode;
  activeTab?: 'view' | 'edit' | 'media' | 'settings';
}

export default function ProfileLayout({ 
  children,
  activeTab = 'view' 
}: ProfileLayoutProps) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const tabs = [
    {
      id: 'view',
      label: 'View Profile',
      icon: <User className="h-4 w-4 mr-2" />,
      path: '/profile'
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

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Navigation Bar */}
      <header className="bg-white border-b">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center">
            <h1 className="text-xl font-bold text-gray-900">My Profile</h1>
            {user && (
              <div className="ml-4 flex items-center">
                {user.isProfilePublic ? (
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
              className="text-sm text-gray-600 hover:text-gray-900"
            >
              Back to Dashboard
            </Link>
          </nav>
        </div>
      </header>

      {/* Profile Tabs */}
      <div className="container mx-auto px-4 py-4">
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