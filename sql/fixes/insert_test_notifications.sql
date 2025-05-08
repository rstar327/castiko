-- Insert test notifications into the notifications table
-- This will help verify that the table works and notifications can be delivered

-- First get a valid user ID to send notifications to
DO $$
DECLARE
  target_user_id UUID;
  notification_id UUID;
BEGIN
  -- Try to get user ID from profiles table
  SELECT id INTO target_user_id FROM profiles LIMIT 1;
  
  IF target_user_id IS NULL THEN
    RAISE EXCEPTION 'No users found in profiles table';
  END IF;
  
  RAISE NOTICE 'Inserting test notifications for user ID: %', target_user_id;
  
  -- Insert multiple test notifications
  INSERT INTO notifications (
    user_id,
    title,
    message,
    read
  ) VALUES 
    (target_user_id, 'Test Notification 1', 'This is a test notification #1', false),
    (target_user_id, 'Profile View', 'Someone viewed your profile', false),
    (target_user_id, 'Profile View', 'Test User viewed your profile', false)
  RETURNING id INTO notification_id;
  
  RAISE NOTICE 'Inserted test notifications successfully. Last notification ID: %', notification_id;
END $$;

-- View the inserted notifications
SELECT * FROM notifications ORDER BY created_at DESC; 