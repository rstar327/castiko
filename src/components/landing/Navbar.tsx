import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/auth';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { 
  User, 
  Menu, 
  ChevronDown, 
  LogOut, 
  Settings, 
  HelpCircle,
  UserCircle
} from 'lucide-react';

export default function Navbar({ howItWorksRef }: { howItWorksRef?: React.RefObject<HTMLDivElement> }) {
  const { user, isAuthenticated, logout, isLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [navTransparent, setNavTransparent] = useState(location.pathname === '/');
  const [navbarStable, setNavbarStable] = useState(false);

  // Prevent flickering during initial render
  useEffect(() => {
    // Simple timeout to stabilize navbar after initial render
    const timer = setTimeout(() => {
      if (!navbarStable) {
        setNavbarStable(true);
      }
    }, 200);
    
    return () => clearTimeout(timer);
  }, [navbarStable]); // Only run if navbarStable changes, avoiding unnecessary re-renders

  // Listen to scroll events with better error handling
  useEffect(() => {
    let isActive = true; // Track if effect is active
    
    const handleScroll = () => {
      try {
        // Only update state if component is still mounted
        if (!isActive) return;
        
        if (location.pathname === '/') {
          const shouldBeTransparent = window.scrollY < 50;
          if (navTransparent !== shouldBeTransparent) {
            setNavTransparent(shouldBeTransparent);
          }
        } else if (navTransparent !== false) {
          setNavTransparent(false);
        }
      } catch (err) {
        // Prevent errors from breaking the UI
        console.error('Error in scroll handler:', err);
      }
    };

    try {
      window.addEventListener('scroll', handleScroll);
      // Call once to set initial state without triggering re-renders
      handleScroll();
      
      return () => {
        isActive = false; // Mark effect as inactive on cleanup
        window.removeEventListener('scroll', handleScroll);
      };
    } catch (err) {
      console.error('Error setting up scroll listener:', err);
      return () => {}; // Return empty cleanup function
    }
  }, [location.pathname, navTransparent]);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const navbarClass = `fixed w-full z-50 transition-all duration-300 ${
    navTransparent ? 'bg-transparent' : 'bg-white shadow-sm'
  }`;

  if (!navbarStable) {
    return (
      <div className="fixed w-full z-50 h-16 bg-white shadow-sm">
        <div className="container mx-auto px-4 h-full flex items-center justify-between">
          <div className="animate-pulse bg-gray-200 w-24 h-6 rounded"></div>
          <div className="animate-pulse bg-gray-200 w-40 h-8 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <nav className={navbarClass}>
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center">
            <img 
              src="/logo-transparent.png" 
              alt="Castiko Logo" 
              className="h-14 w-auto object-contain"
              style={{ 
                filter: 'contrast(1.1) brightness(0.95)',
                maxWidth: '180px',
                isolation: 'isolate',
                mixBlendMode: 'multiply',
                backgroundColor: 'transparent'
              }}
            />
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-6">
            {isLoading ? (
              <div className="animate-pulse bg-gray-200 w-24 h-8 rounded"></div>
            ) : isAuthenticated ? (
              <div className="flex items-center space-x-4">
                {/* User Menu Dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="flex items-center space-x-2 px-2">
                      <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center">
                        <User className="h-4 w-4" />
                      </div>
                      <ChevronDown className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56" key={user?.id || 'guest'}>
                    <DropdownMenuLabel>My Account</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onSelect={() => navigate('/my-profile')}>
                      <UserCircle className="h-4 w-4 mr-2" />
                      My Profile
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => navigate('/settings')}>
                      <Settings className="h-4 w-4 mr-2" />
                      Settings
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => navigate('/faqs')}>
                      <HelpCircle className="h-4 w-4 mr-2" />
                      FAQs
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onSelect={handleLogout} className="text-red-600">
                      <LogOut className="h-4 w-4 mr-2" />
                      Logout
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ) : (
              <div className="flex items-center">
                <Button onClick={() => navigate('/login')}>
                  Login
                </Button>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="text-[#780177]"
            >
              <svg 
                xmlns="http://www.w3.org/2000/svg" 
                width="24" 
                height="24" 
                viewBox="0 0 24 24" 
                fill="none" 
                stroke="currentColor" 
                strokeWidth="2" 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                className="h-6 w-6"
              >
                <line x1="4" x2="20" y1="12" y2="12"></line>
                <line x1="4" x2="20" y1="6" y2="6"></line>
                <line x1="4" x2="20" y1="18" y2="18"></line>
              </svg>
            </Button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden pt-4 pb-3 space-y-3 border-t mt-3 bg-white">
            {isAuthenticated && (
              <>
                <Link 
                  to="/my-profile" 
                  className="flex items-center px-3 py-2 rounded-md hover:bg-gray-100"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <UserCircle className="h-4 w-4 mr-2" />
                  My Profile
                </Link>
                <Link 
                  to="/settings" 
                  className="flex items-center px-3 py-2 rounded-md hover:bg-gray-100"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Settings className="h-4 w-4 mr-2" />
                  Settings
                </Link>
                <Link 
                  to="/faqs" 
                  className="flex items-center px-3 py-2 rounded-md hover:bg-gray-100"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <HelpCircle className="h-4 w-4 mr-2" />
                  FAQs
                </Link>
                <button 
                  onClick={() => {
                    handleLogout();
                    setMobileMenuOpen(false);
                  }} 
                  className="w-full text-left px-3 py-2 rounded-md text-red-600 hover:bg-red-50 flex items-center"
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  Logout
                </button>
              </>
            )}
            {!isAuthenticated && (
              <div className="flex flex-col space-y-2">
                <Button 
                  onClick={() => {
                    navigate('/login');
                    setMobileMenuOpen(false);
                  }}
                >
                  Login
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}
