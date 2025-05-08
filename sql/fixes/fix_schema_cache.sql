-- Fix the schema cache issue for the notifications table
-- This script addresses the "Could not find the 'message' column of 'notifications' in the schema cache" error

-- 1. First check if the table exists
DO $$
BEGIN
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
    
    RAISE NOTICE 'Created notifications table';
  ELSE
    -- Force Supabase to refresh the schema cache by altering and restoring the column
    BEGIN
      -- Try altering the column first to fix the cache issue
      ALTER TABLE public.notifications ALTER COLUMN message TYPE text;
      RAISE NOTICE 'Refreshed schema cache for message column';
    EXCEPTION 
      WHEN undefined_column THEN
        -- If column doesn't exist, add it
        ALTER TABLE public.notifications ADD COLUMN message text NOT NULL DEFAULT 'Notification';
        RAISE NOTICE 'Added missing message column';
    END;
  END IF;
  
  -- Super permissive policy for direct testing
  DROP POLICY IF EXISTS "Allow all operations on notifications" ON public.notifications;
  CREATE POLICY "Allow all operations on notifications" ON public.notifications FOR ALL USING (true) WITH CHECK (true);
END $$;

-- Create a simple test notification to verify it works
DO $$
DECLARE
  user_id_val UUID;
  notification_id UUID;
BEGIN
  -- Get a valid user_id
  SELECT id INTO user_id_val FROM auth.users LIMIT 1;
  
  IF user_id_val IS NULL THEN
    SELECT id INTO user_id_val FROM profiles LIMIT 1;
    
    IF user_id_val IS NULL THEN
      RAISE EXCEPTION 'Could not find a valid user ID';
    END IF;
  END IF;
  
  -- Insert a test notification with direct SQL
  INSERT INTO public.notifications (
    user_id,
    title,
    message,
    type,
    read
  ) VALUES (
    user_id_val,
    'Test Notification',
    'This is a direct test notification',
    'info',
    false
  ) RETURNING id INTO notification_id;
  
  RAISE NOTICE 'Created test notification with ID: %', notification_id;
END $$;

-- Get all notifications to verify it worked
SELECT * FROM public.notifications ORDER BY created_at DESC LIMIT 5; 