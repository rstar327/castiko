
import React from 'react';
import { Link } from 'react-router-dom';
import { Linkedin, Dribbble, Instagram } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

const Footer = () => {
  return (
    <footer className="bg-[#f5f5f5] py-16 px-4 sm:px-6 rounded-t-[40px]">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
          <div>
            <h3 className="text-lg font-semibold mb-4 text-gray-900 font-vollkorn">Castiko</h3>
            <p className="text-gray-600 font-catamaran">
              Your professional acting portfolio, simplified.
            </p>
          </div>
          <div>
            <h4 className="text-sm font-vollkorn font-medium mb-4 text-gray-900">Features</h4>
            <ul className="space-y-2">
              <li><a href="#" className="text-gray-600 hover:text-black transition-colors text-sm font-catamaran">Portfolio Creation</a></li>
              <li><a href="#" className="text-gray-600 hover:text-black transition-colors text-sm font-catamaran">View Notifications</a></li>
              <li><a href="#" className="text-gray-600 hover:text-black transition-colors text-sm font-catamaran">Media Gallery</a></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-vollkorn font-medium mb-4 text-gray-900">Company</h4>
            <ul className="space-y-2">
              <li><Link to="/about" className="text-gray-600 hover:text-black transition-colors text-sm font-catamaran">About Us</Link></li>
              <li><Link to="/terms" className="text-gray-600 hover:text-black transition-colors text-sm font-catamaran">Terms & Conditions</Link></li>
              <li><Link to="/faqs" className="text-gray-600 hover:text-black transition-colors text-sm font-catamaran">FAQs</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-vollkorn font-medium mb-4 text-gray-900">Support</h4>
            <ul className="space-y-2">
              <li><a href="#" className="text-gray-600 hover:text-black transition-colors text-sm font-catamaran">Contact</a></li>
              <li><a href="#" className="text-gray-600 hover:text-black transition-colors text-sm font-catamaran">Support Creator</a></li>
              <li><a href="#" className="text-gray-600 hover:text-black transition-colors text-sm font-catamaran">Feedback</a></li>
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
