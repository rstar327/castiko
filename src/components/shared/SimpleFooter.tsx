import React from 'react';
import { Link } from 'react-router-dom';

const SimpleFooter = () => {
  return (
    <footer className="py-4 bg-white border-t border-gray-100">
      <div className="container mx-auto px-4">
        <div className="flex justify-center">
          <Link to="/">
            <img 
              src="/logo-transparent.png" 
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
      </div>
    </footer>
  );
};

export default SimpleFooter; 