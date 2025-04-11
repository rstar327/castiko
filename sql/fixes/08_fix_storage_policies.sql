-- Fix storage policies - properly handle policy conflicts
-- This script addresses the "policy already exists" error by dropping policies first

-- First drop the problematic policies if they exist
DO $$ 
BEGIN
  -- Drop the public read access policy if it exists
  IF EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'objects' 
    AND policyname = 'Allow public read access'
  ) THEN
    EXECUTE 'DROP POLICY IF EXISTS "Allow public read access" ON storage.objects';
    RAISE NOTICE 'Dropped existing public read access policy';
  END IF;

  -- Drop the delete policy if it exists
  IF EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'objects' 
    AND policyname = 'Allow authenticated users to delete their own objects'
  ) THEN
    EXECUTE 'DROP POLICY IF EXISTS "Allow authenticated users to delete their own objects" ON storage.objects';
    RAISE NOTICE 'Dropped existing delete policy';
  END IF;
  
  -- Drop the insert policy if it exists
  IF EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'objects' 
    AND policyname = 'Allow authenticated users to upload files'
  ) THEN
    EXECUTE 'DROP POLICY IF EXISTS "Allow authenticated users to upload files" ON storage.objects';
    RAISE NOTICE 'Dropped existing upload policy';
  END IF;
END $$;

-- Now create the policies again
DO $$ 
BEGIN
  -- Recreate the public read access policy
  EXECUTE 'CREATE POLICY "Allow public read access" 
    ON storage.objects FOR SELECT
    USING (bucket_id = ''profiles'' OR bucket_id = ''profile-images'')';
  
  -- Recreate the delete policy
  EXECUTE 'CREATE POLICY "Allow authenticated users to delete their own objects" 
    ON storage.objects FOR DELETE
    TO authenticated
    USING ((auth.uid())::text = (storage.foldername(name))[1])';
  
  -- Recreate the insert policy
  EXECUTE 'CREATE POLICY "Allow authenticated users to upload files" 
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (bucket_id = ''profiles'' OR bucket_id = ''profile-images'')';
  
  RAISE NOTICE 'All storage policies have been recreated successfully';
END $$;

-- Display current policies for verification
DO $$
BEGIN
  RAISE NOTICE 'Current storage.objects policies:';
END $$; 