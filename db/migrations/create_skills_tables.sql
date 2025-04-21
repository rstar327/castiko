-- Migration: Create Skills Tables

-- Create the skills table to store predefined skills with categories
CREATE TABLE IF NOT EXISTS skills (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category VARCHAR(255) NOT NULL,
  skill_name VARCHAR(255) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(category, skill_name)
);

-- Create the user_skills table to map users to their selected skills
CREATE TABLE IF NOT EXISTS user_skills (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, skill_id)
);

-- Create indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_skills_category ON skills(category);
CREATE INDEX IF NOT EXISTS idx_user_skills_user_id ON user_skills(user_id);
CREATE INDEX IF NOT EXISTS idx_user_skills_skill_id ON user_skills(skill_id);

-- Add RLS policies for security
ALTER TABLE skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_skills ENABLE ROW LEVEL SECURITY;

-- Skills table policies
CREATE POLICY skills_select_policy ON skills
  FOR SELECT USING (true); -- Anyone can view skills

-- User skills policies
CREATE POLICY user_skills_select_policy ON user_skills
  FOR SELECT USING (auth.uid() = user_id OR EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = user_id AND is_profile_public = true
  ));

CREATE POLICY user_skills_insert_policy ON user_skills
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY user_skills_delete_policy ON user_skills
  FOR DELETE USING (auth.uid() = user_id); 