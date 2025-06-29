import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/auth';
import { 
  Menu, 
  X, 
  Home, 
  User, 
  Bell, 
  Settings, 
  ExternalLink, 
  LogOut, 
  Edit
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

interface BurgerMenuProps {
  isProfilePublic?: boolean;
  username?: string;
}

const BurgerMenu = ({ isProfilePublic, username }: BurgerMenuProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleNavigation = (path: string) => {
    setIsOpen(false);
    navigate(path);
  };

  const handlePublicProfileNavigation = () => {
    setIsOpen(false);
    const url = username ? `/actor/u/${username}` : `/actor/${user?.id}`;
    // Use direct location change for the public profile to prevent navigation issues
    window.location.href = url;
  };

  const handleLogout = async () => {
    setIsOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <div className="relative z-50">
      {/* Burger Menu Button */}
      <Button
        variant="ghost"
        size="icon"
        className="fixed top-3 right-4 z-50 rounded-full bg-white shadow-sm"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? "Close menu" : "Open menu"}
      >
        {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </Button>

      {/* Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sliding Menu */}
      <div 
        className={`fixed inset-y-0 right-0 w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out z-40 ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full p-4">
          <div className="flex items-center justify-between py-2">
            <h2 className="text-lg font-semibold text-primary">Menu</h2>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsOpen(false)}
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
          
          <Separator className="my-2" />
          
          <div className="flex-1 flex flex-col gap-2 mt-4">
            <Button
              variant="ghost"
              className="justify-start"
              onClick={() => handleNavigation('/')}
            >
              <Home className="mr-2 h-4 w-4" />
              Home
            </Button>
            
            <Button
              variant="ghost"
              className="justify-start"
              onClick={() => handleNavigation('/my-profile')}
            >
              <User className="mr-2 h-4 w-4" />
              View Profile
            </Button>
            
            <Button
              variant="ghost"
              className="justify-start"
              onClick={() => handleNavigation('/profile/edit')}
            >
              <Edit className="mr-2 h-4 w-4" />
              Edit Profile
            </Button>
            
            <Button
              variant="ghost"
              className="justify-start"
              onClick={() => handleNavigation('/notifications')}
            >
              <Bell className="mr-2 h-4 w-4" />
              Notifications
            </Button>
            
            {isProfilePublic && (
              <Button
                variant="ghost"
                className="justify-start"
                onClick={handlePublicProfileNavigation}
              >
                <ExternalLink className="mr-2 h-4 w-4" />
                View Public Profile
              </Button>
            )}
            
            <Button
              variant="ghost"
              className="justify-start"
              onClick={() => handleNavigation('/settings')}
            >
              <Settings className="mr-2 h-4 w-4" />
              Settings
            </Button>
          </div>
          
          <Separator className="my-2" />
          
          <Button
            variant="ghost"
            className="justify-start text-red-500 hover:text-red-700 hover:bg-red-50"
            onClick={handleLogout}
          >
            <LogOut className="mr-2 h-4 w-4" />
            Log out
          </Button>
        </div>
      </div>
    </div>
  );
};

export default BurgerMenu; 