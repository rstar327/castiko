import React, { useState } from 'react';
import { useAuth } from '@/context/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { testSendNotification, diagnoseNotificationSystem } from '@/utils/notificationTester';
import { sendProfileViewNotification } from '@/services/notificationService';
import { Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';

export default function NotificationTestPage() {
  const { user } = useAuth();
  const [targetUserId, setTargetUserId] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [results, setResults] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  // Set current user ID as default target
  React.useEffect(() => {
    if (user?.id && !targetUserId) {
      setTargetUserId(user.id);
    }
  }, [user?.id]);

  const handleSendTestNotification = async () => {
    if (!targetUserId) {
      setError('Please enter a target user ID');
      return;
    }

    setIsLoading(true);
    setError(null);
    setResults(null);

    try {
      // Test sending notification using direct method
      const directResult = await testSendNotification(targetUserId);
      
      // Test sending notification using service method
      const serviceResult = await sendProfileViewNotification(
        targetUserId,
        user?.id || 'test-user',
        user?.user_metadata?.firstName || 'Test User'
      );

      setResults({
        timestamp: new Date().toISOString(),
        directMethod: directResult,
        serviceMethod: {
          success: !!serviceResult,
          data: serviceResult
        }
      });
    } catch (err) {
      console.error('Error sending test notification:', err);
      setError(String(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleDirectSqlTest = async () => {
    if (!targetUserId) {
      setError('Please enter a target user ID');
      return;
    }

    setIsLoading(true);
    setError(null);
    setResults(null);

    try {
      // Call the direct_test_notification SQL function
      const { data, error } = await supabase.rpc('direct_test_notification', {
        user_id_param: targetUserId,
        viewer_name_param: 'SQL Direct Test'
      });

      if (error) {
        throw new Error(`SQL function error: ${error.message}`);
      }

      setResults({
        timestamp: new Date().toISOString(),
        sqlDirectTest: data
      });
    } catch (err) {
      console.error('Error with SQL direct test:', err);
      setError(String(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleDiagnoseSystem = async () => {
    if (!targetUserId) {
      setError('Please enter a target user ID');
      return;
    }

    setIsLoading(true);
    setError(null);
    setResults(null);

    try {
      const diagnosticResults = await diagnoseNotificationSystem(targetUserId);
      setResults({
        timestamp: new Date().toISOString(),
        diagnostics: diagnosticResults
      });
    } catch (err) {
      console.error('Error diagnosing notification system:', err);
      setError(String(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Notification System Tester</h1>
        <Button variant="outline" onClick={() => navigate('/notifications')}>
          View Notifications
        </Button>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Test Notification Sending</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <label htmlFor="userId" className="block text-sm font-medium mb-1">
                Target User ID
              </label>
              <Input
                id="userId"
                value={targetUserId}
                onChange={(e) => setTargetUserId(e.target.value)}
                placeholder="Enter user ID to receive notification"
                className="w-full"
              />
              {!user?.id && (
                <p className="text-sm text-yellow-600 mt-1">
                  Warning: You are not logged in. Tests might not work properly.
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <Button onClick={handleSendTestNotification} disabled={isLoading}>
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Send Test Notification
              </Button>
              <Button onClick={handleDirectSqlTest} disabled={isLoading} variant="default">
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Direct SQL Test
              </Button>
              <Button onClick={handleDiagnoseSystem} disabled={isLoading} variant="outline">
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Diagnose System
              </Button>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                {error}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {results && (
        <Card>
          <CardHeader>
            <CardTitle>Test Results</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-gray-50 p-4 rounded-md overflow-auto max-h-96">
              <pre className="text-xs">{JSON.stringify(results, null, 2)}</pre>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
} 