-- Create notifications table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  title text not null,
  message text not null,
  type text not null default 'info',
  read boolean default false,
  metadata jsonb default '{}'::jsonb,
  created_at timestamp with time zone default timezone('utc', now())
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON public.notifications(read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at DESC);

-- Enable Row Level Security
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Drop existing notification policies to avoid conflicts
DROP POLICY IF EXISTS "Users can view their own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can update their own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Allow anyone to insert profile view notifications" ON public.notifications;
DROP POLICY IF EXISTS "Allow authenticated users to insert any notification" ON public.notifications;

-- Create policies for notifications
-- 1. Users can view their own notifications
CREATE POLICY "Users can view their own notifications" ON public.notifications
  FOR SELECT USING (auth.uid() = user_id);

-- 2. Users can update their own notifications (e.g., mark as read)
CREATE POLICY "Users can update their own notifications" ON public.notifications
  FOR UPDATE USING (auth.uid() = user_id);

-- 3. IMPORTANT: Allow anyone to insert notifications for profile views
-- This is critical for the profile view notification functionality
CREATE POLICY "Allow anyone to insert profile view notifications" ON public.notifications
  FOR INSERT WITH CHECK (type = 'info' AND title = 'Profile View');

-- 4. Allow authenticated users to create any notification
CREATE POLICY "Allow authenticated users to insert any notification" ON public.notifications
  FOR INSERT TO authenticated WITH CHECK (true);

-- Create profile_views table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.profile_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id),
  viewer_id uuid REFERENCES public.profiles(id),
  viewer_name text DEFAULT 'Anonymous',
  viewed_at timestamp with time zone DEFAULT now(),
  is_anonymous boolean DEFAULT false
);

-- Create function to track profile views and create notifications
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
  -- Check if viewing own profile (authenticated viewers only)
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