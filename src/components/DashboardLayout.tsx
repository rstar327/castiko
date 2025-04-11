import React, { ReactNode, useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  User, 
  Settings, 
  Bell, 
  LogOut, 
  ChevronRight,
  Menu,
  X,
  Home
} from 'lucide-react';
import { useAuth } from '@/context/auth';
import { useToast } from '@/hooks/use-toast';
import SimpleFooter from '@/components/shared/SimpleFooter';

interface DashboardLayoutProps {
  children: ReactNode;
  title: string;
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children, title }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { user, logout, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  // If not authenticated, redirect to login
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
    }
  }, [isAuthenticated, navigate, location]);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleLogout = () => {
    try {
      logout();
      toast({
        title: "Logged out successfully",
      });
      navigate('/');
    } catch (error) {
      console.error('Logout error:', error);
      toast({
        title: "Logout failed",
        description: "Please try again",
        variant: "destructive"
      });
    }
  };

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  const closeSidebar = () => {
    if (isMobile) {
      setIsSidebarOpen(false);
    }
  };

  const navItems = [
    {
      name: 'Home',
      path: '/',
      icon: <Home className="w-5 h-5" />,
    },
    {
      name: 'My Profile',
      path: '/my-profile',
      icon: <User className="w-5 h-5" />,
    },
    {
      name: 'Notifications',
      path: '/notifications',
      icon: <Bell className="w-5 h-5" />,
    },
    {
      name: 'Settings',
      path: '/settings',
      icon: <Settings className="w-5 h-5" />,
    },
  ];

  // Add overlay for mobile when sidebar is open
  const overlay = isMobile && isSidebarOpen && (
    <div 
      className="fixed inset-0 bg-black/30 z-20" 
      onClick={() => setIsSidebarOpen(false)}
    />
  );

  return (
    <div className="min-h-screen bg-gray-50 flex font-sans">
      {overlay}
      
      {/* Mobile sidebar toggle - moved to top right */}
      <button 
        className="fixed top-4 right-4 z-50 p-2 rounded-full bg-white shadow-md md:hidden"
        onClick={toggleSidebar}
      >
        {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>
      
      {/* Sidebar - changed to slide from right */}
      <div 
        className={`fixed inset-y-0 right-0 w-64 bg-white border-l border-gray-200 z-30 transform transition-transform duration-300 ease-in-out ${
          isMobile && !isSidebarOpen ? 'translate-x-full' : 'translate-x-0'
        } md:translate-x-0 md:static md:inset-y-0 md:left-0 md:right-auto md:border-r md:border-l-0`}
      >
        <div className="h-full flex flex-col">
          <div className="px-6 pt-8 pb-6 border-b border-gray-200">
            <Link to="/">
              <img 
                src="/logo.png" 
                alt="Castiko Logo" 
                className="h-10 w-auto object-contain"
                style={{ 
                  filter: 'contrast(1.1) brightness(0.95)',
                  maxWidth: '150px',
                  isolation: 'isolate',
                  mixBlendMode: 'multiply',
                  backgroundColor: 'transparent'
                }}
              />
            </Link>
          </div>
          
          <div className="flex-1 overflow-y-auto py-6 px-4">
            <nav className="space-y-1">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={closeSidebar}
                  className={`flex items-center px-4 py-3 text-sm font-medium ${
                    location.pathname === item.path
                      ? 'bg-primary text-white'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {item.icon}
                  <span className="ml-3">{item.name}</span>
                  {location.pathname === item.path && (
                    <ChevronRight className="ml-auto h-4 w-4" />
                  )}
                </Link>
              ))}
            </nav>
          </div>
          
          <div className="p-4 border-t border-gray-200">
            <button
              onClick={handleLogout}
              className="flex w-full items-center px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-100"
            >
              <LogOut className="w-5 h-5" />
              <span className="ml-3">Log out</span>
            </button>
          </div>
        </div>
      </div>
      
      {/* Main content - adjusted to accommodate right sidebar */}
      <div className="flex-1 flex flex-col">
        <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-20">
          <div className="px-4 sm:px-6 py-4 flex items-center justify-between">
            <h1 className="text-xl font-semibold text-gray-900">{title}</h1>
            
            <div className="flex items-center">
              {user && (
                <Link
                  to="/profile"
                  className="text-sm font-medium text-primary hover:text-primary/80 hidden sm:inline mr-4"
                >
                  My Profile
                </Link>
              )}
              {user && user.isProfilePublic && (
                <Link
                  to={`/actor/${user.id}`}
                  className="text-sm font-medium text-gray-500 hover:text-gray-700 hidden sm:inline"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View Public Profile
                </Link>
              )}
            </div>
          </div>
        </header>
        
        <main className="py-6 px-4 sm:px-6 flex-grow">
          {children}
        </main>
        
        <SimpleFooter />
      </div>
    </div>
  );
};

export default DashboardLayout;
