import React from 'react';
import { Link } from 'react-router-dom';
import { Linkedin, Dribbble, Instagram } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

const Footer = () => {
  return (
    <footer className="bg-[#f5f5f5] py-16 px-4 sm:px-6 rounded-t-[40px]">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-12">
          <div>
            <h3 className="text-xl font-semibold mb-4 text-gray-900 font-vollkorn">Castiko</h3>
            <p className="text-gray-600 font-catamaran text-base max-w-sm">
              Your professional acting portfolio, simplified.
            </p>
          </div>
          <div className="md:ml-auto">
            <h4 className="text-lg font-vollkorn font-medium mb-6 text-gray-900">Company</h4>
            <ul className="space-y-4">
              <li><Link to="/terms" className="text-gray-600 hover:text-black transition-colors text-base font-catamaran">Privacy Policy</Link></li>
              <li><Link to="/terms" className="text-gray-600 hover:text-black transition-colors text-base font-catamaran">Terms & Conditions</Link></li>
              <li><Link to="/faqs" className="text-gray-600 hover:text-black transition-colors text-base font-catamaran">FAQs</Link></li>
            </ul>
          </div>
        </div>
        
        <Separator className="bg-gray-200 mb-8" />
        
        <div className="flex flex-col md:flex-row justify-between items-center">
          <p className="text-gray-600 text-sm font-catamaran mb-4 md:mb-0">© {new Date().getFullYear()} All rights reserved.</p>
          <div className="flex space-x-6">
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
