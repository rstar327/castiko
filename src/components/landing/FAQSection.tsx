import React from 'react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { motion } from 'framer-motion';

const FAQSection = () => {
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
    <section className="py-20 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div 
          className="text-center mb-12"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <h2 className="text-3xl font-bold text-gray-900 sm:text-4xl">
            FAQs
          </h2>
          <p className="mt-4 text-lg text-gray-600">
            Friendly Answers to your Questions
          </p>
        </motion.div>

     <motion.div 
  className="max-w-3xl mx-auto"
  initial={{ opacity: 0, y: 20 }}
  whileInView={{ opacity: 1, y: 0 }}
  viewport={{ once: true }}
  transition={{ duration: 0.5, delay: 0.2 }}
>
  <Accordion type="single" collapsible className="space-y-6">
    {faqs.map((faq, index) => (
      <AccordionItem 
        key={index} 
        value={`item-${index}`} 
        className="border border-gray-200 rounded-xl overflow-hidden px-6 py-3 bg-white shadow-sm"
      >
        <AccordionTrigger className="text-left py-5 hover:no-underline">
          <span className="font-semibold text-lg text-gray-900">{faq.question}</span>
        </AccordionTrigger>
        <AccordionContent className="pt-2 text-left">
          <p className="text-gray-700 whitespace-pre-line text-base leading-relaxed">{faq.answer}</p>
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
