-- Debug script to fix null values in profiles

-- Set empty arrays for photos if null
UPDATE profiles
SET photos = ARRAY[]::text[]
WHERE photos IS NULL;

-- Now create policies for storage objects, but only if they don't already exist
DO $$ 
BEGIN
  -- Check if the "Allow public read access" policy already exists, and skip creation if it does
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'objects' 
    AND policyname = 'Allow public read access'
  ) THEN
    EXECUTE 'CREATE POLICY "Allow public read access" 
      ON storage.objects FOR SELECT
      USING (bucket_id = ''profiles'' OR bucket_id = ''profile-images'')';
  END IF;

  -- Check if the delete policy already exists, and only create it if it doesn't
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'objects' 
    AND policyname = 'Allow authenticated users to delete their own objects'
  ) THEN
    EXECUTE 'CREATE POLICY "Allow authenticated users to delete their own objects" 
      ON storage.objects FOR DELETE
      TO authenticated
      USING ((auth.uid())::text = (storage.foldername(name))[1])';
  END IF;
END $$;

-- Create a view for debugging profiles and photos
CREATE OR REPLACE VIEW debug_profile_photos AS
SELECT 
  id, 
  first_name, 
  last_name, 
  profile_image,
  CASE 
    WHEN photos IS NULL THEN 'null'
    WHEN array_length(photos, 1) IS NULL THEN 'empty array'
    ELSE array_length(photos, 1)::text || ' photos'
  END as photos_status,
  photos,
  is_profile_public,
  updated_at
FROM 
  profiles
ORDER BY updated_at DESC;

-- Print a sample record for debugging
DO $$
DECLARE
  sample_record RECORD;
BEGIN
  SELECT * INTO sample_record FROM profiles LIMIT 1;
  
  RAISE NOTICE 'Sample profile record:';
  RAISE NOTICE 'ID: %, Name: % %', 
    sample_record.id, 
    sample_record.first_name, 
    sample_record.last_name;
  RAISE NOTICE 'profile_image: %', sample_record.profile_image;
  RAISE NOTICE 'photos: %', sample_record.photos;
END $$; 