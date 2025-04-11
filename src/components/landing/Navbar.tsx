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
    const timer = setTimeout(() => {
      setNavbarStable(true);
    }, 200);
    
    return () => clearTimeout(timer);
  }, []);

  // Listen to scroll events
  useEffect(() => {
    const handleScroll = () => {
      if (location.pathname === '/') {
        setNavTransparent(window.scrollY < 50);
      } else {
        setNavTransparent(false);
      }
    };

    window.addEventListener('scroll', handleScroll);
    handleScroll();
    
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, [location.pathname]);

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
          <Link to="/" className="text-2xl font-bold text-primary">
            Castiko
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
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuLabel>My Account</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => navigate('/my-profile')}>
                      <UserCircle className="h-4 w-4 mr-2" />
                      My Profile
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate('/settings')}>
                      <Settings className="h-4 w-4 mr-2" />
                      Settings
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate('/faqs')}>
                      <HelpCircle className="h-4 w-4 mr-2" />
                      FAQs
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => navigate('/dashboard')}>
                      Dashboard
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleLogout} className="text-red-600">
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
            <Button variant="ghost" size="sm" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
              <Menu className="h-6 w-6" />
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
                <Link 
                  to="/dashboard" 
                  className="flex items-center px-3 py-2 rounded-md hover:bg-gray-100"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Dashboard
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
