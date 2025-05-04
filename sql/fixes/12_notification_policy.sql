-- Add policy to allow anyone to insert notifications for profile views
DROP POLICY IF EXISTS "Allow anyone to insert profile view notifications" ON public.notifications;

CREATE POLICY "Allow anyone to insert profile view notifications" ON public.notifications
  FOR INSERT 
  WITH CHECK (type = 'info' AND title = 'Profile View');
  
-- Create policy to allow notifications to be inserted for any user
DROP POLICY IF EXISTS "Allow inserting notifications for any user" ON public.notifications;

CREATE POLICY "Allow inserting notifications for any user" ON public.notifications
  FOR INSERT 
  WITH CHECK (true);
  
-- Add policy for users to update their own notifications
DROP POLICY IF EXISTS "Users can update their own notifications" ON public.notifications;

CREATE POLICY "Users can update their own notifications" ON public.notifications
  FOR UPDATE 
  USING (auth.uid()::text = user_id::text)
  WITH CHECK (auth.uid()::text = user_id::text);

-- Ensure users can only view their own notifications
DROP POLICY IF EXISTS "Users can view their own notifications" ON public.notifications;

CREATE POLICY "Users can view their own notifications" ON public.notifications
  FOR SELECT 
  USING (auth.uid()::text = user_id::text);

-- Log policy changes
DO $$
BEGIN
  RAISE NOTICE 'Added notification policies to allow profile view tracking for all users';
END $$; 