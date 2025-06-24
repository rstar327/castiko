import React from 'react';
import { Coffee } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

const CreatorStorySection = () => {
  return (
    <section className="py-20 bg-white bg-gradient-to-br from-blue-50 to-indigo-50 ">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <Card className="overflow-hidden border-0 shadow-lg">
          <CardContent className="p-0">
            <div className="grid md:grid-cols-2">
              <div className="p-8 md:p-12 flex flex-col justify-center">
                <h2 className="text-3xl font-bold mb-4 text-green-600 hover:text-green-800 text-left">It's free.</h2>
                <p className="text-gray-600 mb-6 text-left">
                  Shiv here. I just made this tool for myself, and thought I'll share it with you too. 
                  This is what <a href="https://castiko.com/shivtandan" target="_blank" rel="noopener noreferrer" className="underline text-blue-600 hover:text-blue-800 transition-colors duration-200"> my profile</a> looks like. If you find this useful, you can say thanks by buying me a coffee :)
                </p>
                <Button asChild variant="outline" size="sm" className="w-fit hover:border-[#780177] hover:text-[#780177] transition-colors">
                  <a href="https://buymeacoffee.com/shivtandan" className="inline-flex items-center">
                    <Coffee className="mr-2 h-4 w-4" /> Buy me a coffee
                  </a>
                </Button>
              </div>
              <div className="h-full min-h-[300px] flex items-center justify-center p-8">
                <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                  <img 
                    src="/my pic.jpeg" 
                    alt="Profile Screenshot" 
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
};

export default CreatorStorySection;
