import React from 'react';
import Navbar from '@/components/landing/Navbar';
import HeroSection from '@/components/landing/HeroSection';
import HowItWorksSection from '@/components/landing/HowItWorksSection';
import CreatorStorySection from '@/components/landing/CreatorStorySection';
import NotificationsSection from '@/components/landing/NotificationsSection';
import OtherWorkSection from '@/components/landing/OtherWorkSection';
import Footer from '@/components/landing/Footer';

const Index = () => {
  return (
    <div className="min-h-screen bg-white overflow-x-hidden">
      <div className="flex flex-col w-full">
        <Navbar />
        <main className="flex-1">
          <HeroSection />
          <HowItWorksSection />
          <CreatorStorySection />
          <NotificationsSection />
          <OtherWorkSection />
        </main>
        <Footer />
      </div>
    </div>
  );
};

export default Index;
