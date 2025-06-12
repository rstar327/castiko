import React, { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { validateDateOfBirth, forceUpdateDateOfBirth } from '@/utils/date-of-birth-fix';

export default function FixDateOfBirth() {
  const { user } = useAuth();
  const [dateValue, setDateValue] = useState('');
  const [status, setStatus] = useState<{
    directField: string | null;
    socialField: string | null;
    synchronized: boolean;
    message: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  
  const checkStatus = async () => {
    if (!user?.id) return;
    
    setLoading(true);
    try {
      const validation = await validateDateOfBirth(user.id);
      setStatus(validation);
    } catch (err) {
      console.error(err);
      setStatus({
        directField: null,
        socialField: null,
        synchronized: false,
        message: 'Error checking status'
      });
    } finally {
      setLoading(false);
    }
  };
  
  const fixDateOfBirth = async () => {
    if (!user?.id || !dateValue) return;
    
    setLoading(true);
    try {
      const result = await forceUpdateDateOfBirth(user.id, dateValue);
      if (result.error) {
        setResult(`Error: ${result.error}`);
      } else {
        setResult(`Date of birth updated successfully via ${result.method}`);
        // Check status after update
        await checkStatus();
      }
    } catch (err) {
      console.error(err);
      setResult('Error updating date of birth');
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>Fix Date of Birth</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <Button 
            onClick={checkStatus} 
            variant="outline" 
            disabled={loading || !user}
          >
            Check Current Status
          </Button>
          
          {status && (
            <div className="mt-4 p-4 bg-gray-50 rounded-md">
              <p className="text-sm font-medium">Direct field: {status.directField || 'null'}</p>
              <p className="text-sm font-medium">Social field: {status.socialField || 'null'}</p>
              <p className={`text-sm font-medium ${status.synchronized ? 'text-green-600' : 'text-red-600'}`}>
                {status.synchronized ? 'Fields are synchronized!' : 'Fields are NOT synchronized!'}
              </p>
              <p className="text-sm text-gray-500 mt-1">{status.message}</p>
            </div>
          )}
          
          <Separator />
          
          <div className="flex flex-col space-y-2">
            <label htmlFor="date-fix" className="text-sm font-medium">
              Enter Date of Birth (YYYY-MM-DD)
            </label>
            <Input
              id="date-fix"
              type="text" 
              placeholder="YYYY-MM-DD"
              value={dateValue}
              onChange={(e) => setDateValue(e.target.value)}
              className="mb-2"
            />
            <Button 
              onClick={fixDateOfBirth} 
              disabled={loading || !dateValue || !user}
            >
              {loading ? 'Updating...' : 'Force Update Date of Birth'}
            </Button>
          </div>
          
          {result && (
            <div className={`mt-4 p-3 rounded-md ${result.includes('Error') ? 'bg-red-50 text-red-800' : 'bg-green-50 text-green-800'}`}>
              {result}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
