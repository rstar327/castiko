import React from 'react';

interface ImdbLogoProps {
  className?: string;
}

export const ImdbLogo: React.FC<ImdbLogoProps> = ({ className = "h-5 w-5" }) => {
  return (
    <div className={`flex items-center justify-center ${className}`}>
      <img 
        src="https://yt3.googleusercontent.com/v9COMuQA-lnNR2j16Ufm8Sx82NgvXCiFU-AE-DYkd51wqRYuG0HLVhBvuDTsCaAs-iSL7lON=s900-c-k-c0x00ffffff-no-rj" 
        alt="IMDb Logo" 
        className={`object-contain ${className}`}
      />
    </div>
  );
};

export default ImdbLogo; 