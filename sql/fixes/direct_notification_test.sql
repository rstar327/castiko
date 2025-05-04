-- Function to directly insert a notification, bypassing RLS
CREATE OR REPLACE FUNCTION direct_test_notification(
  user_id_param UUID,
  viewer_name_param TEXT DEFAULT 'Test Viewer'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  notification_id uuid;
  result jsonb;
BEGIN
  -- Insert the notification directly 
  INSERT INTO public.notifications (
    user_id, 
    title, 
    message, 
    type, 
    read,
    metadata
  ) VALUES (
    user_id_param,
    'Profile View',
    viewer_name_param || ' viewed your profile',
    'info',
    false,
    jsonb_build_object(
      'viewer_id', 'test-direct-sql', 
      'viewer_name', viewer_name_param,
      'timestamp', now()
    )
  ) RETURNING id INTO notification_id;
  
  -- Return success result
  result := jsonb_build_object(
    'success', true,
    'notification_id', notification_id,
    'user_id', user_id_param,
    'message', 'Test notification inserted successfully with SECURITY DEFINER privilege'
  );
  
  RETURN result;
EXCEPTION WHEN OTHERS THEN
  -- Return error result
  RETURN jsonb_build_object(
    'success', false,
    'error', SQLERRM,
    'detail', SQLSTATE,
    'user_id', user_id_param
  );
END;
$$; 