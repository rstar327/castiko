-- Migration script to add date_of_birth, introduction_video, additional_videos, and whatsapp_link columns
-- to the profiles table and migrate data from social JSONB field for existing profiles

-- Add new columns if they don't exist
DO $$
BEGIN
    -- Add date_of_birth column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'date_of_birth') THEN
        ALTER TABLE public.profiles ADD COLUMN date_of_birth text;
    END IF;

    -- Add introduction_video column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'introduction_video') THEN
        ALTER TABLE public.profiles ADD COLUMN introduction_video text;
    END IF;

    -- Add additional_videos column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'additional_videos') THEN
        ALTER TABLE public.profiles ADD COLUMN additional_videos jsonb DEFAULT '[]'::jsonb;
    END IF;

    -- Add whatsapp_link column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'whatsapp_link') THEN
        ALTER TABLE public.profiles ADD COLUMN whatsapp_link text;
    END IF;
END$$;

-- Migrate existing data from social JSONB field to dedicated columns
UPDATE public.profiles
SET 
    date_of_birth = COALESCE(social->>'date_of_birth', date_of_birth),
    introduction_video = COALESCE(social->>'introduction_video', introduction_video),
    additional_videos = COALESCE(
        CASE 
            WHEN (social->>'additional_videos') IS NOT NULL AND (social->>'additional_videos')::text <> '' 
            THEN (social->>'additional_videos')::jsonb
            ELSE additional_videos
        END,
        '[]'::jsonb
    )
WHERE social IS NOT NULL;

-- Create an index on date_of_birth for improved query performance
CREATE INDEX IF NOT EXISTS idx_profiles_date_of_birth ON public.profiles(date_of_birth);

-- Create a function to synchronize date_of_birth field with social JSONB
CREATE OR REPLACE FUNCTION sync_profile_fields()
RETURNS trigger AS $$
BEGIN
    -- Ensure social JSON has date_of_birth field
    IF NEW.date_of_birth IS NOT NULL THEN
        NEW.social = jsonb_set(
            COALESCE(NEW.social, '{}'::jsonb),
            '{date_of_birth}',
            to_jsonb(NEW.date_of_birth)
        );
    END IF;

    -- Ensure social JSON has introduction_video field
    IF NEW.introduction_video IS NOT NULL THEN
        NEW.social = jsonb_set(
            COALESCE(NEW.social, '{}'::jsonb),
            '{introduction_video}',
            to_jsonb(NEW.introduction_video)
        );
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create a trigger to keep the fields in sync
DROP TRIGGER IF EXISTS trigger_sync_profile_fields ON public.profiles;
CREATE TRIGGER trigger_sync_profile_fields
BEFORE INSERT OR UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION sync_profile_fields(); 