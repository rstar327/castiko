-- Fix columns for profile table

-- Check and modify the 'social' column structure to support all required fields
DO $$
DECLARE
  column_type text;
BEGIN
  -- Ensure the 'social' column exists and is JSONB type
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                WHERE table_name = 'profiles' AND column_name = 'social') THEN
    ALTER TABLE public.profiles ADD COLUMN social JSONB DEFAULT '{}'::jsonb;
  ELSE
    -- If column exists but isn't JSONB, alter it
    SELECT data_type INTO column_type FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'social';
    
    IF column_type != 'jsonb' THEN
      ALTER TABLE public.profiles ALTER COLUMN social TYPE JSONB USING social::jsonb;
    END IF;
  END IF;

  -- Make sure whatsapp_link column exists
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                WHERE table_name = 'profiles' AND column_name = 'whatsapp_link') THEN
    ALTER TABLE public.profiles ADD COLUMN whatsapp_link TEXT;
  END IF;

  -- Make sure profile_image column exists
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                WHERE table_name = 'profiles' AND column_name = 'profile_image') THEN
    ALTER TABLE public.profiles ADD COLUMN profile_image TEXT;
  END IF;

  -- Make sure photos column exists and is an array
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                WHERE table_name = 'profiles' AND column_name = 'photos') THEN
    ALTER TABLE public.profiles ADD COLUMN photos TEXT[] DEFAULT ARRAY[]::text[];
  END IF;

  -- Make sure skills column exists and is an array
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                WHERE table_name = 'profiles' AND column_name = 'skills') THEN
    ALTER TABLE public.profiles ADD COLUMN skills TEXT[] DEFAULT ARRAY[]::text[];
  ELSE
    -- If column exists but isn't an array, check its type
    SELECT data_type INTO column_type FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'skills';
    
    IF column_type != 'ARRAY' THEN
      ALTER TABLE public.profiles ALTER COLUMN skills TYPE TEXT[] USING 
        CASE 
          WHEN skills IS NULL THEN ARRAY[]::text[]
          WHEN skills = '' THEN ARRAY[]::text[]
          ELSE string_to_array(skills, ',')
        END;
    END IF;
  END IF;

  -- Make sure languages column exists and is an array
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                WHERE table_name = 'profiles' AND column_name = 'languages') THEN
    ALTER TABLE public.profiles ADD COLUMN languages TEXT[] DEFAULT ARRAY[]::text[];
  ELSE
    -- If column exists but isn't an array, check its type
    SELECT data_type INTO column_type FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'languages';
    
    IF column_type != 'ARRAY' THEN
      ALTER TABLE public.profiles ALTER COLUMN languages TYPE TEXT[] USING 
        CASE 
          WHEN languages IS NULL THEN ARRAY[]::text[]
          WHEN languages = '' THEN ARRAY[]::text[]
          ELSE string_to_array(languages, ',')
        END;
    END IF;
  END IF;
END $$; 