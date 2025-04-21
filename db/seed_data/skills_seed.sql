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

-- Seed data for skills table

-- Clear existing data if needed for clean re-seeding
-- TRUNCATE skills CASCADE;

-- Acting & Performance
INSERT INTO skills (category, skill_name) VALUES
('Acting & Performance', 'Acting (Film)'),
('Acting & Performance', 'Acting (TV / Web Series)'),
('Acting & Performance', 'Theatre Acting'),
('Acting & Performance', 'Improvisation'),
('Acting & Performance', 'Comedy Acting'),
('Acting & Performance', 'Voice Acting'),
('Acting & Performance', 'Dubbing Artist'),
('Acting & Performance', 'Character Voices'),
('Acting & Performance', 'Mimicry'),
('Acting & Performance', 'Hosting / Anchoring'),
('Acting & Performance', 'Emoting Without Dialogue'),
('Acting & Performance', 'Script Reading'),
('Acting & Performance', 'Cold Reading'),
('Acting & Performance', 'Method Acting'),
('Acting & Performance', 'Monologue Performance');

-- Dance
INSERT INTO skills (category, skill_name) VALUES
('Dance', 'Dance (General)'),
('Dance', 'Bollywood Dance'),
('Dance', 'Classical Dance'),
('Dance', 'Bharatanatyam'),
('Dance', 'Kathak'),
('Dance', 'Odissi'),
('Dance', 'Kuchipudi'),
('Dance', 'Mohiniyattam'),
('Dance', 'Manipuri'),
('Dance', 'Contemporary Dance'),
('Dance', 'Hip-Hop'),
('Dance', 'Freestyle'),
('Dance', 'Jazz'),
('Dance', 'Jazz Funk'),
('Dance', 'Bhangra'),
('Dance', 'Garba'),
('Dance', 'Dandiya'),
('Dance', 'Lavani'),
('Dance', 'Belly Dance'),
('Dance', 'Latin Dance'),
('Dance', 'Salsa'),
('Dance', 'Tango'),
('Dance', 'Folk Dance (General)'),
('Dance', 'Rajasthani Folk'),
('Dance', 'Assamese Bihu'),
('Dance', 'Manipuri Raas'),
('Dance', 'Ghoomar'),
('Dance', 'Kalbeliya');

-- Martial Arts & Combat
INSERT INTO skills (category, skill_name) VALUES
('Martial Arts & Combat', 'Martial Arts (General)'),
('Martial Arts & Combat', 'Karate'),
('Martial Arts & Combat', 'Taekwondo'),
('Martial Arts & Combat', 'Kung Fu'),
('Martial Arts & Combat', 'Judo'),
('Martial Arts & Combat', 'Kickboxing'),
('Martial Arts & Combat', 'Boxing'),
('Martial Arts & Combat', 'Kalaripayattu'),
('Martial Arts & Combat', 'Silambam'),
('Martial Arts & Combat', 'Wrestling'),
('Martial Arts & Combat', 'Brazilian Jiu-Jitsu'),
('Martial Arts & Combat', 'Muay Thai'),
('Martial Arts & Combat', 'Mixed Martial Arts (MMA)'),
('Martial Arts & Combat', 'Stage Combat'),
('Martial Arts & Combat', 'Sword Fighting'),
('Martial Arts & Combat', 'Stick Fighting'),
('Martial Arts & Combat', 'Archery'),
('Martial Arts & Combat', 'Firearms Training'),
('Martial Arts & Combat', 'Stunt Performance'),
('Martial Arts & Combat', 'Falls & Fight Choreography');

-- Movement & Sports
INSERT INTO skills (category, skill_name) VALUES
('Movement & Sports', 'Yoga'),
('Movement & Sports', 'Pilates'),
('Movement & Sports', 'Gymnastics'),
('Movement & Sports', 'Acrobatics'),
('Movement & Sports', 'Parkour'),
('Movement & Sports', 'Horse Riding'),
('Movement & Sports', 'Bike Riding'),
('Movement & Sports', 'Car Driving'),
('Movement & Sports', 'Swimming'),
('Movement & Sports', 'Skating'),
('Movement & Sports', 'Rollerblading'),
('Movement & Sports', 'Cycling'),
('Movement & Sports', 'Climbing'),
('Movement & Sports', 'Running'),
('Movement & Sports', 'Dance-based Fitness');

-- Music & Vocals
INSERT INTO skills (category, skill_name) VALUES
('Music & Vocals', 'Singing (General)'),
('Music & Vocals', 'Playback Singing'),
('Music & Vocals', 'Indian Classical Singing'),
('Music & Vocals', 'Western Singing'),
('Music & Vocals', 'Rap'),
('Music & Vocals', 'Beatboxing'),
('Music & Vocals', 'Humming'),
('Music & Vocals', 'Guitar'),
('Music & Vocals', 'Tabla'),
('Music & Vocals', 'Piano / Keyboard'),
('Music & Vocals', 'Drums'),
('Music & Vocals', 'Flute'),
('Music & Vocals', 'Violin'),
('Music & Vocals', 'Harmonium'),
('Music & Vocals', 'Ukulele');

-- Modeling & Commercial
INSERT INTO skills (category, skill_name) VALUES
('Modeling & Commercial', 'Modeling (General)'),
('Modeling & Commercial', 'Ramp Walk'),
('Modeling & Commercial', 'Fashion Posing'),
('Modeling & Commercial', 'Print Modeling'),
('Modeling & Commercial', 'TVC Performance'),
('Modeling & Commercial', 'Product Demo Acting'),
('Modeling & Commercial', 'Lifestyle Shoot Experience'),
('Modeling & Commercial', 'Hair Modeling'),
('Modeling & Commercial', 'Hand Modeling'),
('Modeling & Commercial', 'Foot Modeling'),
('Modeling & Commercial', 'Expression Modeling');

-- Special Skills
INSERT INTO skills (category, skill_name) VALUES
('Special Skills', 'Crying on Cue'),
('Special Skills', 'Quick Memorization'),
('Special Skills', 'Public Speaking'),
('Special Skills', 'Teleprompter Reading'),
('Special Skills', 'Green Screen Acting'),
('Special Skills', 'Social Media Content Creation'),
('Special Skills', 'Makeup Artistry (Self)'),
('Special Skills', 'Costume Styling'),
('Special Skills', 'Choreography'),
('Special Skills', 'Direction'),
('Special Skills', 'Assistant Direction'),
('Special Skills', 'Scriptwriting'),
('Special Skills', 'Dialogue Writing'); 