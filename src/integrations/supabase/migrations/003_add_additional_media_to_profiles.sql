-- Add additional_media column to profiles table if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND column_name = 'additional_media'
    ) THEN
        ALTER TABLE profiles ADD COLUMN additional_media JSONB DEFAULT '[]'::jsonb;
        
        -- Update the RLS policies to include the new column
        ALTER POLICY "Public profiles are viewable by everyone." 
        ON profiles 
        USING (true);
        
        ALTER POLICY "Users can insert their own profile." 
        ON profiles 
        WITH CHECK (auth.uid() = id);
        
        ALTER POLICY "Users can update own profile." 
        ON profiles 
        USING (auth.uid() = id) 
        WITH CHECK (auth.uid() = id);
        
        -- Create an index on additional_media for improved query performance
        CREATE INDEX IF NOT EXISTS idx_profiles_additional_media ON public.profiles USING GIN (additional_media);
        
        -- Update sync_profile_fields function to handle additional_media
        CREATE OR REPLACE FUNCTION sync_profile_fields()
        RETURNS trigger AS $$
        BEGIN
            -- Existing sync logic
            IF NEW.date_of_birth IS NOT NULL THEN
                NEW.social = jsonb_set(
                    COALESCE(NEW.social, '{}'::jsonb),
                    '{date_of_birth}',
                    to_jsonb(NEW.date_of_birth)
                );
            END IF;

            IF NEW.introduction_video IS NOT NULL THEN
                NEW.social = jsonb_set(
                    COALESCE(NEW.social, '{}'::jsonb),
                    '{introduction_video}',
                    to_jsonb(NEW.introduction_video)
                );
            END IF;
            
            -- New sync logic for additional_media
            IF NEW.additional_media IS NOT NULL THEN
                NEW.social = jsonb_set(
                    COALESCE(NEW.social, '{}'::jsonb),
                    '{additional_media}',
                    NEW.additional_media
                );
            END IF;

            RETURN NEW;
        END;
        $$ LANGUAGE plpgsql;
    END IF;
END
$$; 