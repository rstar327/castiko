-- Fix introduction_video and additional_videos in profile social JSON

-- This script ensures the social jsonb object contains proper video fields
-- and updates profiles based on any existing data

-- Step 1: Make sure social object exists for all profiles
UPDATE public.profiles
SET social = '{}'::jsonb
WHERE social IS NULL;

-- Step 2: Ensure social object has introduction_video field, defaulting to empty string
UPDATE public.profiles
SET social = social || jsonb_build_object('introduction_video', '')
WHERE social->>'introduction_video' IS NULL;

-- Step 3: Ensure social object has additional_videos field, defaulting to empty array
UPDATE public.profiles
SET social = social || jsonb_build_object('additional_videos', '[]'::jsonb)
WHERE social->'additional_videos' IS NULL;

-- Step 4: Create a specialized debug view for videos if it doesn't already exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT FROM pg_catalog.pg_views 
        WHERE viewname = 'profile_videos_debug'
    ) THEN
        EXECUTE 'CREATE VIEW profile_videos_debug AS
        SELECT 
          id, 
          first_name, 
          last_name,
          social->''introduction_video'' AS introduction_video,
          social->''additional_videos'' AS additional_videos,
          jsonb_array_length(COALESCE(social->''additional_videos'', ''[]''::jsonb)) AS video_count,
          updated_at
        FROM 
          public.profiles
        ORDER BY updated_at DESC';
    ELSE
        EXECUTE 'CREATE OR REPLACE VIEW profile_videos_debug AS
        SELECT 
          id, 
          first_name, 
          last_name,
          social->''introduction_video'' AS introduction_video,
          social->''additional_videos'' AS additional_videos,
          jsonb_array_length(COALESCE(social->''additional_videos'', ''[]''::jsonb)) AS video_count,
          updated_at
        FROM 
          public.profiles
        ORDER BY updated_at DESC';
    END IF;
END $$;

-- Step 5: Create a function to help update videos if it doesn't already exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT FROM pg_catalog.pg_proc
        WHERE proname = 'update_profile_videos'
    ) THEN
        EXECUTE $FUNC$
        CREATE FUNCTION update_profile_videos(
          p_profile_id UUID,
          p_introduction_video TEXT DEFAULT NULL,
          p_additional_videos JSONB DEFAULT NULL
        ) RETURNS BOOLEAN AS $BODY$
        DECLARE
          v_updated BOOLEAN := FALSE;
          v_current_social JSONB;
        BEGIN
          -- Get current social data
          SELECT social INTO v_current_social
          FROM public.profiles
          WHERE id = p_profile_id;
          
          -- Default to empty object if null
          IF v_current_social IS NULL THEN
            v_current_social := '{}'::jsonb;
          END IF;
          
          -- Update introduction_video if provided
          IF p_introduction_video IS NOT NULL THEN
            v_current_social := v_current_social || jsonb_build_object('introduction_video', p_introduction_video);
            v_updated := TRUE;
          END IF;
          
          -- Update additional_videos if provided
          IF p_additional_videos IS NOT NULL THEN
            v_current_social := v_current_social || jsonb_build_object('additional_videos', p_additional_videos);
            v_updated := TRUE;
          END IF;
          
          -- Only perform update if changes were made
          IF v_updated THEN
            UPDATE public.profiles
            SET 
              social = v_current_social,
              updated_at = NOW()
            WHERE id = p_profile_id;
            
            RETURN TRUE;
          END IF;
          
          RETURN FALSE;
        END;
        $BODY$ LANGUAGE plpgsql;
        $FUNC$;
    ELSE
        EXECUTE $FUNC$
        CREATE OR REPLACE FUNCTION update_profile_videos(
          p_profile_id UUID,
          p_introduction_video TEXT DEFAULT NULL,
          p_additional_videos JSONB DEFAULT NULL
        ) RETURNS BOOLEAN AS $BODY$
        DECLARE
          v_updated BOOLEAN := FALSE;
          v_current_social JSONB;
        BEGIN
          -- Get current social data
          SELECT social INTO v_current_social
          FROM public.profiles
          WHERE id = p_profile_id;
          
          -- Default to empty object if null
          IF v_current_social IS NULL THEN
            v_current_social := '{}'::jsonb;
          END IF;
          
          -- Update introduction_video if provided
          IF p_introduction_video IS NOT NULL THEN
            v_current_social := v_current_social || jsonb_build_object('introduction_video', p_introduction_video);
            v_updated := TRUE;
          END IF;
          
          -- Update additional_videos if provided
          IF p_additional_videos IS NOT NULL THEN
            v_current_social := v_current_social || jsonb_build_object('additional_videos', p_additional_videos);
            v_updated := TRUE;
          END IF;
          
          -- Only perform update if changes were made
          IF v_updated THEN
            UPDATE public.profiles
            SET 
              social = v_current_social,
              updated_at = NOW()
            WHERE id = p_profile_id;
            
            RETURN TRUE;
          END IF;
          
          RETURN FALSE;
        END;
        $BODY$ LANGUAGE plpgsql;
        $FUNC$;
    END IF;
END $$;

-- Log success
DO $$
BEGIN
  RAISE NOTICE 'Video fields fixed successfully';
END $$; 