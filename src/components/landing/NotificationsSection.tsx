import React from 'react';
import { motion } from 'framer-motion';
import { Bell, Check, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

const NotificationsSection = () => {
  return (
    <section id="features" className="py-24 bg-[#f8f7f6]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-3xl shadow-xl overflow-hidden">
          <div className="grid md:grid-cols-2 gap-16 items-center p-8 md:p-12">
            <motion.div 
              className="text-left"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              <h2 className="text-4xl font-bold mb-6 text-gray-900 font-vollkorn">Get Notified When Your Profile Gets Viewed</h2>
              <p className="text-lg text-gray-700 mb-8 font-catamaran">
                I hate sending my profile out and not knowing if the other person even opened it. 
                So I made a notification thing. Send your link, and if they click it, you'll know immediately.
              </p>
              <ul className="space-y-4 mb-8">
                {[
                  // "Real-time notifications when someone views your profile",
                  // "Track how much time they spent looking at your work",
                  // "Follow up at the perfect moment"
                ].map((item, i) => (
                  <li key={i} className="flex items-start">
                    <span className="mr-3 bg-black rounded-full p-1 text-white">
                      <Check className="h-4 w-4" />
                    </span>
                    <span className="text-gray-700 font-catamaran">{item}</span>
                  </li>
                ))}
              </ul>
              
              </motion.div>
            
            
            <motion.div 
              className="relative"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              <div className="relative overflow-hidden rounded-2xl shadow-lg">
                <div className="aspect-w-4 aspect-h-3">
                  <img 
                    src="https://unsplash.com/photos/message-speech-bubble-icon-with-notification-bell-on-yellow-background-incoming-message-notification-service-3d-render-illustration-hiz10TbuegY?q=80&w=800&auto=format&fit=crop"
                    alt="Notification Feature" 
                    className="object-cover w-full h-full" 
                  />
                </div>
                <div className="absolute top-4 right-4 p-2 bg-green-500 text-white rounded-full animate-pulse">
                  <Bell className="h-5 w-5" />
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default NotificationsSection;
