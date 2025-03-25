import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/auth';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { User, Settings, LogOut, Home, Layout, Menu, X } from 'lucide-react';

const Navbar = () => {
  const { isAuthenticated, logout, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isProfileRoute = location.pathname.startsWith('/profile');
  const isDashboardRoute = location.pathname.startsWith('/dashboard');

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 backdrop-blur-lg bg-white/80 border-b border-gray-100">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex-shrink-0">
            <Link to="/" className="text-xl font-semibold bg-gradient-to-r from-primary to-blue-700 bg-clip-text text-transparent">
              Castiko
            </Link>
          </div>
          
          <nav className="hidden md:flex space-x-8">
            <Link to="/#features" className="text-gray-700 hover:text-primary transition-colors text-sm font-medium">Features</Link>
            <Link to="/#how-it-works" className="text-gray-700 hover:text-primary transition-colors text-sm font-medium">How It Works</Link>
            <Link to="/notifications" className="text-gray-700 hover:text-primary transition-colors text-sm font-medium">Notifications</Link>
            <Link to="/faqs" className="text-gray-700 hover:text-primary transition-colors text-sm font-medium">FAQs</Link>
          </nav>

          <div className="flex items-center space-x-4">
            {isAuthenticated ? (
              <div className="flex items-center space-x-2 sm:space-x-4">
                {!isDashboardRoute && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="hidden sm:flex items-center gap-2"
                    onClick={() => navigate('/dashboard')}
                  >
                    <Layout className="h-4 w-4" />
                    Dashboard
                  </Button>
                )}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className="rounded-full">
                      <User className="h-4 w-4 sm:mr-2" />
                      <span className="hidden sm:inline">{user?.firstName || 'My Profile'}</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    {!isProfileRoute && (
                      <>
                        <DropdownMenuItem asChild>
                          <Link to="/profile" className="flex items-center">
                            <User className="h-4 w-4 mr-2" />
                            View Profile
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link to="/profile/edit" className="flex items-center">
                            <Settings className="h-4 w-4 mr-2" />
                            Edit Profile
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                      </>
                    )}
                    {!isDashboardRoute && (
                      <>
                        <DropdownMenuItem asChild>
                          <Link to="/dashboard" className="flex items-center md:hidden">
                            <Layout className="h-4 w-4 mr-2" />
                            Dashboard
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator className="md:hidden" />
                      </>
                    )}
                    <DropdownMenuItem onClick={handleLogout} className="text-red-600">
                      <LogOut className="h-4 w-4 mr-2" />
                      Sign Out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ) : (
              <>
                <Link to="/login" className="hidden sm:inline-flex text-gray-700 hover:text-primary transition-colors text-sm font-medium">
                  Sign In
                </Link>
                <Button asChild size="sm" className="rounded-full">
                  <Link to="/signup">Get Started</Link>
                </Button>
              </>
            )}
            
            <button
              onClick={toggleMobileMenu}
              className="md:hidden inline-flex items-center justify-center p-2 rounded-md text-gray-700 hover:text-primary hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary"
            >
              {isMobileMenuOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <Menu className="h-6 w-6" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden">
            <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
              <Link to="/#features" className="block px-3 py-2 text-base font-medium text-gray-700 hover:text-primary hover:bg-gray-50 rounded-md">Features</Link>
              <Link to="/#how-it-works" className="block px-3 py-2 text-base font-medium text-gray-700 hover:text-primary hover:bg-gray-50 rounded-md">How It Works</Link>
              <Link to="/notifications" className="block px-3 py-2 text-base font-medium text-gray-700 hover:text-primary hover:bg-gray-50 rounded-md">Notifications</Link>
              <Link to="/faqs" className="block px-3 py-2 text-base font-medium text-gray-700 hover:text-primary hover:bg-gray-50 rounded-md">FAQs</Link>
              {!isAuthenticated && (
                <Link to="/login" className="block px-3 py-2 text-base font-medium text-gray-700 hover:text-primary hover:bg-gray-50 rounded-md">Sign In</Link>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
