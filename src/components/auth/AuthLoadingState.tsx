import React from 'react';
import { Button } from '@/components/ui/button';
import { AlertCircle, Loader2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import AuthLayout from '@/components/layouts/AuthLayout';

interface AuthLoadingStateProps {
  error?: Error | null;
  onRetry?: () => void;
}

const AuthLoadingState = ({ error, onRetry }: AuthLoadingStateProps) => {
  if (error) {
    return (
      <AuthLayout title="Authentication Error">
        <div className="w-full space-y-4">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error.message}</AlertDescription>
          </Alert>
          {onRetry && (
            <Button 
              variant="outline" 
              onClick={onRetry}
              className="w-full"
            >
              Retry Authentication
            </Button>
          )}
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Checking Authentication">
      <div className="flex flex-col items-center gap-4 py-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-muted-foreground text-sm">Please wait a moment...</p>
      </div>
    </AuthLayout>
  );
};

export default AuthLoadingState;
