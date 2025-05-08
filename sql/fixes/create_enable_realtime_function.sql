-- Function to enable Realtime for the notifications table
-- This allows the client to call this function to ensure Realtime is enabled

-- Create the function that enables realtime for notifications
CREATE OR REPLACE FUNCTION enable_realtime_for_notifications()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  publication_exists boolean;
  notifications_in_publication boolean;
BEGIN
  -- Check if the publication exists
  SELECT EXISTS (
    SELECT 1 FROM pg_publication 
    WHERE pubname = 'supabase_realtime'
  ) INTO publication_exists;
  
  -- If publication doesn't exist, create it
  IF NOT publication_exists THEN
    CREATE PUBLICATION supabase_realtime;
    RAISE NOTICE 'Created supabase_realtime publication';
  END IF;
  
  -- Check if notifications table is in the publication
  SELECT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND schemaname = 'public' 
    AND tablename = 'notifications'
  ) INTO notifications_in_publication;
  
  -- If notifications table is not in the publication, add it
  IF NOT notifications_in_publication THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
    RAISE NOTICE 'Added notifications table to supabase_realtime publication';
  END IF;
  
  -- Check if profile_views table exists and add it to publication if needed
  IF EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'profile_views'
  ) THEN
    -- Check if it's already in the publication
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables 
      WHERE pubname = 'supabase_realtime' 
      AND schemaname = 'public' 
      AND tablename = 'profile_views'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.profile_views;
      RAISE NOTICE 'Added profile_views table to supabase_realtime publication';
    END IF;
  END IF;
  
  RETURN true;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION enable_realtime_for_notifications() TO authenticated;
GRANT EXECUTE ON FUNCTION enable_realtime_for_notifications() TO anon;

-- Run the function once to make sure it's enabled server-side
SELECT enable_realtime_for_notifications(); 