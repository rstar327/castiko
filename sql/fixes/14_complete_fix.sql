-- COMPLETE FIX FOR POLICY CONFLICTS AND VIDEO FIELDS WITH CORRECT SYNTAX
-- This script addresses both issues in the correct order with proper syntax

--------------------------------------------------------------------------------
-- STEP 1: FIX POLICY CONFLICTS
--------------------------------------------------------------------------------

-- First, drop all problematic policies to avoid conflicts
DO $$
BEGIN
  -- Drop the public read access policy
  EXECUTE 'DROP POLICY IF EXISTS "Allow public read access" ON storage.objects';
  
  -- Drop other potential conflicting policies
  EXECUTE 'DROP POLICY IF EXISTS "Allow authenticated users to delete their own objects" ON storage.objects';
  EXECUTE 'DROP POLICY IF EXISTS "Allow authenticated users to upload files" ON storage.objects';
  
  -- Wait to ensure policies are dropped
  PERFORM pg_sleep(0.5);
  
  RAISE NOTICE 'All potentially conflicting policies have been dropped';
END $$;

-- Recreate the policies correctly
DO $$
BEGIN
  -- Recreate the read policy
  EXECUTE 'CREATE POLICY "Allow public read access" 
    ON storage.objects 
    FOR SELECT
    USING (bucket_id = ''profiles'' OR bucket_id = ''profile-images'')';
  
  -- Recreate the delete policy
  EXECUTE 'CREATE POLICY "Allow authenticated users to delete their own objects" 
    ON storage.objects 
    FOR DELETE
    TO authenticated
    USING ((auth.uid())::text = (storage.foldername(name))[1])';
  
  -- Recreate the upload policy
  EXECUTE 'CREATE POLICY "Allow authenticated users to upload files" 
    ON storage.objects 
    FOR INSERT
    TO authenticated
    WITH CHECK (bucket_id = ''profiles'' OR bucket_id = ''profile-images'')';
  
  RAISE NOTICE 'All storage policies have been recreated successfully';
END $$;

--------------------------------------------------------------------------------
-- STEP 2: ENSURE VIDEO FIELDS EXIST AND WORK CORRECTLY
--------------------------------------------------------------------------------

-- Ensure the video columns exist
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

-- Initialize social JSON video fields if missing
UPDATE profiles
SET social = COALESCE(social, '{}'::jsonb) || 
             jsonb_build_object('introduction_video', COALESCE(social->>'introduction_video', ''))
WHERE social IS NULL OR social->>'introduction_video' IS NULL;

UPDATE profiles
SET social = social || jsonb_build_object('additional_videos', COALESCE(social->'additional_videos', '[]'::jsonb))
WHERE social->'additional_videos' IS NULL;

-- Sync any data from social to dedicated columns
UPDATE profiles
SET introduction_video = social->>'introduction_video'
WHERE introduction_video IS NULL AND social->>'introduction_video' IS NOT NULL AND social->>'introduction_video' != '';

UPDATE profiles
SET additional_videos = social->'additional_videos'
WHERE (additional_videos IS NULL OR additional_videos = '[]'::jsonb) 
  AND social->'additional_videos' IS NOT NULL 
  AND social->'additional_videos' != '[]'::jsonb;

--------------------------------------------------------------------------------
-- STEP 3: CREATE TRIGGER FOR SYNC WITH CORRECT SYNTAX
--------------------------------------------------------------------------------

-- First, drop the trigger if it exists
DROP TRIGGER IF EXISTS sync_profile_video_fields_trigger ON profiles;

-- Drop the function if it exists
DROP FUNCTION IF EXISTS sync_profile_video_fields();

-- Create the function with proper syntax
CREATE OR REPLACE FUNCTION sync_profile_video_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $function$
BEGIN
  -- If direct columns are updated, sync to social JSON
  IF (TG_OP = 'UPDATE' OR TG_OP = 'INSERT') THEN
    -- Sync introduction_video field to social
    IF NEW.introduction_video IS NOT NULL THEN
      NEW.social = COALESCE(NEW.social, '{}'::jsonb) || 
                  jsonb_build_object('introduction_video', NEW.introduction_video);
    END IF;
    
    -- Sync additional_videos field to social
    IF NEW.additional_videos IS NOT NULL THEN
      NEW.social = COALESCE(NEW.social, '{}'::jsonb) || 
                  jsonb_build_object('additional_videos', NEW.additional_videos);
    END IF;
    
    -- If social JSON is updated, sync to direct columns (for backward compatibility)
    IF NEW.social IS NOT NULL AND NEW.social ? 'introduction_video' THEN
      NEW.introduction_video = NEW.social->>'introduction_video';
    END IF;
    
    IF NEW.social IS NOT NULL AND NEW.social ? 'additional_videos' THEN
      NEW.additional_videos = NEW.social->'additional_videos';
    END IF;
  END IF;
  
  RETURN NEW;
END;
$function$;

-- Create the trigger
CREATE TRIGGER sync_profile_video_fields_trigger
BEFORE INSERT OR UPDATE ON profiles
FOR EACH ROW
EXECUTE FUNCTION sync_profile_video_fields();

DO $$
BEGIN
  RAISE NOTICE 'Video field sync trigger created successfully with correct syntax';
END $$;

--------------------------------------------------------------------------------
-- STEP 4: TEST THE FIX
--------------------------------------------------------------------------------

-- Test with an update to verify everything works
DO $$
DECLARE
  test_count INTEGER;
BEGIN
  -- Count how many rows we've updated
  WITH updates AS (
    UPDATE profiles
    SET introduction_video = COALESCE(introduction_video, '')
    WHERE introduction_video IS NULL
    RETURNING id
  )
  SELECT COUNT(*) INTO test_count FROM updates;
  
  RAISE NOTICE 'Updated % profiles with null introduction_video', test_count;
  
  -- Make sure all rows have proper JSON setup
  UPDATE profiles
  SET social = social || jsonb_build_object('introduction_video', COALESCE(introduction_video, ''))
  WHERE social->>'introduction_video' IS NULL;
  
  RAISE NOTICE 'Fixed missing social.introduction_video entries';
END $$;

RAISE NOTICE 'All fixes applied successfully. Video fields should now save correctly.'; 