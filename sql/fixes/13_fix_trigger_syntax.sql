-- FIX FOR TRIGGER FUNCTION SYNTAX ERROR
-- This script corrects the syntax error in the previous script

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

-- Notify that the fix was applied
DO $$
BEGIN
  RAISE NOTICE 'Trigger function has been fixed and created successfully';
END $$; 