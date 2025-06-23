-- COMPREHENSIVE NOTIFICATION SYSTEM SETUP
-- This script sets up the notifications table with proper structure and RLS policies

-- Drop and recreate the notifications table with the correct structure
DROP TABLE IF EXISTS public.notifications CASCADE;

CREATE TABLE public.notifications (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    title text NOT NULL DEFAULT 'Notification',
    message text NOT NULL DEFAULT 'You have a new notification',
    type text NOT NULL DEFAULT 'info',
    read boolean DEFAULT false,
    metadata jsonb DEFAULT '{}',
    created_at timestamp with time zone DEFAULT timezone('utc', now()) NOT NULL
);

-- Create indexes for better performance
CREATE INDEX idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX idx_notifications_created_at ON public.notifications(created_at);
CREATE INDEX idx_notifications_read ON public.notifications(read);

-- Enable Row Level Security
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Drop all existing policies to start fresh
DROP POLICY IF EXISTS "Users can view their own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can update their own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can insert their own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Allow anyone to insert notifications" ON public.notifications;
DROP POLICY IF EXISTS "Allow public to insert notifications" ON public.notifications;
DROP POLICY IF EXISTS "Allow authenticated users to insert any notification" ON public.notifications;

-- Create new RLS policies
-- 1. Users can view their own notifications
CREATE POLICY "Users can view their own notifications" ON public.notifications
    FOR SELECT USING (auth.uid() = user_id);

-- 2. Users can update their own notifications (mark as read, etc.)
CREATE POLICY "Users can update their own notifications" ON public.notifications
    FOR UPDATE USING (auth.uid() = user_id);

-- 3. CRITICAL: Allow ANYONE to insert notifications (including anonymous users)
CREATE POLICY "Allow anyone to insert notifications" ON public.notifications
    FOR INSERT WITH CHECK (true);

-- Grant permissions to authenticated and anonymous users
GRANT ALL ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO anon;

-- Grant permissions on the sequence (for the ID generation)
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO anon;

-- Create or replace the track_profile_view function
CREATE OR REPLACE FUNCTION public.track_profile_view(
    profile_id_param UUID,
    viewer_id_param UUID DEFAULT NULL,
    viewer_name_param TEXT DEFAULT 'Someone',
    is_anonymous BOOLEAN DEFAULT FALSE
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    notification_id UUID;
    result jsonb;
BEGIN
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
    
    -- Return success
    result := jsonb_build_object(
        'success', true,
        'notification_id', notification_id,
        'message', 'Profile view notification created successfully'
    );
    
    RETURN result;
EXCEPTION WHEN OTHERS THEN
    -- Return error details
    RETURN jsonb_build_object(
        'success', false,
        'error', SQLERRM,
        'sqlstate', SQLSTATE
    );
END;
$$;

-- Grant execute permission to everyone
GRANT EXECUTE ON FUNCTION public.track_profile_view(UUID, UUID, TEXT, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION public.track_profile_view(UUID, UUID, TEXT, BOOLEAN) TO anon;

-- Enable realtime for notifications table
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;

-- Test the setup by inserting a test notification
DO $$
DECLARE
    test_user_id UUID;
    test_result jsonb;
BEGIN
    -- Get a user ID for testing
    SELECT id INTO test_user_id FROM auth.users LIMIT 1;
    
    IF test_user_id IS NULL THEN
        -- Try profiles table if no auth users
        SELECT id INTO test_user_id FROM public.profiles LIMIT 1;
    END IF;
    
    IF test_user_id IS NOT NULL THEN
        -- Test direct insertion
        INSERT INTO public.notifications (user_id, title, message, type)
        VALUES (test_user_id, 'Setup Test', 'Notification system setup completed', 'info');
        
        -- Test the RPC function
        test_result := public.track_profile_view(
            test_user_id,
            NULL,
            'Setup Test User',
            true
        );
        
        RAISE NOTICE 'Setup test completed. RPC result: %', test_result;
        RAISE NOTICE 'Notifications table setup successful for user: %', test_user_id;
    ELSE
        RAISE WARNING 'No users found for testing. Please create a user account and test manually.';
    END IF;
END $$; 