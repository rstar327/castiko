import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

const PrivacyPolicy = () => {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto py-12 px-4 sm:px-6 lg:py-16 lg:px-8">
        <div className="mb-8">
          <Link to="/" className="inline-flex items-center text-primary hover:text-primary/80">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Home
          </Link>
        </div>
        
        <div className="bg-white shadow rounded-lg p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-6 text-left">Privacy Policy</h1>
          <p className="text-gray-600 mb-4 text-left">Last Updated: June 15, 2023</p>
          
          <div className="prose prose-blue max-w-none text-left">
            <p>
              At Castiko, we take your privacy seriously. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our service.
            </p>
            
            <h2 className="text-left">1. Information We Collect</h2>
            <p>
              We collect information that you provide directly to us, including:
            </p>
            <ul className="list-disc pl-5 text-left">
              <li>Account information (name, email, password)</li>
              <li>Profile information (photos, videos, personal details)</li>
              <li>Professional information (skills, experience, education)</li>
              <li>Communication preferences</li>
            </ul>
            
            <h2 className="text-left">2. How We Use Your Information</h2>
            <p>
              We use the information we collect to:
            </p>
            <ul className="list-disc pl-5 text-left">
              <li>Provide and maintain our service</li>
              <li>Process your transactions</li>
              <li>Send you technical notices and support messages</li>
              <li>Communicate with you about products, services, and events</li>
              <li>Improve our service and develop new features</li>
            </ul>
            
            <h2 className="text-left">3. Information Sharing</h2>
            <p>
              We do not sell or rent your personal information to third parties. We may share your information with:
            </p>
            <ul className="list-disc pl-5 text-left">
              <li>Service providers who assist in our operations</li>
              <li>Professional advisors and consultants</li>
              <li>Law enforcement when required by law</li>
            </ul>
            
            <h2 className="text-left">4. Data Security</h2>
            <p>
              We implement appropriate technical and organizational measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction.
            </p>
            
            <h2 className="text-left">5. Your Rights</h2>
            <p>
              You have the right to:
            </p>
            <ul className="list-disc pl-5 text-left">
              <li>Access your personal information</li>
              <li>Correct inaccurate information</li>
              <li>Request deletion of your information</li>
              <li>Object to processing of your information</li>
              <li>Withdraw consent at any time</li>
            </ul>
            
            <h2 className="text-left">6. Contact Us</h2>
            <p>
              If you have any questions about this Privacy Policy, please contact us at privacy@castiko.com.
            </p>
          </div>
        </div>
      </div>
      
      <footer className="border-t mt-12 py-8 bg-white">
        <div className="max-w-6xl mx-auto px-4 text-center text-gray-500 text-sm">
          <p>© {new Date().getFullYear()} Castiko. All rights reserved.</p>
          <div className="mt-2">
            <Link to="/terms" className="text-primary hover:text-primary/80 mx-2">Terms & Conditions</Link>
            <span>•</span>
            <Link to="/faqs" className="text-primary hover:text-primary/80 mx-2">FAQs</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default PrivacyPolicy; 