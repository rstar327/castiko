import React, { useState, useEffect } from 'react';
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
import { supabase } from '@/integrations/supabase/client';

interface BurgerMenuProps {
  isProfilePublic?: boolean;
  username?: string;
}

const BurgerMenu = ({ isProfilePublic, username }: BurgerMenuProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  // Fetch unread notification count
  const fetchUnreadCount = async () => {
    if (!user?.id) return;
    
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('id', { count: 'exact' })
        .eq('user_id', user.id)
        .eq('read', false);
        
      if (!error) {
        setUnreadCount(data?.length || 0);
      }
    } catch (err) {
      console.error('Error fetching unread notification count:', err);
    }
  };

  // Set up real-time subscription for notification count updates
  useEffect(() => {
    if (user?.id) {
      // Fetch initial count
      fetchUnreadCount();

      // Set up real-time subscription
      const channel = supabase
        .channel(`notifications-count:${user.id}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'notifications',
            filter: `user_id=eq.${user.id}`
          },
          (payload) => {
            console.log('Notification change detected, updating count');
            // Refetch count when notifications change
            fetchUnreadCount();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [user?.id]);

  const handleNavigation = (path: string) => {
    setIsOpen(false);
    navigate(path);
  };

  const handleNotificationsNavigation = () => {
    setIsOpen(false);
    navigate('/notifications');
    // Reset count when user visits notifications page
    setUnreadCount(0);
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
      {/* Burger Menu Button with Notification Badge */}
      <Button
        variant="ghost"
        size="icon"
        className="absolute top-3 right-4 rounded-full bg-white shadow-sm"
        style={{ 
          position: 'fixed',
          top: '12px',
          right: '16px'
        }}
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? "Close menu" : "Open menu"}
      >
        {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        
        {/* Notification Badge */}
        {unreadCount == 0 ? (
          <span className="ml-auto bg-green-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-medium">
            {unreadCount}
          </span>):(
          <span className="ml-auto bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-medium">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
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
            
            {/* Notifications with Badge */}
            <Button
              variant="ghost"
              className="justify-start relative"
              onClick={handleNotificationsNavigation}
            >
              <Bell className="mr-2 h-4 w-4" />
              Notifications
              {unreadCount == 0 ? (
                <span className="ml-auto bg-green-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-medium">
                  {unreadCount}
                </span>):(
                <span className="ml-auto bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-medium">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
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