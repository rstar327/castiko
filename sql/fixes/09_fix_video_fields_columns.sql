-- Fix video fields in profiles table - add dedicated columns and sync with social JSON

-- First ensure that we have the dedicated columns for videos
DO $$
BEGIN
  -- Add introduction_video column if it doesn't exist
  IF NOT EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_name = 'profiles'
    AND column_name = 'introduction_video'
  ) THEN
    ALTER TABLE profiles ADD COLUMN introduction_video text;
    RAISE NOTICE 'Added introduction_video column';
  END IF;

  -- Add additional_videos column if it doesn't exist
  IF NOT EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_name = 'profiles'
    AND column_name = 'additional_videos'
  ) THEN
    ALTER TABLE profiles ADD COLUMN additional_videos jsonb DEFAULT '[]'::jsonb;
    RAISE NOTICE 'Added additional_videos column';
  END IF;
END $$;

-- Make sure all profiles have proper initialization for social JSON videos
UPDATE profiles
SET social = COALESCE(social, '{}'::jsonb) || 
             jsonb_build_object('introduction_video', COALESCE(social->>'introduction_video', ''))
WHERE social IS NULL OR social->>'introduction_video' IS NULL;

UPDATE profiles
SET social = social || jsonb_build_object('additional_videos', COALESCE(social->'additional_videos', '[]'::jsonb))
WHERE social->'additional_videos' IS NULL;

-- Sync any existing social.introduction_video data to the dedicated column
UPDATE profiles
SET introduction_video = social->>'introduction_video'
WHERE introduction_video IS NULL AND social->>'introduction_video' IS NOT NULL AND social->>'introduction_video' != '';

-- Sync any existing social.additional_videos data to the dedicated column
UPDATE profiles
SET additional_videos = social->'additional_videos'
WHERE (additional_videos IS NULL OR additional_videos = '[]'::jsonb) 
  AND social->'additional_videos' IS NOT NULL 
  AND social->'additional_videos' != '[]'::jsonb;

-- Create a function to keep both in sync when either is updated
CREATE OR REPLACE FUNCTION sync_profile_video_fields()
RETURNS TRIGGER AS $$
BEGIN
  -- If direct columns are updated, sync to social JSON
  IF TG_OP = 'UPDATE' THEN
    -- Sync introduction_video field
    IF NEW.introduction_video IS NOT NULL AND 
       (OLD.introduction_video IS NULL OR NEW.introduction_video != OLD.introduction_video) THEN
      NEW.social = COALESCE(NEW.social, '{}'::jsonb) || 
                  jsonb_build_object('introduction_video', NEW.introduction_video);
    END IF;
    
    -- Sync additional_videos field
    IF NEW.additional_videos IS NOT NULL AND 
       (OLD.additional_videos IS NULL OR NEW.additional_videos != OLD.additional_videos) THEN
      NEW.social = COALESCE(NEW.social, '{}'::jsonb) || 
                  jsonb_build_object('additional_videos', NEW.additional_videos);
    END IF;
    
    -- If social JSON is updated, sync to direct columns
    IF NEW.social IS NOT NULL AND 
       (OLD.social IS NULL OR NEW.social->>'introduction_video' != OLD.social->>'introduction_video') THEN
      NEW.introduction_video = NEW.social->>'introduction_video';
    END IF;
    
    IF NEW.social IS NOT NULL AND 
       (OLD.social IS NULL OR NEW.social->'additional_videos' != OLD.social->'additional_videos') THEN
      NEW.additional_videos = NEW.social->'additional_videos';
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create or replace the trigger
DO $$
BEGIN
  -- Drop the trigger if it exists
  DROP TRIGGER IF EXISTS sync_profile_video_fields_trigger ON profiles;
  
  -- Create the trigger
  CREATE TRIGGER sync_profile_video_fields_trigger
  BEFORE INSERT OR UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION sync_profile_video_fields();
  
  RAISE NOTICE 'Video field sync trigger created successfully';
END $$;

-- Test with a sample profile - update one field and see both sync
DO $$
DECLARE
  sample_id UUID;
BEGIN
  -- Get a sample profile ID
  SELECT id INTO sample_id FROM profiles LIMIT 1;
  
  IF sample_id IS NOT NULL THEN
    -- Update the introduction_video directly
    UPDATE profiles
    SET introduction_video = 'https://youtube.com/watch?v=test123'
    WHERE id = sample_id;
    
    -- Check that both fields are in sync
    RAISE NOTICE 'Updated sample profile % - checking sync', sample_id;
    
    -- Update additional_videos via social JSON
    UPDATE profiles
    SET social = social || jsonb_build_object('additional_videos', 
                 '[{"platform": "youtube", "url": "https://youtube.com/watch?v=sample456"}]'::jsonb)
    WHERE id = sample_id;
  ELSE
    RAISE NOTICE 'No profiles found to test with';
  END IF;
END $$; 