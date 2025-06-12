import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

const TermsAndConditions = () => {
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
          <h1 className="text-3xl font-bold text-gray-900 mb-6 text-left">Terms and Conditions</h1>
          <p className="text-gray-600 mb-4 text-left">Last Updated: June 15, 2023</p>
          
          <div className="prose prose-blue max-w-none text-left">
            <p>
              Welcome to Castiko. Please read these Terms and Conditions carefully before using our service.
            </p>
            
            <h2 className="text-left">1. Acceptance of Terms</h2>
            <p>
              By accessing or using Castiko, you agree to be bound by these Terms and Conditions and our Privacy Policy. 
              If you disagree with any part of the terms, you may not access the service.
            </p>
            
            <h2 className="text-left">2. Description of Service</h2>
            <p>
              Castiko provides a platform for actors to create, manage, and share their professional profiles. 
              We are not an agency or management company, and do not guarantee employment or audition opportunities.
            </p>
            
            <h2 className="text-left">3. User Accounts</h2>
            <p>
              When you create an account with us, you must provide accurate and complete information. 
              You are responsible for safeguarding the password and for all activities that occur under your account.
            </p>
            
            <h2 className="text-left">4. User Content</h2>
            <p>
              You retain all rights to the content you post on Castiko. However, by posting content, you grant 
              us a non-exclusive, worldwide, royalty-free license to use, display, and distribute your content in connection 
              with the service.
            </p>
            <p>
              You represent and warrant that:
            </p>
            <ul className="list-disc pl-5 text-left">
              <li>You own the content you post or have the right to use it and grant us the rights as per these terms.</li>
              <li>The posting of your content does not violate the privacy rights, publicity rights, copyrights, contract rights, 
                  or any other rights of any person.</li>
            </ul>
            
            <h2 className="text-left">5. Prohibited Activities</h2>
            <p>
              You agree not to:
            </p>
            <ul className="list-disc pl-5 text-left">
              <li>Use the service for any illegal purpose or in violation of any laws</li>
              <li>Post misleading or fraudulent information</li>
              <li>Impersonate another person or entity</li>
              <li>Harass, abuse, or harm another person</li>
              <li>Attempt to gain unauthorized access to the service or its related systems</li>
            </ul>
            
            <h2 className="text-left">6. Termination</h2>
            <p>
              We may terminate or suspend your account immediately, without prior notice, for conduct that we believe 
              violates these Terms or is harmful to other users, us, or third parties, or for any other reason at our sole discretion.
            </p>
            
            <h2 className="text-left">7. Limitation of Liability</h2>
            <p>
              In no event shall Castiko, its directors, employees, partners, agents, suppliers, or affiliates, 
              be liable for any indirect, incidental, special, consequential or punitive damages, including without limitation, 
              loss of profits, data, use, goodwill, or other intangible losses, resulting from your access to or use of or inability 
              to access or use the service.
            </p>
            
            <h2 className="text-left">8. Changes to Terms</h2>
            <p>
              We reserve the right to modify or replace these Terms at any time. If a revision is material, we will try to 
              provide at least 30 days' notice prior to any new terms taking effect.
            </p>
            
            <h2 className="text-left">9. Contact Us</h2>
            <p>
              If you have any questions about these Terms, please contact us at legal@castiko.com.
            </p>
          </div>
        </div>
      </div>
      
      <footer className="border-t mt-12 py-8 bg-white">
        <div className="max-w-6xl mx-auto px-4 text-center text-gray-500 text-sm">
          <p>© {new Date().getFullYear()} Castiko. All rights reserved.</p>
          <div className="mt-2">
            <Link to="/privacy" className="text-primary hover:text-primary/80 mx-2">Privacy Policy</Link>
            <span>•</span>
            <Link to="/faqs" className="text-primary hover:text-primary/80 mx-2">FAQs</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default TermsAndConditions;
