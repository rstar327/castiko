-- Create notifications table (migration)
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text NOT NULL,
  read boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT timezone('utc', now())
);

-- Enable row level security
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
DROP POLICY IF EXISTS "Users can view their own notifications" ON public.notifications;
CREATE POLICY "Users can view their own notifications" ON public.notifications
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own notifications" ON public.notifications;
CREATE POLICY "Users can update their own notifications" ON public.notifications
  FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow anyone to insert notifications" ON public.notifications;
CREATE POLICY "Allow anyone to insert notifications" ON public.notifications
  FOR INSERT WITH CHECK (true);

-- Enable realtime
ALTER PUBLICATION IF EXISTS supabase_realtime ADD TABLE notifications;

-- Create function for forcing notification inserts
CREATE OR REPLACE FUNCTION force_insert_notification(
  user_id_param UUID,
  message_param TEXT DEFAULT 'Profile viewed'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  notification_id UUID;
BEGIN
  -- Directly insert with minimal fields
  INSERT INTO notifications (
    user_id,
    title,
    message
  ) VALUES (
    user_id_param,
    'Profile View',
    message_param
  ) RETURNING id INTO notification_id;
  
  -- Return the created notification ID
  RETURN notification_id;
EXCEPTION WHEN OTHERS THEN
  -- If we get here, something is wrong - try one more insert
  -- with absolute minimal fields
  INSERT INTO notifications (
    user_id,
    title,
    message
  ) VALUES (
    user_id_param,
    'View',
    'Profile viewed'
  ) RETURNING id INTO notification_id;
  
  RETURN notification_id;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION force_insert_notification(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION force_insert_notification(UUID, TEXT) TO anon; 