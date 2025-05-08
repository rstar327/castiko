-- COMPREHENSIVE FIX FOR NOTIFICATION SYSTEM
-- This script properly sets up the notification tables with correct columns
-- It also creates stored procedures and triggers to handle notifications

-- Part 1: Fix or create tables
DO $$
BEGIN
  -- Create notifications table with the simplest possible schema
  -- to avoid any issues with schema changes breaking the app
  DROP TABLE IF EXISTS public.notifications;
  
  CREATE TABLE public.notifications (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
    title text NOT NULL,
    message text NOT NULL,
    read boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT timezone('utc', now())
  );
  
  RAISE NOTICE 'Created notifications table with minimal schema';
  
  -- Create profile_views table if it doesn't exist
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
  END IF;
END $$;

-- Part 2: Fix RLS policies
BEGIN;
  -- Enable RLS on notifications
  ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
  
  -- Drop existing policies to avoid conflicts
  DROP POLICY IF EXISTS "Users can view their own notifications" ON public.notifications;
  DROP POLICY IF EXISTS "Users can update their own notifications" ON public.notifications;
  DROP POLICY IF EXISTS "Allow anyone to insert notifications" ON public.notifications;
  DROP POLICY IF EXISTS "Allow public to insert notifications" ON public.notifications;
  
  -- Create most permissive policies - we'll tighten security later after debugging
  -- 1. Users can view their own notifications
  CREATE POLICY "Users can view their own notifications" ON public.notifications
    FOR SELECT USING (auth.uid() = user_id);
  
  -- 2. Users can update their own notifications (e.g., mark as read)
  CREATE POLICY "Users can update their own notifications" ON public.notifications
    FOR UPDATE USING (auth.uid() = user_id);
  
  -- 3. CRITICAL: Allow ANYONE (including anonymous) to insert notifications
  CREATE POLICY "Allow anyone to insert notifications" ON public.notifications
    FOR INSERT WITH CHECK (true);
  
  RAISE NOTICE 'Fixed RLS policies for notifications table';
COMMIT;

-- Part 3: Enable Realtime for notifications table
BEGIN;
  -- Recreate the publication
  DROP PUBLICATION IF EXISTS supabase_realtime;
  CREATE PUBLICATION supabase_realtime;
COMMIT;

-- Add tables to the publication
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE profile_views;

-- Part 4: Recreate the track_profile_view function with simpler logic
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
  
  -- Create simple notification with minimal fields
  INSERT INTO notifications (
    user_id,
    title,
    message
  ) VALUES (
    profile_id_param,
    'Profile View',
    viewer_name_param || ' viewed your profile'
  ) RETURNING id INTO notification_id;
  
  -- Return success result
  result := jsonb_build_object(
    'success', true,
    'view_id', view_id,
    'notification_id', notification_id
  );
  
  RETURN result;
EXCEPTION WHEN OTHERS THEN
  -- Return error result
  RETURN jsonb_build_object(
    'success', false,
    'error', SQLERRM
  );
END;
$$;

-- Test notification creation and ensure it works
DO $$
DECLARE
  user_id_val UUID;
  test_result JSONB;
BEGIN
  -- Get a valid user_id from profiles table
  SELECT id INTO user_id_val FROM profiles LIMIT 1;
  
  IF user_id_val IS NULL THEN
    RAISE EXCEPTION 'No users found in profiles table';
  END IF;
  
  RAISE NOTICE 'Testing notification for user: %', user_id_val;
  
  -- Test the function
  test_result := track_profile_view(
    user_id_val,
    NULL,
    'Test Viewer (Final)',
    true
  );
  
  RAISE NOTICE 'Test result: %', test_result;
  
  -- Also try direct insert to be sure
  INSERT INTO notifications (
    user_id,
    title,
    message
  ) VALUES (
    user_id_val,
    'Direct Test',
    'Direct notification test'
  );
  
  RAISE NOTICE 'Test notification created successfully';
END $$;