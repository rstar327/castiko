import React from 'react';
import { Link } from 'react-router-dom';
import { Linkedin, Dribbble, Instagram } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

const Footer = () => {
  return (
    <footer className="bg-[#f5f5f5] py-16 px-6 sm:px-8 rounded-t-[40px]">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
          {/* Logo Section */}
          <div className="flex justify-center md:justify-start">
            <img 
              src="/logo-transparent.png" 
              alt="Castiko Logo" 
              className="h-16 w-auto object-contain"
              style={{ 
                filter: 'contrast(1.1) brightness(0.95)',
                maxWidth: '180px',
                isolation: 'isolate',
                mixBlendMode: 'multiply',
                backgroundColor: 'transparent'
              }}
            />
          </div>
          
          {/* Tagline Section - Centered */}
          <div className="flex flex-col items-center justify-center">
            {/* <h3 className="text-2xl font-semibold mb-5 text-gray-900 font-vollkorn text-center">
              Castiko
            </h3> */}
            <p className="text-gray-600 font-catamaran text-lg max-w-[240px] text-center leading-relaxed">
              Your professional acting portfolio, simplified.
            </p>
          </div>
          
          {/* Company Links Section */}
          <div className="flex flex-col items-center md:items-end">
            <h4 className="text-xl font-vollkorn font-medium mb-8 text-gray-900">
              Company
            </h4>
            <ul className="space-y-6 text-center md:text-right">
              <li>
                <Link to="/terms" className="text-gray-600 hover:text-black transition-colors text-base font-catamaran">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="text-gray-600 hover:text-black transition-colors text-base font-catamaran">
                  Terms & Conditions
                </Link>
              </li>
              {/* <li>
                <Link to="/faqs" className="text-gray-600 hover:text-black transition-colors text-base font-catamaran">
                  FAQs
                </Link>
              </li> */}
            </ul>
          </div>
        </div>
        
        <Separator className="bg-gray-200 mb-10" />
        
        <div className="flex flex-col md:flex-row justify-between items-center">
          <p className="text-gray-600 text-sm font-catamaran mb-6 md:mb-0 text-center md:text-left">
            © {new Date().getFullYear()} All rights reserved.
          </p>
          <div className="flex space-x-8">
            <a href="#" className="text-gray-600 hover:text-black transition-colors" aria-label="LinkedIn">
              <Linkedin className="h-5 w-5" />
            </a>
            <a href="#" className="text-gray-600 hover:text-black transition-colors" aria-label="Dribbble">
              <Dribbble className="h-5 w-5" />
            </a>
            <a href="#" className="text-gray-600 hover:text-black transition-colors" aria-label="Instagram">
              <Instagram className="h-5 w-5" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
