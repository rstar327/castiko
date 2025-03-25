import React from 'react';
import { Button } from '@/components/ui/button';
import { AlertCircle, Loader2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface AuthLoadingStateProps {
  error?: Error | null;
  onRetry?: () => void;
}

const AuthLoadingState = ({ error, onRetry }: AuthLoadingStateProps) => {
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md space-y-4">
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
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-muted-foreground text-sm">Checking authentication status...</p>
      </div>
    </div>
  );
};

export default AuthLoadingState;
