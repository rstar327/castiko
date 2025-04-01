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
import { Bell, User, Menu, ChevronDown, LogOut } from 'lucide-react';

export default function Navbar() {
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

  // Listen to scroll events to make navbar background solid when scrolling down
  useEffect(() => {
    const handleScroll = () => {
      if (location.pathname === '/') {
        setNavTransparent(window.scrollY < 50);
      } else {
        setNavTransparent(false);
      }
    };

    window.addEventListener('scroll', handleScroll);
    handleScroll(); // Initial check
    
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

  // Styles according to page location and scroll
  const navbarClass = `fixed w-full z-50 transition-all duration-300 ${
    navTransparent ? 'bg-transparent' : 'bg-white shadow-sm'
  }`;

  // Don't render the navbar fully until it's stable to prevent flickering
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
            <Link to="/features" className="text-gray-600 hover:text-gray-900">Features</Link>
            <Link to="/how-it-works" className="text-gray-600 hover:text-gray-900">How It Works</Link>
            <Link to="/notifications" className="text-gray-600 hover:text-gray-900">Notifications</Link>
            <Link to="/faqs" className="text-gray-600 hover:text-gray-900">FAQs</Link>

            {isLoading ? (
              <div className="animate-pulse bg-gray-200 w-24 h-8 rounded"></div>
            ) : isAuthenticated ? (
          <div className="flex items-center space-x-4">
                {/* Notifications */}
                <Link to="/notifications" className="text-gray-600 hover:text-gray-900 relative">
                  <Bell className="h-5 w-5" />
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
                    3
                  </span>
                </Link>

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
              <div className="flex items-center space-x-3">
                <Button variant="ghost" onClick={() => navigate('/login')}>
                  Login
                </Button>
                <Button onClick={() => navigate('/register')}>
                  Register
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
          <div className="md:hidden pt-4 pb-3 space-y-3 border-t mt-3">
            <Link 
              to="/features" 
              className="block px-3 py-2 rounded-md hover:bg-gray-100"
              onClick={() => setMobileMenuOpen(false)}
            >
              Features
            </Link>
            <Link 
              to="/how-it-works" 
              className="block px-3 py-2 rounded-md hover:bg-gray-100"
              onClick={() => setMobileMenuOpen(false)}
            >
              How It Works
            </Link>
            <Link 
              to="/notifications" 
              className="block px-3 py-2 rounded-md hover:bg-gray-100"
              onClick={() => setMobileMenuOpen(false)}
            >
              Notifications
            </Link>
            <Link 
              to="/faqs" 
              className="block px-3 py-2 rounded-md hover:bg-gray-100"
              onClick={() => setMobileMenuOpen(false)}
            >
              FAQs
            </Link>
            
            {isAuthenticated ? (
              <>
                <div className="border-t pt-3 mt-3">
                  <Link 
                    to="/dashboard" 
                    className="block px-3 py-2 rounded-md hover:bg-gray-100"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Dashboard
                  </Link>
                  <button 
                    onClick={() => {
                      handleLogout();
                      setMobileMenuOpen(false);
                    }} 
                    className="w-full mt-3 text-left px-3 py-2 rounded-md text-red-600 hover:bg-red-50 flex items-center"
                  >
                    <LogOut className="h-4 w-4 mr-2" />
                    Logout
                  </button>
                </div>
              </>
            ) : (
              <div className="flex flex-col space-y-2 pt-3 mt-3 border-t">
                <Button 
                  variant="outline" 
                  onClick={() => {
                    navigate('/login');
                    setMobileMenuOpen(false);
                  }}
                >
                  Login
                </Button>
                <Button 
                  onClick={() => {
                    navigate('/register');
                    setMobileMenuOpen(false);
                  }}
                >
                  Register
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}
