import React, { forwardRef } from 'react';
import { motion } from 'framer-motion';
const HowItWorksSection = forwardRef<HTMLDivElement>((props, ref) => {
  return (
    <section id="how-it-works" className="py-20 bg-white" ref={ref}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold mb-4 text-gray-900">How it works</h2>
      
        </div>

        <div className="relative">
          {/* Connection line */}
          <div className="absolute left-1/2 transform -translate-x-1/2 top-10 h-[calc(100%-80px)] w-1 bg-gray-200 hidden md:block"></div>
          
          <div className="grid md:grid-cols-3 gap-12 relative">
            {/* Step 1 */}
          <motion.div 
            className="relative cursor-pointer"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <div className="hover:scale-[1.01] transition-transform bg-white rounded-xl shadow-sm p-8 border border-gray-100 h-full hover:shadow-md transition-shadow">
              <div className="h-16 w-16 rounded-full flex items-center justify-center text-white text-xl font-bold mb-6 relative z-10 mx-auto" style={{ backgroundColor: "#780177" }}>
                1
              </div>
              <h3 className="text-xl font-semibold mb-3 text-center text-gray-900">Create Your Profile</h3>
              <p className="text-gray-600 text-center">
              <a
              href="https://www.castiko.com/signup"
              className="underline text-[#780177] hover:text-green-600 transition-colors"
                >
              Sign up
              </a>{" "}
              and add your photos, videos, and professional details to your portfolio.
              </p>      
            </div>
          </motion.div>


            {/* Step 2 */}
            <motion.div 
              className="relative"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <div className="hover:scale-[1.01] transition-transform bg-white rounded-xl shadow-sm p-8 border border-gray-100 h-full hover:shadow-md transition-shadow">
                <div className="h-16 w-16 rounded-full flex items-center justify-center text-white text-xl font-bold mb-6 relative z-10 mx-auto" style={{ backgroundColor: "#780177" }}>2</div>
                <h3 className="text-xl font-semibold mb-3 text-center text-gray-900">Make It Public</h3>
                <p className="text-gray-600 text-center">
                  Toggle your profile to public and get your unique shareable link.
                </p>
              </div>
            </motion.div>

            {/* Step 3 */}
            <motion.div 
              className="relative"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.4 }}
            >
              <div className="hover:scale-[1.01] transition-transform bg-white rounded-xl shadow-sm p-8 border border-gray-100 h-full hover:shadow-md transition-shadow">
                <div className="h-16 w-16 rounded-full flex items-center justify-center text-white text-xl font-bold mb-6 relative z-10 mx-auto" style={{ backgroundColor: "#780177" }}>3</div>
                <h3 className="text-xl font-semibold mb-3 text-center text-gray-900">Share With Anyone</h3>
                <p className="text-gray-600 text-center">
                  You'll get a notification whenever your profile gets viewed.
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
});

HowItWorksSection.displayName = 'HowItWorksSection';

export default HowItWorksSection;
