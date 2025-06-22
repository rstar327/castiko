import React from 'react';
import { motion } from 'framer-motion';

const HeroSection = () => {
  const fadeIn = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.5 }
  };

  return (
    <section className="py-16 md:py-32 bg-gradient-to-br from-pink-50 via-orange-50 to-yellow-50 min-h-[90vh] flex items-center justify-center">
      <motion.div 
        className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-center"
        initial="initial"
        animate="animate"
      >
        <div className="text-center">
          <motion.h1 
            className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold leading-tight text-gray-900"
            variants={fadeIn}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            Share your acting <br />
            <span className="block sm:inline">
              profile <span style={{ color: "#780177" }}>like a pro.</span>
            </span>
          </motion.h1>
        </div>
      </motion.div>
    </section>
  );
};

export default HeroSection;
