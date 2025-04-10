-- Create helper function and trigger to ensure social JSON has all required fields

-- Create a helper function to ensure social JSON data has all required fields
CREATE OR REPLACE FUNCTION ensure_complete_social_json() RETURNS TRIGGER AS $$
BEGIN
  -- Make sure social is not null
  IF NEW.social IS NULL THEN
    NEW.social := '{}'::jsonb;
  END IF;

  -- Make sure all required fields exist in social JSON
  NEW.social := NEW.social || jsonb_build_object(
    'facebook', COALESCE(NEW.social->>'facebook', ''),
    'instagram', COALESCE(NEW.social->>'instagram', ''),
    'imdb', COALESCE(NEW.social->>'imdb', ''),
    'website', COALESCE(NEW.social->>'website', ''),
    'date_of_birth', COALESCE(NEW.social->>'date_of_birth', ''),
    'introduction_video', COALESCE(NEW.social->>'introduction_video', ''),
    'additional_videos', COALESCE(NEW.social->'additional_videos', '[]'::jsonb)
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create or replace trigger to apply the function before insert or update
DROP TRIGGER IF EXISTS ensure_social_json_trigger ON public.profiles;
CREATE TRIGGER ensure_social_json_trigger
BEFORE INSERT OR UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION ensure_complete_social_json(); 