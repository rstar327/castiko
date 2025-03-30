import React from 'react';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

// Import the icon, but provide a fallback if it's not available
let ExclamationTriangleIcon: React.FC<React.SVGProps<SVGSVGElement>> | null = null;
try {
  // Try to import from Radix UI
  const module = require('@radix-ui/react-icons');
  ExclamationTriangleIcon = module.ExclamationTriangleIcon;
} catch (error) {
  // If import fails, we'll use a custom fallback below
  console.warn('Could not load @radix-ui/react-icons, using fallback icon');
}

// Fallback icon component
const FallbackExclamationIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    width="24" 
    height="24" 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round"
    {...props}
  >
    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
    <path d="M12 9v4" />
    <path d="M12 17h.01" />
  </svg>
);

// Use either the imported icon or our fallback
const WarningIcon = ExclamationTriangleIcon || FallbackExclamationIcon;

interface ConfigWarningProps {
  title?: string;
  description?: string;
  showFixInstructions?: boolean;
}

export const ConfigWarning: React.FC<ConfigWarningProps> = ({
  title = "Configuration Error",
  description = "There's an issue with your Supabase configuration.",
  showFixInstructions = true,
}) => {
  return (
    <Alert variant="destructive" className="mb-6">
      <WarningIcon className="h-4 w-4 mt-1" />
      <AlertTitle className="text-lg font-semibold">{title}</AlertTitle>
      <AlertDescription>
        <p className="mb-4">{description}</p>
        
        {showFixInstructions && (
          <div className="space-y-4 text-sm">
            <p className="font-semibold">How to fix this:</p>
            <ol className="list-decimal pl-5 space-y-2">
              <li>Open the <code className="bg-destructive/20 px-1 rounded">.env</code> file in your project root</li>
              <li>Update the Supabase URL to use your actual project ID:
                <pre className="bg-destructive/20 p-2 rounded my-2 overflow-x-auto">
                  VITE_SUPABASE_URL=https://your-actual-project-id.supabase.co
                </pre>
              </li>
              <li>Update the Supabase anon key with your actual key</li>
              <li>Restart your development server</li>
            </ol>
            
            <div className="mt-4">
              <a href="https://supabase.com/dashboard/project/_/settings/api" target="_blank" rel="noopener noreferrer">
                <Button variant="outline" className="text-white bg-destructive hover:bg-destructive/90">
                  Open Supabase Dashboard
                </Button>
              </a>
            </div>
          </div>
        )}
      </AlertDescription>
    </Alert>
  );
};

export default ConfigWarning; 