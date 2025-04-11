-- Safe migration script that avoids policy conflicts
-- Run this after 10_fix_storage_policy_error.sql

-- Add missing basic profile fields
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS height text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS location text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS screen_age_min integer DEFAULT 0;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS screen_age_max integer DEFAULT 0;

-- Add social media and other profile data
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS social jsonb DEFAULT '{}'::jsonb;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS skills text[] DEFAULT '{}'::text[];
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS languages text[] DEFAULT '{}'::text[];
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS education text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS introduction text;

-- Add profile status fields
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_profile_complete boolean DEFAULT false;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_profile_public boolean DEFAULT true;

-- Add profile media fields
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS profile_image text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS photos text[] DEFAULT '{}'::text[];
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS whatsapp_link text;

-- Add username for profile URLs
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS username text UNIQUE;

-- Add updated_at column if it doesn't exist
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now();

-- Add missing columns to profiles table
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS whatsapp_link text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS introduction_video text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS additional_videos jsonb DEFAULT '[]'::jsonb;

-- Update data safely - this was line 42 in the original script
DO $$
BEGIN
  EXECUTE 'UPDATE profiles 
  SET introduction_video = social->>''introduction_video''
  WHERE social IS NOT NULL AND social->>''introduction_video'' IS NOT NULL';
  
  RAISE NOTICE 'Updated introduction_video from social JSON';
END $$;

-- Create profile_views table if it doesn't exist
CREATE TABLE IF NOT EXISTS profile_views (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL REFERENCES profiles(id),
  viewer_id UUID NOT NULL REFERENCES profiles(id),
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_read BOOLEAN DEFAULT FALSE
);

-- Create notifications table if it doesn't exist
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id),
  type VARCHAR(255) NOT NULL,
  content JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_read BOOLEAN DEFAULT FALSE
);

-- Create index on profile_id for faster queries
CREATE INDEX IF NOT EXISTS idx_profile_views_profile_id ON profile_views(profile_id);

-- Create index on user_id for faster notification queries
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);

-- Create index on is_read for filtering unread notifications
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);

-- Verify that video fields are synced properly
DO $$
DECLARE
  sync_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO sync_count
  FROM profiles
  WHERE social->>'introduction_video' IS NOT NULL
  AND introduction_video IS NULL;
  
  IF sync_count > 0 THEN
    RAISE WARNING 'Found % profiles with unsynced video data', sync_count;
  ELSE
    RAISE NOTICE 'All video fields are properly synced';
  END IF;
END $$; 