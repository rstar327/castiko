-- Function to track profile views and notify profile owners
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
  profile_owner_name TEXT;
BEGIN
  -- Check if viewing own profile (authenticated viewers only)
  IF viewer_id_param IS NOT NULL AND viewer_id_param = profile_id_param THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Cannot track views of your own profile'
    );
  END IF;
  
  -- Get profile owner's name for the record
  SELECT CONCAT(first_name, ' ', last_name) INTO profile_owner_name
  FROM profiles
  WHERE id = profile_id_param;
  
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
    'profile_id', profile_id_param,
    'profile_owner', profile_owner_name,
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

-- Create profile_views table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.profile_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id),
  viewer_id UUID REFERENCES public.profiles(id),
  viewer_name TEXT DEFAULT 'Anonymous',
  viewed_at TIMESTAMPTZ DEFAULT NOW(),
  is_anonymous BOOLEAN DEFAULT FALSE
); 