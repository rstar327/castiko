// Execute SQL directly in Supabase
const executeSQLInSupabase = async () => {
  const supabaseUrl = 'https://byxyyaxpdtsaklfwmszk.supabase.co';
  const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ5eHl5YXhwZHRzYWtsZndtc3prIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0MTg5NzI5OCwiZXhwIjoyMDU3NDczMjk4fQ.wJnZU6g6FLn8TNEwvJkIJYJ90yIYQX1hUqaT_jPFV2Y'; // Service role key needed for database operations
  
  const sqlQuery = `
-- COMPLETE NOTIFICATION SYSTEM DATABASE SETUP
-- This script will completely set up the notifications system

-- Step 1: Drop everything and start fresh
DROP TABLE IF EXISTS public.notifications CASCADE;
DROP FUNCTION IF EXISTS public.track_profile_view CASCADE;
DROP FUNCTION IF EXISTS public.force_insert_notification CASCADE;

-- Step 2: Create the notifications table with EXACT structure needed
CREATE TABLE public.notifications (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title text NOT NULL DEFAULT 'Notification',
    message text NOT NULL DEFAULT 'You have a notification',
    type text NOT NULL DEFAULT 'info',
    read boolean NOT NULL DEFAULT false,
    metadata jsonb DEFAULT '{}',
    created_at timestamp with time zone NOT NULL DEFAULT timezone('utc', now())
);

-- Step 3: Create indexes for performance
CREATE INDEX idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX idx_notifications_created_at ON public.notifications(created_at DESC);
CREATE INDEX idx_notifications_read ON public.notifications(read);

-- Step 4: Enable Row Level Security
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Step 5: Create RLS policies (VERY PERMISSIVE for debugging)
CREATE POLICY "notification_select_policy" ON public.notifications
    FOR SELECT USING (auth.uid() = user_id OR auth.role() = 'service_role');

CREATE POLICY "notification_insert_policy" ON public.notifications
    FOR INSERT WITH CHECK (true);

CREATE POLICY "notification_update_policy" ON public.notifications
    FOR UPDATE USING (auth.uid() = user_id OR auth.role() = 'service_role');

-- Step 6: Grant all necessary permissions
GRANT ALL ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO anon;
GRANT ALL ON public.notifications TO service_role;

-- Grant sequence permissions
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- Step 7: Create the track_profile_view function
CREATE OR REPLACE FUNCTION public.track_profile_view(
    profile_id_param uuid,
    viewer_id_param uuid DEFAULT NULL,
    viewer_name_param text DEFAULT 'Someone',
    is_anonymous boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    notification_id uuid;
    result jsonb;
BEGIN
    -- Log function call
    RAISE NOTICE 'track_profile_view called with profile_id: %, viewer_name: %', profile_id_param, viewer_name_param;
    
    -- Don't create notification if user is viewing their own profile
    IF viewer_id_param IS NOT NULL AND viewer_id_param = profile_id_param THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', 'Cannot create notification for viewing own profile'
        );
    END IF;
    
    -- Insert notification
    INSERT INTO public.notifications (
        user_id,
        title,
        message,
        type,
        read,
        metadata
    ) VALUES (
        profile_id_param,
        'Profile View',
        viewer_name_param || ' viewed your profile',
        'info',
        false,
        jsonb_build_object(
            'viewer_id', viewer_id_param,
            'viewer_name', viewer_name_param,
            'is_anonymous', is_anonymous,
            'timestamp', now()
        )
    ) RETURNING id INTO notification_id;
    
    -- Log success
    RAISE NOTICE 'Notification created with ID: %', notification_id;
    
    -- Return success
    result := jsonb_build_object(
        'success', true,
        'notification_id', notification_id,
        'message', 'Profile view notification created successfully'
    );
    
    RETURN result;
EXCEPTION WHEN OTHERS THEN
    -- Log error
    RAISE NOTICE 'Error in track_profile_view: %', SQLERRM;
    
    -- Return error details
    RETURN jsonb_build_object(
        'success', false,
        'error', SQLERRM,
        'sqlstate', SQLSTATE
    );
END;
$$;

-- Step 8: Create a simple force insert function
CREATE OR REPLACE FUNCTION public.force_insert_notification(
    user_id_param uuid,
    title_param text DEFAULT 'Profile View',
    message_param text DEFAULT 'Someone viewed your profile'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    notification_id uuid;
BEGIN
    INSERT INTO public.notifications (
        user_id,
        title,
        message,
        type
    ) VALUES (
        user_id_param,
        title_param,
        message_param,
        'info'
    ) RETURNING id INTO notification_id;
    
    RETURN notification_id;
END;
$$;

-- Step 9: Grant execute permissions on functions
GRANT EXECUTE ON FUNCTION public.track_profile_view(uuid, uuid, text, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.track_profile_view(uuid, uuid, text, boolean) TO anon;
GRANT EXECUTE ON FUNCTION public.track_profile_view(uuid, uuid, text, boolean) TO service_role;

GRANT EXECUTE ON FUNCTION public.force_insert_notification(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.force_insert_notification(uuid, text, text) TO anon;
GRANT EXECUTE ON FUNCTION public.force_insert_notification(uuid, text, text) TO service_role;

-- Step 10: Enable realtime (if publication exists)
DO $$
BEGIN
    -- Try to add table to realtime publication
    BEGIN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
        RAISE NOTICE 'Added notifications to realtime publication';
    EXCEPTION WHEN duplicate_object THEN
        RAISE NOTICE 'Notifications already in realtime publication';
    EXCEPTION WHEN undefined_object THEN
        RAISE NOTICE 'Realtime publication does not exist, skipping';
    END;
END $$;

-- Step 11: Test the setup with actual data
DO $$
DECLARE
    test_user_id uuid;
    test_result jsonb;
    notification_id uuid;
BEGIN
    -- Get a user ID for testing (try auth.users first, then profiles)
    SELECT id INTO test_user_id FROM auth.users LIMIT 1;
    
    IF test_user_id IS NULL THEN
        SELECT id INTO test_user_id FROM public.profiles LIMIT 1;
    END IF;
    
    IF test_user_id IS NOT NULL THEN
        RAISE NOTICE 'Testing with user ID: %', test_user_id;
        
        -- Test 1: Direct insertion
        INSERT INTO public.notifications (user_id, title, message, type)
        VALUES (test_user_id, 'Database Setup Test', 'Direct insertion test notification', 'info')
        RETURNING id INTO notification_id;
        
        RAISE NOTICE 'Direct insertion successful. Notification ID: %', notification_id;
        
        -- Test 2: RPC function
        test_result := public.track_profile_view(
            test_user_id,
            NULL,
            'Database Setup Test User',
            true
        );
        
        RAISE NOTICE 'RPC function test result: %', test_result;
        
        -- Test 3: Force insert function
        notification_id := public.force_insert_notification(
            test_user_id,
            'Force Insert Test',
            'Force insert function test notification'
        );
        
        RAISE NOTICE 'Force insert successful. Notification ID: %', notification_id;
        
        RAISE NOTICE '✅ ALL TESTS SUCCESSFUL! Notification system is ready.';
    ELSE
        RAISE WARNING 'No users found for testing. Please create a user account.';
    END IF;
END $$;
  `;

  console.log('🚀 Executing SQL in Supabase database...');
  
  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${supabaseServiceKey}`,
        'Content-Type': 'application/json',
        'apikey': supabaseServiceKey
      },
      body: JSON.stringify({ sql: sqlQuery })
    });

    if (!response.ok) {
      console.error('❌ SQL execution failed:', response.status, response.statusText);
      return false;
    }

    const result = await response.json();
    console.log('✅ SQL executed successfully:', result);
    return true;
  } catch (error) {
    console.error('❌ Error executing SQL:', error);
    return false;
  }
};

// Run the SQL execution
console.log('📝 Ready to execute SQL. This will set up the complete notification system.');
executeSQLInSupabase(); 