#!/bin/bash

echo "🔧 Fixing Date of Birth Saving Issue..."

# Create a universal fix for date_of_birth saving
# First, fix the syntax error in the ProfileEditPage.tsx

echo "Step 1: Fixing syntax error in ProfileEditPage.tsx"

# Use sed to fix the syntax error
syntax_fix=$(cat << 'EOF'
s/\s+}\s+else {\s+console.log('Date of birth field updated successfully as direct field');\s+}\s+} catch/} else {\n          console.log('Date of birth field updated successfully as direct field');\n        }\n      } catch/g
EOF
)

# Find the file and apply the fix
if [[ -f src/pages/ProfileEditPage.tsx ]]; then
  echo "Found ProfileEditPage.tsx, applying syntax fix..."
  sed -i '' -E "$syntax_fix" src/pages/ProfileEditPage.tsx
else
  echo "Warning: ProfileEditPage.tsx not found!"
fi

# Step 2: Add priority field updates for date_of_birth
echo "Step 2: Adding priority updates for date_of_birth field"

# Create a small module to help with troubleshooting
mkdir -p src/utils
cat > src/utils/date-of-birth-fix.ts << 'EOF'
/**
 * Utility to help with date_of_birth field issues
 */

import { supabase } from '@/integrations/supabase/client';

/**
 * Force update the date_of_birth field directly in the database
 * Use this as a last resort if normal updates are not working
 */
export async function forceUpdateDateOfBirth(userId: string, dateOfBirth: string | null) {
  console.log('Force updating date_of_birth for user:', userId, 'to value:', dateOfBirth);
  
  if (!userId) {
    console.error('No user ID provided for date_of_birth update');
    return { error: 'No user ID provided' };
  }
  
  try {
    // First try - direct field update
    const { error: directError } = await supabase
      .from('profiles')
      .update({ 
        date_of_birth: dateOfBirth,
        updated_at: new Date().toISOString()
      })
      .eq('id', userId);
      
    if (directError) {
      console.warn('Direct update failed:', directError);
      
      // Try updating through a raw SQL query as fallback
      const { error: sqlError } = await supabase.rpc('update_date_of_birth', {
        user_id: userId,
        dob: dateOfBirth
      });
      
      if (sqlError) {
        console.error('SQL update failed:', sqlError);
        return { error: sqlError };
      }
      
      console.log('Date of birth updated via SQL function');
      return { success: true, method: 'sql' };
    }
    
    console.log('Date of birth updated via direct field update');
    return { success: true, method: 'direct' };
  } catch (err) {
    console.error('Error in force update:', err);
    return { error: err };
  }
}

/**
 * Check if date_of_birth is correctly saved and synchronized
 */
export async function validateDateOfBirth(userId: string): Promise<{
  status: 'ok' | 'error';
  directField: string | null;
  socialField: string | null;
  synchronized: boolean;
  message: string;
}> {
  if (!userId) {
    return {
      status: 'error',
      directField: null,
      socialField: null,
      synchronized: false,
      message: 'No user ID provided'
    };
  }
  
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('date_of_birth, social')
      .eq('id', userId)
      .single();
      
    if (error) {
      console.error('Validation error:', error);
      return {
        status: 'error',
        directField: null,
        socialField: null,
        synchronized: false,
        message: error.message
      };
    }
    
    const directDob = data?.date_of_birth || null;
    const socialDob = data?.social?.date_of_birth || null;
    const isSynchronized = directDob === socialDob;
    
    return {
      status: 'ok',
      directField: directDob,
      socialField: socialDob,
      synchronized: isSynchronized,
      message: isSynchronized 
        ? 'Date of birth fields are synchronized' 
        : 'Date of birth fields are not synchronized'
    };
  } catch (err) {
    return {
      status: 'error',
      directField: null,
      socialField: null,
      synchronized: false,
      message: err instanceof Error ? err.message : 'Unknown error'
    };
  }
}
EOF

# Step 3: Create SQL function to ensure date_of_birth updates work
echo "Step 3: Creating SQL function for direct date_of_birth updates"

mkdir -p sql/fixes
cat > sql/fixes/fix_date_of_birth.sql << 'EOF'
-- Function to directly update date_of_birth field
CREATE OR REPLACE FUNCTION update_date_of_birth(user_id UUID, dob TEXT)
RETURNS VOID AS $$
BEGIN
  -- Update the direct field
  UPDATE profiles 
  SET date_of_birth = dob,
      updated_at = NOW()
  WHERE id = user_id;
  
  -- Update in the social JSON object too
  UPDATE profiles
  SET social = COALESCE(social, '{}'::jsonb) || jsonb_build_object('date_of_birth', dob),
      updated_at = NOW()
  WHERE id = user_id;
END;
$$ LANGUAGE plpgsql;

-- Synchronize date_of_birth between direct field and social object
CREATE OR REPLACE FUNCTION sync_date_of_birth()
RETURNS TRIGGER AS $$
BEGIN
  -- When direct field is updated, update social object
  IF NEW.date_of_birth IS DISTINCT FROM OLD.date_of_birth THEN
    NEW.social = COALESCE(NEW.social, '{}'::jsonb) || jsonb_build_object('date_of_birth', NEW.date_of_birth);
  END IF;
  
  -- When social object is updated, update direct field
  IF NEW.social IS NOT NULL AND 
     NEW.social ? 'date_of_birth' AND
     (OLD.social IS NULL OR OLD.social->>'date_of_birth' IS DISTINCT FROM NEW.social->>'date_of_birth') THEN
    NEW.date_of_birth = NEW.social->>'date_of_birth';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_trigger
    WHERE tgname = 'sync_date_of_birth_trigger'
  ) THEN
    CREATE TRIGGER sync_date_of_birth_trigger
    BEFORE INSERT OR UPDATE ON profiles
    FOR EACH ROW
    EXECUTE FUNCTION sync_date_of_birth();
  END IF;
END
$$;
EOF

# Step 4: Create a utility component to fix this in the browser
echo "Step 4: Creating browser utility to fix date_of_birth issues"

mkdir -p src/components/fixes
cat > src/components/fixes/FixDateOfBirth.tsx << 'EOF'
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
EOF

echo "✅ Date of Birth Fix Scripts Created!"
echo "Follow these steps to resolve the issue:"
echo "1. Run this script to apply the fixes"
echo "2. Restart your app with 'npm run dev:fresh'"
echo "3. Include the fix utility by importing it in a page:"
echo "   import FixDateOfBirth from '@/components/fixes/FixDateOfBirth';"
echo "   And add <FixDateOfBirth /> to the page rendering" 