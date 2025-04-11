-- Fix the policy conflict error in the database
-- This script drops and properly recreates the storage policies

-- Drop the conflicting policy explicitly
DROP POLICY IF EXISTS "Allow public read access" ON storage.objects;

-- Recreate the policy correctly
DO $$
BEGIN
  -- Wait a moment to ensure policy is dropped
  PERFORM pg_sleep(0.5);
  
  -- Create the policy with proper syntax
  EXECUTE 'CREATE POLICY "Allow public read access" 
    ON storage.objects 
    FOR SELECT
    USING (bucket_id = ''profiles'' OR bucket_id = ''profile-images'')';
  
  RAISE NOTICE 'Storage policy has been recreated successfully';
END $$;

-- Now continue with the profile updates safely
-- Migrate introduction_video from social to dedicated column
UPDATE profiles 
SET introduction_video = social->>'introduction_video'
WHERE social IS NOT NULL AND social->>'introduction_video' IS NOT NULL;

-- Also migrate additional_videos if needed
UPDATE profiles 
SET additional_videos = social->'additional_videos'
WHERE social IS NOT NULL AND social->'additional_videos' IS NOT NULL; 