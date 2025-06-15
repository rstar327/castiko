import React from 'react';
import { motion } from 'framer-motion';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

const FAQSection = () => {
  const faqs = [
    {
      question: "Is Castiko really free?",
      answer: "Yes! Castiko is completely free to use. You can create your profile, upload your content, and share your link without any cost."
    },
    {
      question: "How do I make my profile public?",
      answer: "Once you've created your profile and added your content, you can toggle your profile to 'Public' in your settings. This will generate a shareable link that you can send to anyone."
    },
    {
      question: "Can I customize my profile URL?",
      answer: "Yes! You can set a custom username for your profile, which will create a clean, professional URL like castiko.com/yourname instead of a random ID."
    },
    {
      question: "What types of media can I upload?",
      answer: "You can upload photos, videos, and other media files to showcase your work. We support most common image and video formats."
    },
    {
      question: "Will I get notified when someone views my profile?",
      answer: "Yes! When someone clicks on your profile link, you'll receive a notification so you know when your profile has been viewed."
    }
  ];

  return (
    <section className="py-12 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div 
          className="text-center mb-8"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <h2 className="text-3xl font-bold text-gray-900 sm:text-4xl">
            Frequently Asked Questions
          </h2>
          <p className="mt-4 text-lg text-gray-600">
            Got questions? We've got answers.
          </p>
        </motion.div>

        <motion.div 
          className="max-w-3xl mx-auto"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <Accordion type="single" collapsible className="space-y-4">
            {faqs.map((faq, index) => (
              <AccordionItem 
                key={index} 
                value={`item-${index}`} 
                className="border border-gray-100 rounded-lg overflow-hidden px-4 bg-white"
              >
                <AccordionTrigger className="text-left py-4 hover:no-underline">
                  <span className="font-medium text-gray-900">{faq.question}</span>
                </AccordionTrigger>
                <AccordionContent className="pb-4 text-left">
                  <p className="text-gray-600 whitespace-pre-line text-left">{faq.answer}</p>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </motion.div>
      </div>
    </section>
  );
};

export default FAQSection; 