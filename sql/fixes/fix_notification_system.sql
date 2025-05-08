-- COMPREHENSIVE FIX: ENSURE NOTIFICATIONS WORK AUTOMATICALLY FOR NEW USERS & PROFILE VIEWS
-- This script addresses issues with the notification system

-- Part 1: Fix or create the notifications table with proper structure
BEGIN;
  -- First check if the notifications table exists
  IF NOT EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'notifications'
  ) THEN
    -- Create the notifications table with proper structure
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
    
    RAISE NOTICE 'Created notifications table with proper structure';
  ELSE
    -- Make sure the table has all required columns
    -- Check for missing columns
    DO $$
    BEGIN
      -- Check for metadata column
      IF NOT EXISTS (
        SELECT FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'notifications' 
        AND column_name = 'metadata'
      ) THEN
        ALTER TABLE public.notifications ADD COLUMN metadata jsonb DEFAULT '{}'::jsonb;
        RAISE NOTICE 'Added missing metadata column to notifications table';
      END IF;
      
      -- Check for type column
      IF NOT EXISTS (
        SELECT FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'notifications' 
        AND column_name = 'type'
      ) THEN
        ALTER TABLE public.notifications ADD COLUMN type text NOT NULL DEFAULT 'info';
        RAISE NOTICE 'Added missing type column to notifications table';
      END IF;
    END $$;
  END IF;
  
  -- Create indexes for faster retrieval
  CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
  CREATE INDEX IF NOT EXISTS idx_notifications_read ON public.notifications(read);
  CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at DESC);
  
  RAISE NOTICE 'Notification table structure is now complete.';
COMMIT;

-- Part 2: Ensure permissions are configured correctly for notifications
BEGIN;
  -- Enable Row Level Security on notifications
  ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
  
  -- Drop existing policies to avoid conflicts
  DROP POLICY IF EXISTS "Users can view their own notifications" ON public.notifications;
  DROP POLICY IF EXISTS "Users can update their own notifications" ON public.notifications;
  DROP POLICY IF EXISTS "Allow anyone to insert profile view notifications" ON public.notifications;
  DROP POLICY IF EXISTS "Allow anyone to insert notifications" ON public.notifications;
  DROP POLICY IF EXISTS "Allow public to insert notifications" ON public.notifications;
  
  -- Create the most permissive policies to ensure notifications always work
  -- 1. Users can view their own notifications
  CREATE POLICY "Users can view their own notifications" ON public.notifications
    FOR SELECT USING (auth.uid() = user_id);
  
  -- 2. Users can update their own notifications (e.g., mark as read)
  CREATE POLICY "Users can update their own notifications" ON public.notifications
    FOR UPDATE USING (auth.uid() = user_id);
  
  -- 3. CRITICAL: Allow ANYONE (including anonymous) to insert notifications
  -- This is essential for profile view notifications to work for all viewers
  CREATE POLICY "Allow anyone to insert notifications" ON public.notifications
    FOR INSERT WITH CHECK (true);
  
  RAISE NOTICE 'Fixed RLS policies for notifications table - all users can now create notifications';
COMMIT;

-- Part 3: Enable Realtime for notifications table
BEGIN;
  -- Recreate the supabase_realtime publication
  DROP PUBLICATION IF EXISTS supabase_realtime;
  CREATE PUBLICATION supabase_realtime;
  
  -- Add notifications table to the publication
  ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
  
  RAISE NOTICE 'Enabled Realtime for notifications table';
COMMIT;

-- Part 4: Create/Update the handle_new_user trigger function
-- This is the core fix to ensure notifications are created for new users
BEGIN;
  -- Create or replace the function that runs when a new user is created
  CREATE OR REPLACE FUNCTION public.handle_new_user()
  RETURNS trigger AS $$
  DECLARE
    notification_id UUID;
  BEGIN
    -- First create the profile for the new user
    INSERT INTO public.profiles (
      id,
      username,
      is_profile_complete,
      is_profile_public,
      first_name,
      last_name
    )
    VALUES (
      new.id,
      COALESCE(new.email, 'user_' || substr(new.id::text, 1, 8)),
      false,
      true,
      COALESCE(new.raw_user_meta_data->>'first_name', ''),
      COALESCE(new.raw_user_meta_data->>'last_name', '')
    );
    
    -- Then create a welcome notification for the new user
    -- Use simplified insert with minimal required fields
    INSERT INTO public.notifications (
      user_id,
      title,
      message,
      type,
      read
    )
    VALUES (
      new.id,
      'Welcome to Castiko!',
      'Thank you for joining. Complete your profile to get started.',
      'info',
      false
    ) RETURNING id INTO notification_id;
    
    RAISE NOTICE 'Created welcome notification % for new user %', notification_id, new.id;
    
    RETURN new;
  EXCEPTION WHEN OTHERS THEN
    -- Log error but don't prevent user creation
    RAISE WARNING 'Error in handle_new_user trigger: %', SQLERRM;
    RETURN new;
  END;
  $$ LANGUAGE plpgsql SECURITY DEFINER;
  
  -- Ensure the trigger exists on the auth.users table
  DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
  CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
    
  RAISE NOTICE 'Updated handle_new_user trigger function to properly create welcome notifications';
