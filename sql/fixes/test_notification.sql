-- Test notification script
-- This script manually inserts a notification for testing purposes

-- Get the first user ID from the database to send a test notification to
-- Replace 'your-id-here' with your actual user_id if you know it
DO $$
DECLARE
  target_user_id UUID;
  notification_id UUID;
BEGIN
  -- Get the first user from the profiles table
  SELECT id INTO target_user_id FROM profiles LIMIT 1;
  
  IF target_user_id IS NULL THEN
    RAISE EXCEPTION 'No users found in profiles table';
  END IF;
  
  RAISE NOTICE 'Sending test notification to user: %', target_user_id;
  
  -- Directly insert a test notification
  INSERT INTO notifications (
    user_id,
    title,
    message,
    type,
    read,
    metadata
  ) VALUES (
    target_user_id,
    'Test Notification',
    'This is a test notification from SQL',
    'info',
    false,
    jsonb_build_object(
      'test', true,
      'timestamp', NOW()
    )
  ) RETURNING id INTO notification_id;
  
  RAISE NOTICE 'Test notification created with ID: %', notification_id;
  
  -- Now try using the track_profile_view function
  PERFORM track_profile_view(
    target_user_id,
    NULL,
    'Test Viewer',
    true
  );
  
  RAISE NOTICE 'Test profile view notification sent via function';
  
END $$;

-- Query to see if it worked
SELECT * FROM notifications ORDER BY created_at DESC LIMIT 5; 