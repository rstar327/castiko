import React from 'react';
import { Link } from 'react-router-dom';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { ArrowLeft } from 'lucide-react';
import { motion } from 'framer-motion';

const FAQs = () => {
  // FAQ data with the new content
  const faqs = [
    {
      question: "Why is this free?",
      answer: "I earn from my other work in the entertainment industry… I'm a writer-director and songwriter. This project is just my way of giving back to my community. Trying to solve a problem for actors, many of whom are my closest friends.\n\nIf you like it and are using it, let me know - I'm @khayaalishiv on Insta. You can also say thanks by buying me a coffee!"
    },
    {
      question: "What are your plans with this?",
      answer: "I had started Castiko a long time ago - some of you might remember the iconic The Castiko Space in Versova. My hope is to just help make some very disorganized parts of our beloved industry a little more organized. I don't have any plans to add things to this app, but you can drop me a message if you want to request features or anything. I'll do my best."
    },
    {
      question: "Who are you?",
      answer: "I am a writer-director and songwriter. I also act, and run a YouTube channel called Fixing Education. I am also a new dad of a wondrous little 4 month old boy, which is great because I have been cracking dad jokes for years already…"
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-gradient-to-b from-primary/10 to-white pt-16 pb-12">
        <div className="max-w-3xl mx-auto py-12 px-4 sm:px-6 lg:py-16 lg:px-8">
          <div className="mb-8">
            <Link to="/" className="inline-flex items-center text-primary hover:text-primary/80">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Home
            </Link>
          </div>
          
          <motion.div 
            className="text-left mb-10"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="text-4xl font-bold text-gray-900 mb-4">FAQs</h1>
          </motion.div>
        </div>
      </div>
      
      <div className="max-w-3xl mx-auto -mt-8 px-4 sm:px-6 lg:px-8 pb-16">
        {/* FAQ Accordion */}
        <motion.div 
          className="bg-white shadow-lg rounded-xl p-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <Accordion type="single" collapsible className="space-y-4">
            {faqs.map((faq, index) => (
              <AccordionItem 
                key={index} 
                value={`item-${index}`} 
                className="border border-gray-100 rounded-lg overflow-hidden px-4"
              >
                <AccordionTrigger className="text-left py-4 hover:no-underline">
                  <span className="font-medium text-gray-900">{faq.question}</span>
                </AccordionTrigger>
                <AccordionContent className="pb-4">
                  <p className="text-gray-600 whitespace-pre-line">{faq.answer}</p>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </motion.div>
      </div>
      
      <footer className="border-t mt-12 py-8 bg-white">
        <div className="max-w-6xl mx-auto px-4 text-center text-gray-500 text-sm">
          <p>© {new Date().getFullYear()} Castiko. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default FAQs;
