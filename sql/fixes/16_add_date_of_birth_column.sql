-- Add date_of_birth column to profiles table if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT FROM information_schema.columns
    WHERE table_name = 'profiles'
    AND column_name = 'date_of_birth'
  ) THEN
    ALTER TABLE profiles ADD COLUMN date_of_birth text;
    RAISE NOTICE 'Added date_of_birth column';
  ELSE
    RAISE NOTICE 'date_of_birth column already exists';
  END IF;
END $$;

-- Extract date_of_birth from social JSON if it exists and update the dedicated column
UPDATE profiles
SET date_of_birth = social->>'date_of_birth'
WHERE social IS NOT NULL 
AND social->>'date_of_birth' IS NOT NULL 
AND social->>'date_of_birth' != ''
AND (date_of_birth IS NULL OR date_of_birth = '');

-- Update any NULL date_of_birth fields to empty string for consistency
UPDATE profiles
SET date_of_birth = ''
WHERE date_of_birth IS NULL;

-- Create or replace trigger function to sync date_of_birth field with social object
CREATE OR REPLACE FUNCTION sync_date_of_birth()
RETURNS TRIGGER AS $$
BEGIN
  -- When date_of_birth column is updated, sync to social JSON
  IF NEW.date_of_birth IS NOT NULL AND NEW.date_of_birth != '' AND 
     (OLD.date_of_birth IS NULL OR NEW.date_of_birth != OLD.date_of_birth) THEN
    
    -- Initialize social object if NULL
    IF NEW.social IS NULL THEN
      NEW.social := '{}'::jsonb;
    END IF;
    
    -- Update date_of_birth in social JSON
    NEW.social := NEW.social || jsonb_build_object('date_of_birth', NEW.date_of_birth);
  END IF;
  
  -- When social.date_of_birth is updated, sync to date_of_birth column
  IF NEW.social IS NOT NULL AND NEW.social ? 'date_of_birth' AND
     (OLD.social IS NULL OR NEW.social->>'date_of_birth' != OLD.social->>'date_of_birth') THEN
    
    NEW.date_of_birth := NEW.social->>'date_of_birth';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop the trigger if it exists
DROP TRIGGER IF EXISTS sync_date_of_birth_trigger ON profiles;

-- Create the trigger
CREATE TRIGGER sync_date_of_birth_trigger
BEFORE INSERT OR UPDATE ON profiles
FOR EACH ROW
EXECUTE FUNCTION sync_date_of_birth(); 