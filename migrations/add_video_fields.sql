-- Migration script to ensure video fields exist and are populated correctly
-- First, ensure the columns exist (they should already, but just to be safe)
ALTER TABLE public.profiles 
    ADD COLUMN IF NOT EXISTS introduction_video text,
    ADD COLUMN IF NOT EXISTS additional_videos jsonb DEFAULT '[]'::jsonb;

-- Migrate data from social.introduction_video to the direct field if it exists
UPDATE public.profiles 
SET introduction_video = social->>'introduction_video' 
WHERE 
    introduction_video IS NULL 
    AND social->>'introduction_video' IS NOT NULL;

-- If there are any additional_videos stored as part of the social jsonb, extract them
-- This assumes that any additional_videos in the social object would be in a properly formatted JSON array
UPDATE public.profiles 
SET additional_videos = CASE
    WHEN jsonb_typeof(social->'additional_videos') = 'array' THEN social->'additional_videos'
    ELSE '[]'::jsonb
END
WHERE 
    (additional_videos IS NULL OR additional_videos = '[]'::jsonb)
    AND social ? 'additional_videos';

-- Log the migration in the database
CREATE TABLE IF NOT EXISTS public.migrations (
    id SERIAL PRIMARY KEY,
    migration_name TEXT NOT NULL,
    applied_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Record that this migration was applied
INSERT INTO public.migrations (migration_name)
VALUES ('add_video_fields'); 