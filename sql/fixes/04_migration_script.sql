-- Fix existing profiles' social data

-- Clean up null values in arrays
UPDATE public.profiles
SET skills = ARRAY[]::text[] 
WHERE skills IS NULL;

UPDATE public.profiles
SET languages = ARRAY[]::text[] 
WHERE languages IS NULL;

UPDATE public.profiles
SET photos = ARRAY[]::text[] 
WHERE photos IS NULL;

-- Fix social JSON structure for all profiles
UPDATE public.profiles
SET social = COALESCE(social, '{}'::jsonb) || jsonb_build_object(
  'facebook', COALESCE(social->>'facebook', ''),
  'instagram', COALESCE(social->>'instagram', ''),
  'imdb', COALESCE(social->>'imdb', ''),
  'website', COALESCE(social->>'website', ''),
  'date_of_birth', COALESCE(social->>'date_of_birth', ''),
  'introduction_video', COALESCE(social->>'introduction_video', ''),
  'additional_videos', COALESCE(social->'additional_videos', '[]'::jsonb)
);

-- Ensure introduction_video from form is saved to social JSON
UPDATE public.profiles
SET social = social || jsonb_build_object('introduction_video', introduction)
WHERE introduction IS NOT NULL 
  AND introduction != '' 
  AND (social->>'introduction_video' IS NULL OR social->>'introduction_video' = '');

-- Log success message
DO $$
BEGIN
  RAISE NOTICE 'Migration of profile social data completed successfully.';
END $$; 