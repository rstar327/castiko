import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/auth';

const HeroSection = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const fadeIn = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.5 }
  };
  
  const staggerChildren = {
    animate: {
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const handleCreateProfile = () => {
    if (isAuthenticated) {
      navigate('/profile/edit');
    } else {
      navigate('/login');
    }
  };

  return (
    <section className="py-16 md:py-32 bg-gradient-to-br from-pink-50 via-orange-50 to-yellow-50 min-h-[90vh] flex items-center">
      <motion.div 
        className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
        initial="initial"
        animate="animate"
        variants={staggerChildren}
      >
        <div className="w-full max-w-3xl mx-auto md:text-center text-left">
          <motion.h1 
            className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight text-gray-900"
            variants={fadeIn}
          >
            Share your acting profile
            <span className="text-primary block sm:inline"> like a pro.</span>
          </motion.h1>
          
          <motion.p 
            className="text-base sm:text-lg md:text-xl text-gray-600 mb-8 md:mb-10 max-w-2xl md:mx-auto"
            variants={fadeIn}
          >
            Create a stunning online portfolio, showcase your best work, and share it with casting directors and agencies in seconds.
          </motion.p>
          
          <motion.div 
            className="flex flex-col sm:flex-row gap-4 sm:justify-center justify-start"
            variants={fadeIn}
          >
            <Button 
              size="lg" 
              className="w-full sm:w-auto rounded-xl bg-gray-900 hover:bg-gray-800 text-white px-6 sm:px-8 py-4 sm:py-6 h-auto shadow-md"
              onClick={handleCreateProfile}
            >
              <span className="flex items-center justify-center">Create Your Profile <ArrowRight className="ml-2 h-5 w-5" /></span>
            </Button>
            <Button asChild variant="outline" size="lg" className="w-full sm:w-auto rounded-xl bg-white text-gray-900 border-gray-200 hover:bg-gray-50 px-6 sm:px-8 py-4 sm:py-6 h-auto shadow-sm">
              <a href="#how-it-works" className="flex items-center justify-center">See How It Works</a>
            </Button>
          </motion.div>

          <motion.div 
            className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 mt-16 md:mt-20"
            variants={fadeIn}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.5 }}
          >
            <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-lg border border-gray-100">
              <h3 className="text-lg sm:text-xl font-semibold mb-2 sm:mb-3 text-gray-800">Easy Profile Creation</h3>
              <p className="text-sm sm:text-base text-gray-600">
                Claim your profile, add photos, videos, and details in minutes.
              </p>
            </div>
            <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-lg border border-gray-100">
              <h3 className="text-lg sm:text-xl font-semibold mb-2 sm:mb-3 text-gray-800">Share Anywhere</h3>
              <p className="text-sm sm:text-base text-gray-600">
                Make your profile public and share the link with anyone instantly.
              </p>
            </div>
            <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-lg border border-gray-100">
              <h3 className="text-lg sm:text-xl font-semibold mb-2 sm:mb-3 text-gray-800">Track Engagement</h3>
              <p className="text-sm sm:text-base text-gray-600">
                Get notified when your profile is viewed by casting directors.
              </p>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
};

export default HeroSection;
