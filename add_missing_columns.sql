-- SQL script to add missing columns to the profiles table

-- First, let's check if the height column exists, if not add it
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'height') THEN
        ALTER TABLE profiles ADD COLUMN height TEXT;
    END IF;
END $$;

-- Check and add location column
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'location') THEN
        ALTER TABLE profiles ADD COLUMN location TEXT;
    END IF;
END $$;

-- Check and add social column (as JSONB type for storing JSON data)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'social') THEN
        ALTER TABLE profiles ADD COLUMN social JSONB;
    END IF;
END $$;

-- Check and add profile_views table if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables 
                   WHERE table_name = 'profile_views') THEN
        CREATE TABLE profile_views (
            id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
            profile_id UUID NOT NULL REFERENCES profiles(id),
            viewer_id UUID NOT NULL REFERENCES profiles(id),
            timestamp TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        
        -- Add index for faster lookups
        CREATE INDEX idx_profile_views_profile_id ON profile_views(profile_id);
        CREATE INDEX idx_profile_views_viewer_id ON profile_views(viewer_id);
    END IF;
END $$;

-- Add other important columns if they're missing
DO $$
BEGIN
    -- Screen age range columns
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'screen_age_min') THEN
        ALTER TABLE profiles ADD COLUMN screen_age_min INTEGER;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'screen_age_max') THEN
        ALTER TABLE profiles ADD COLUMN screen_age_max INTEGER;
    END IF;
    
    -- Skills and languages 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'skills') THEN
        ALTER TABLE profiles ADD COLUMN skills TEXT[];
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'languages') THEN
        ALTER TABLE profiles ADD COLUMN languages TEXT[];
    END IF;
    
    -- Profile image and photos
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'profile_image') THEN
        ALTER TABLE profiles ADD COLUMN profile_image TEXT;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'photos') THEN
        ALTER TABLE profiles ADD COLUMN photos TEXT[];
    END IF;
    
    -- Profile status columns
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'is_profile_complete') THEN
        ALTER TABLE profiles ADD COLUMN is_profile_complete BOOLEAN DEFAULT false;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'is_profile_public') THEN
        ALTER TABLE profiles ADD COLUMN is_profile_public BOOLEAN DEFAULT true;
    END IF;
    
    -- WhatsApp link for contact
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'whatsapp_link') THEN
        ALTER TABLE profiles ADD COLUMN whatsapp_link TEXT;
    END IF;
END $$;

-- Make sure all required columns are properly indexed
DO $$
BEGIN
    -- Add index for username lookups
    IF NOT EXISTS (SELECT 1 FROM pg_indexes 
                   WHERE tablename = 'profiles' AND indexname = 'idx_profiles_username') THEN
        CREATE INDEX idx_profiles_username ON profiles(username);
    END IF;
END $$; 