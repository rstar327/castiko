-- Create and configure the correct storage buckets for profile images
DO $$
BEGIN
  -- Check and create the 'profiles' bucket if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM storage.buckets WHERE id = 'profiles'
  ) THEN
    INSERT INTO storage.buckets (id, name, public) 
    VALUES ('profiles', 'profiles', true);
    
    RAISE NOTICE 'Created profiles bucket';
  END IF;
  
  -- Check and create the 'profile-images' bucket if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM storage.buckets WHERE id = 'profile-images'
  ) THEN
    INSERT INTO storage.buckets (id, name, public) 
    VALUES ('profile-images', 'profile-images', true);
    
    RAISE NOTICE 'Created profile-images bucket';
  END IF;
  
  -- Set public access for the profiles bucket (this makes images accessible)
  INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  VALUES ('profiles', 'User profile images', true, 5242880, '{image/*}')
  ON CONFLICT (id) 
  DO UPDATE SET 
    public = true,
    file_size_limit = 5242880,
    allowed_mime_types = '{image/*}';
  
  -- Set public access for the profile-images bucket
  INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  VALUES ('profile-images', 'User gallery images', true, 5242880, '{image/*}')
  ON CONFLICT (id) 
  DO UPDATE SET 
    public = true,
    file_size_limit = 5242880,
    allowed_mime_types = '{image/*}';
  
  -- Create RLS policies for the profiles bucket
  CREATE POLICY "Allow public read access"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'profiles' OR bucket_id = 'profile-images');
  
  CREATE POLICY "Allow authenticated users to upload"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (bucket_id = 'profiles' OR bucket_id = 'profile-images');
  
  -- Now create a policy for users to delete their own files
  CREATE POLICY "Allow authenticated users to delete their own objects"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (auth.uid()::text = (storage.foldername(name))[1]);
END $$; 