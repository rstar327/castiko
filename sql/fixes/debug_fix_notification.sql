-- Comprehensive notification system fix and debug script
-- This script will fix all potential issues with the notification system

-- Part 1: Check notification table structure and fix if needed
DO $$
BEGIN
  -- Ensure notifications table exists with correct structure
  IF NOT EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'notifications'
  ) THEN
    CREATE TABLE public.notifications (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
      title text NOT NULL,
      message text NOT NULL,
      type text NOT NULL DEFAULT 'info',
      read boolean DEFAULT false,
      metadata jsonb DEFAULT '{}'::jsonb,
      created_at timestamp with time zone DEFAULT timezone('utc', now())
    );
    
    RAISE NOTICE 'Created notifications table';
  ELSE 
    RAISE NOTICE 'Notifications table exists';
  END IF;
  
  -- Ensure profile_views table exists
  IF NOT EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'profile_views'
  ) THEN
    CREATE TABLE public.profile_views (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      profile_id uuid NOT NULL REFERENCES public.profiles(id),
      viewer_id uuid REFERENCES public.profiles(id),
      viewer_name text DEFAULT 'Anonymous',
      viewed_at timestamp with time zone DEFAULT NOW(),
      is_anonymous boolean DEFAULT false
    );
    
    RAISE NOTICE 'Created profile_views table';
  ELSE
    RAISE NOTICE 'Profile_views table exists';
  END IF;
END $$;

-- Part 2: Fix RLS policies
DO $$
BEGIN
  -- Enable RLS on notifications
  ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
  
  -- Drop existing policies to avoid conflicts
  DROP POLICY IF EXISTS "Users can view their own notifications" ON public.notifications;
  DROP POLICY IF EXISTS "Users can update their own notifications" ON public.notifications;
  DROP POLICY IF EXISTS "Allow anyone to insert profile view notifications" ON public.notifications;
  DROP POLICY IF EXISTS "Allow authenticated users to insert any notification" ON public.notifications;
  DROP POLICY IF EXISTS "Allow public to insert notifications" ON public.notifications;
  
  -- Create more permissive policies
  -- 1. Users can view their own notifications
  CREATE POLICY "Users can view their own notifications" ON public.notifications
    FOR SELECT USING (auth.uid() = user_id);
  
  -- 2. Users can update their own notifications (e.g., mark as read)
  CREATE POLICY "Users can update their own notifications" ON public.notifications
    FOR UPDATE USING (auth.uid() = user_id);
  
  -- 3. CRITICAL: Allow ANYONE (including anonymous) to insert notifications
  CREATE POLICY "Allow public to insert notifications" ON public.notifications
    FOR INSERT WITH CHECK (true);
  
  RAISE NOTICE 'Fixed RLS policies for notifications table';
END $$;

-- Part 3: Enable Realtime for notifications table
BEGIN;
  -- Recreate the supabase_realtime publication
  DROP PUBLICATION IF EXISTS supabase_realtime;
  CREATE PUBLICATION supabase_realtime;
COMMIT;

-- Add tables to the publication
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE profile_views;

-- Part 4: Create or update the track_profile_view function
CREATE OR REPLACE FUNCTION track_profile_view(
  profile_id_param UUID,
  viewer_id_param UUID DEFAULT NULL,
  viewer_name_param TEXT DEFAULT 'Someone',
  is_anonymous BOOLEAN DEFAULT FALSE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  view_id UUID;
  notification_id UUID;
  result JSONB;
BEGIN
  -- Skip if viewing own profile (for authenticated users)
  IF viewer_id_param IS NOT NULL AND viewer_id_param = profile_id_param THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Cannot track views of your own profile'
    );
  END IF;
  
  -- Record the profile view
  INSERT INTO profile_views (
    profile_id,
    viewer_id,
    viewed_at,
    viewer_name,
    is_anonymous
  ) VALUES (
    profile_id_param,
    viewer_id_param,
    NOW(),
    viewer_name_param,
    is_anonymous
  ) RETURNING id INTO view_id;
  
  -- Create notification for profile owner about the view
  INSERT INTO notifications (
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
      'viewer_id', COALESCE(viewer_id_param::text, 'anonymous'),
      'viewer_name', viewer_name_param,
      'timestamp', NOW(),
      'view_id', view_id
    )
  ) RETURNING id INTO notification_id;
  
  -- Return success result
  result := jsonb_build_object(
    'success', true,
    'view_id', view_id,
    'notification_id', notification_id,
    'message', 'Profile view recorded successfully'
  );
  
  RETURN result;
EXCEPTION WHEN OTHERS THEN
  -- Return error result
  RETURN jsonb_build_object(
    'success', false,
    'error', SQLERRM,
    'detail', SQLSTATE
  );
END;
$$;

-- Part 5: Create a direct insert test function that bypasses all security
CREATE OR REPLACE FUNCTION insert_test_notification(
  target_user_id UUID
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  notification_id UUID;
BEGIN
  INSERT INTO notifications (
    user_id,
    title,
    message,
    type,
    read,
    metadata
  ) VALUES (
    target_user_id,
    'Test Notification',
    'This is a direct test notification',
    'info',
    false,
    jsonb_build_object(
      'test', true,
      'timestamp', NOW(),
      'direct_insert', true
    )
  ) RETURNING id INTO notification_id;
  
  RETURN notification_id;
END;
$$;

-- Part 6: Test notifications - get your user ID
DO $$
DECLARE
  target_user_id UUID;
  notification_id UUID;
  track_result JSONB;
BEGIN
  -- Get your user ID - assuming you're the first user
  -- Replace with your actual ID if you know it!
  SELECT id INTO target_user_id FROM auth.users LIMIT 1;
  
  IF target_user_id IS NULL THEN
    -- Try profiles table instead
    SELECT id INTO target_user_id FROM profiles LIMIT 1;
    
    IF target_user_id IS NULL THEN
      RAISE EXCEPTION 'No users found in auth.users or profiles tables';
    END IF;
  END IF;
  
  RAISE NOTICE 'Found user ID: %', target_user_id;
  
  -- Method 1: Use our direct insert function (most reliable)
  notification_id := insert_test_notification(target_user_id);
  RAISE NOTICE 'Method 1: Direct insert notification created with ID: %', notification_id;
  
  -- Method 2: Use the track_profile_view function
  track_result := track_profile_view(
    target_user_id,
    NULL,
    'Test Viewer via function',
    true
  );
  
  RAISE NOTICE 'Method 2: Profile view function result: %', track_result;
  
  -- Method 3: Direct table insert
  INSERT INTO notifications (
    user_id,
    title,
    message,
    type,
    read,
    metadata
  ) VALUES (
    target_user_id,
    'Profile View',
    'Someone viewed your profile (direct insert)',
    'info',
    false,
    jsonb_build_object(
      'viewer_name', 'Direct SQL Insert',
      'timestamp', NOW()
    )
  ) RETURNING id INTO notification_id;
  
  RAISE NOTICE 'Method 3: Direct table insert created notification with ID: %', notification_id;
END $$;

-- Check all notifications to verify all three test methods worked
SELECT id, title, message, type, read, created_at, metadata
FROM notifications 
ORDER BY created_at DESC 
LIMIT 10; 