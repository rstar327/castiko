import React from 'react';
import { Button } from '@/components/ui/button';

const OtherWorkSection = () => {
  return (
    <section className="py-16 bg-white">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h2 className="text-2xl font-bold mb-4 text-gray-900">Enjoy.</h2>
        <p className="text-lg text-gray-600 mb-8">
          And check out my other work on my website when you get the chance!
        </p>
        <Button asChild variant="outline" className="rounded-2xl border-[#13C4A3] hover:border-[#36F1CD] hover:text-[#780177] shadow-sm transition-colors">
          <a href="https://shivtandan.com" target="_blank" rel="noopener noreferrer">
            Visit My Website
          </a>
        </Button>
      </div>
    </section>
  );
};

export default OtherWorkSection;