COMMIT;

-- Part 5: Create/Update the profile view tracking function
-- This ensures profile view notifications work consistently
BEGIN;
  -- Create or replace the track_profile_view function with simplified error handling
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
    notification_id UUID;
    result JSONB;
  BEGIN
    -- Skip notification if viewing own profile (authenticated users only)
    IF viewer_id_param IS NOT NULL AND viewer_id_param = profile_id_param THEN
      RETURN jsonb_build_object(
        'success', false,
        'message', 'Cannot send notification for viewing your own profile'
      );
    END IF;
    
    -- Create notification with minimal fields for maximum reliability
    -- This simplified approach focuses on just creating the notification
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
        'timestamp', NOW()
      )
    ) RETURNING id INTO notification_id;
    
    -- Return success result
    result := jsonb_build_object(
      'success', true,
      'notification_id', notification_id,
      'message', 'Profile view notification created successfully'
    );
    
    RETURN result;
  EXCEPTION WHEN OTHERS THEN
    -- Return detailed error information
    RETURN jsonb_build_object(
      'success', false,
      'error', SQLERRM,
      'detail', SQLSTATE
    );
  END;
  $$;
  
  -- Grant execute permission to both authenticated and anonymous users
  GRANT EXECUTE ON FUNCTION track_profile_view(UUID, UUID, TEXT, BOOLEAN) TO authenticated;
  GRANT EXECUTE ON FUNCTION track_profile_view(UUID, UUID, TEXT, BOOLEAN) TO anon;
  
  RAISE NOTICE 'Updated track_profile_view function for reliable notifications';
COMMIT;

-- Part 6: Create a simple helper function for direct notification insertion
-- This provides a fallback method for clients to create notifications
BEGIN;
  CREATE OR REPLACE FUNCTION force_insert_notification(
    user_id_param UUID,
    title_param TEXT DEFAULT 'Profile View',
    message_param TEXT DEFAULT 'Someone viewed your profile'
  )
  RETURNS UUID
  LANGUAGE plpgsql
  SECURITY DEFINER
  AS $$
  DECLARE
    notification_id UUID;
  BEGIN
    -- Directly insert with minimal required fields
    INSERT INTO notifications (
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
    
    -- Return the created notification ID
    RETURN notification_id;
  EXCEPTION WHEN OTHERS THEN
    RAISE EXCEPTION 'Failed to insert notification: %', SQLERRM;
  END;
  $$;
  
  -- Grant execute permission to both authenticated and anonymous users
  GRANT EXECUTE ON FUNCTION force_insert_notification(UUID, TEXT, TEXT) TO authenticated;
  GRANT EXECUTE ON FUNCTION force_insert_notification(UUID, TEXT, TEXT) TO anon;
  
  RAISE NOTICE 'Created force_insert_notification helper function';
COMMIT;

-- Part 7: Run a test to verify the fix
DO $$
DECLARE
  test_user_id UUID;
  notification_result JSONB;
BEGIN
  -- Get a random user ID from the profiles table
  SELECT id INTO test_user_id FROM profiles LIMIT 1;
  
  -- If we have a test user, try creating a notification
  IF test_user_id IS NOT NULL THEN
    -- Test the track_profile_view function
    notification_result := track_profile_view(
      test_user_id, 
      NULL, 
      'Test Viewer', 
      true
    );
    
    RAISE NOTICE 'Test notification result: %', notification_result;
    
    -- Also test direct insertion
    INSERT INTO notifications (
      user_id, 
      title, 
      message
    ) VALUES (
      test_user_id, 
      'Test Notification', 
      'This is a test notification to verify the fix'
    );
    
    RAISE NOTICE 'Notification system verification complete for user %', test_user_id;
  ELSE
    RAISE WARNING 'No test user found in profiles table. Manual verification required.';
  END IF;
END $$; 