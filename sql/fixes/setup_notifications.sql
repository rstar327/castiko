-- Notifications Table Setup SQL
-- This script ensures the notifications table is properly set up with all required fields

-- Check if the notifications table exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'notifications'
  ) THEN
    -- Create the notifications table with all required fields
    CREATE TABLE public.notifications (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
      title text NOT NULL,
      message text NOT NULL,
      type text NOT NULL DEFAULT 'info',
      read boolean DEFAULT false,
      metadata jsonb DEFAULT '{}'::jsonb,
      content jsonb DEFAULT NULL,
      created_at timestamp with time zone DEFAULT timezone('utc', now())
    );
    
    -- Create indexes for performance
    CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
    CREATE INDEX IF NOT EXISTS idx_notifications_read ON public.notifications(read);
    CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at DESC);
    
    -- Enable Row Level Security
    ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
    
    RAISE NOTICE 'Created notifications table with all required fields';
  ELSE
    -- Check if metadata column exists
    IF NOT EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'notifications' 
      AND column_name = 'metadata'
    ) THEN
      -- Add metadata column if it doesn't exist
      ALTER TABLE public.notifications 
      ADD COLUMN metadata jsonb DEFAULT '{}'::jsonb;
      
      RAISE NOTICE 'Added missing metadata column';
    END IF;
    
    -- Check if content column exists (for compatibility with your provided code)
    IF NOT EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'notifications' 
      AND column_name = 'content'
    ) THEN
      -- Add content column if it doesn't exist
      ALTER TABLE public.notifications 
      ADD COLUMN content jsonb DEFAULT NULL;
      
      RAISE NOTICE 'Added missing content column';
    END IF;
    
    RAISE NOTICE 'Notifications table already exists, ensured all columns are present';
  END IF;
END
$$;

-- Set up RLS policies for the notifications table
DO $$
BEGIN
  -- Drop existing policies to avoid conflicts
  DROP POLICY IF EXISTS "Users can view their own notifications" ON public.notifications;
  DROP POLICY IF EXISTS "Users can update their own notifications" ON public.notifications;
  DROP POLICY IF EXISTS "Allow anyone to insert profile view notifications" ON public.notifications;
  DROP POLICY IF EXISTS "Allow authenticated users to insert any notification" ON public.notifications;
  
  -- Create policies
  -- 1. Users can view their own notifications
  CREATE POLICY "Users can view their own notifications" ON public.notifications
    FOR SELECT USING (auth.uid() = user_id);
  
  -- 2. Users can update their own notifications (e.g., mark as read)
  CREATE POLICY "Users can update their own notifications" ON public.notifications
    FOR UPDATE USING (auth.uid() = user_id);
  
  -- 3. Important: Allow anyone to insert profile view notifications
  CREATE POLICY "Allow anyone to insert profile view notifications" ON public.notifications
    FOR INSERT WITH CHECK (type = 'info' AND title = 'Profile View');
  
  -- 4. Allow authenticated users to create any notification
  CREATE POLICY "Allow authenticated users to insert any notification" ON public.notifications
    FOR INSERT TO authenticated WITH CHECK (true);
    
  RAISE NOTICE 'Set up Row Level Security policies for notifications table';
END
$$;

-- Create a helper function to ensure profile view notifications work correctly
CREATE OR REPLACE FUNCTION force_insert_notification(
  user_id_param UUID,
  title_param TEXT,
  message_param TEXT,
  type_param TEXT DEFAULT 'info'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_id UUID;
BEGIN
  INSERT INTO public.notifications(
    user_id,
    title,
    message,
    type,
    read,
    metadata
  ) VALUES (
    user_id_param,
    title_param,
    message_param,
    type_param,
    false,
    jsonb_build_object(
      'timestamp', NOW(),
      'viewer_name', SUBSTRING(message_param FROM 1 FOR POSITION(' viewed your profile' IN message_param) - 1)
    )
  ) RETURNING id INTO new_id;
  
  RETURN new_id;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Error in force_insert_notification: %', SQLERRM;
  RETURN NULL;
END;
$$; 