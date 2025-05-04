-- Fix notification policies to ensure they work for all cases
DO $$
BEGIN
  -- First drop all existing notification policies to start clean
  DROP POLICY IF EXISTS "Users can view their own notifications." ON public.notifications;
  DROP POLICY IF EXISTS "Users can update their own notifications." ON public.notifications;
  DROP POLICY IF EXISTS "Allow anyone to insert profile view notifications." ON public.notifications;
  DROP POLICY IF EXISTS "Allow inserting notifications for any user" ON public.notifications;
  
  -- Make sure RLS is enabled
  ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
  
  -- Create policy for users to view their own notifications
  CREATE POLICY "Users can view their own notifications"
    ON public.notifications
    FOR SELECT
    USING (auth.uid() = user_id);
  
  -- Create policy for users to update their own notifications
  CREATE POLICY "Users can update their own notifications"
    ON public.notifications
    FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);
  
  -- The most important policy - allow ANYONE to insert profile view notifications
  -- This is critical for shared links to work
  CREATE POLICY "Allow anyone to insert profile view notifications"
    ON public.notifications
    FOR INSERT
    WITH CHECK (type = 'info' AND title = 'Profile View');
  
  -- Also allow authenticated users to create any notification type
  CREATE POLICY "Allow authenticated users to insert any notification"
    ON public.notifications
    FOR INSERT
    TO authenticated
    WITH CHECK (true);
    
  -- Create special function to insert notifications securely from server-side code
  -- This bypasses RLS policies
  CREATE OR REPLACE FUNCTION insert_notification(
    user_id_param UUID,
    title_param TEXT,
    message_param TEXT,
    type_param TEXT DEFAULT 'info',
    metadata_param JSONB DEFAULT '{}'::jsonb
  )
  RETURNS UUID
  LANGUAGE plpgsql
  SECURITY DEFINER
  AS $$
  DECLARE
    notification_id UUID;
  BEGIN
    INSERT INTO public.notifications (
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
      metadata_param
    ) RETURNING id INTO notification_id;
    
    RETURN notification_id;
  END;
  $$;

  RAISE NOTICE 'Notification policies have been updated successfully';
END
$$; 