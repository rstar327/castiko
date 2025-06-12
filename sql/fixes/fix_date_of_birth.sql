-- Function to directly update date_of_birth field
CREATE OR REPLACE FUNCTION update_date_of_birth(user_id UUID, dob TEXT)
RETURNS VOID AS $$
BEGIN
  -- Update the direct field
  UPDATE profiles 
  SET date_of_birth = dob,
      updated_at = NOW()
  WHERE id = user_id;
  
  -- Update in the social JSON object too
  UPDATE profiles
  SET social = COALESCE(social, '{}'::jsonb) || jsonb_build_object('date_of_birth', dob),
      updated_at = NOW()
  WHERE id = user_id;
END;
$$ LANGUAGE plpgsql;

-- Synchronize date_of_birth between direct field and social object
CREATE OR REPLACE FUNCTION sync_date_of_birth()
RETURNS TRIGGER AS $$
BEGIN
  -- When direct field is updated, update social object
  IF NEW.date_of_birth IS DISTINCT FROM OLD.date_of_birth THEN
    NEW.social = COALESCE(NEW.social, '{}'::jsonb) || jsonb_build_object('date_of_birth', NEW.date_of_birth);
  END IF;
  
  -- When social object is updated, update direct field
  IF NEW.social IS NOT NULL AND 
     NEW.social ? 'date_of_birth' AND
     (OLD.social IS NULL OR OLD.social->>'date_of_birth' IS DISTINCT FROM NEW.social->>'date_of_birth') THEN
    NEW.date_of_birth = NEW.social->>'date_of_birth';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_trigger
    WHERE tgname = 'sync_date_of_birth_trigger'
  ) THEN
    CREATE TRIGGER sync_date_of_birth_trigger
    BEFORE INSERT OR UPDATE ON profiles
    FOR EACH ROW
    EXECUTE FUNCTION sync_date_of_birth();
  END IF;
END
$$;
