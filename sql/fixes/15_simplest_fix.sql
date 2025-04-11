-- Fix for both storage policy issues and video fields
-- A simplified version that works with any PostgreSQL version

-- Fix storage policy issue first
DROP POLICY IF EXISTS "Allow public read access" ON storage.objects;

-- Recreate the policy with proper syntax
CREATE POLICY "Allow public read access" 
ON storage.objects 
FOR SELECT
USING (bucket_id = 'profiles' OR bucket_id = 'profile-images');

-- Fix the trigger function with correct syntax
DROP TRIGGER IF EXISTS sync_profile_video_fields_trigger ON profiles;
DROP FUNCTION IF EXISTS sync_profile_video_fields();

-- Create simple function with correct syntax
CREATE FUNCTION sync_profile_video_fields() RETURNS TRIGGER AS $$
BEGIN
  -- Sync introduction_video to social
  IF NEW.introduction_video IS NOT NULL THEN
    NEW.social = COALESCE(NEW.social, '{}'::jsonb) || 
                jsonb_build_object('introduction_video', NEW.introduction_video);
  END IF;
  
  -- Sync additional_videos to social
  IF NEW.additional_videos IS NOT NULL THEN
    NEW.social = COALESCE(NEW.social, '{}'::jsonb) || 
                jsonb_build_object('additional_videos', NEW.additional_videos);
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create the trigger
CREATE TRIGGER sync_profile_video_fields_trigger
BEFORE INSERT OR UPDATE ON profiles
FOR EACH ROW
EXECUTE FUNCTION sync_profile_video_fields(); 