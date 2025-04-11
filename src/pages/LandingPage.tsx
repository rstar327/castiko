import React, { useRef } from 'react';
import Navbar from '@/components/landing/Navbar';
import HowItWorksSection from '@/components/landing/HowItWorksSection';
// ... other imports

const LandingPage = () => {
  const howItWorksRef = useRef<HTMLDivElement>(null);
  
  return (
    <>
      <Navbar howItWorksRef={howItWorksRef} />
      {/* Other sections */}
      <HowItWorksSection ref={howItWorksRef} />
      {/* Other sections */}
    </>
  );
};

export default LandingPage; 