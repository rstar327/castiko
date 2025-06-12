import React, { useRef } from 'react';
import Navbar from '@/components/landing/Navbar';
import HeroSection from '@/components/landing/HeroSection';
import HowItWorksSection from '@/components/landing/HowItWorksSection';
import CreatorStorySection from '@/components/landing/CreatorStorySection';
import NotificationsSection from '@/components/landing/NotificationsSection';
import OtherWorkSection from '@/components/landing/OtherWorkSection';
import FAQSection from '@/components/landing/FAQSection';
import Footer from '@/components/landing/Footer';

const Index = () => {
  const howItWorksRef = useRef<HTMLDivElement>(null);
  
  return (
    <div className="min-h-screen bg-white overflow-x-hidden">
      <div className="flex flex-col w-full">
        <Navbar howItWorksRef={howItWorksRef} />
        <main className="flex-1">
          <HeroSection />
          <div ref={howItWorksRef}>
            <HowItWorksSection />
          </div>
          <CreatorStorySection />
          <NotificationsSection />
          <OtherWorkSection />
          <FAQSection />
        </main>
        <Footer />
      </div>
    </div>
  );
};

export default Index;
