-- Create profiles table
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  first_name text,
  last_name text,
  phone_number text,
  height text,
  location text,
  screen_age_min integer DEFAULT 0,
  screen_age_max integer DEFAULT 0,
  skills text[] DEFAULT ARRAY[]::text[],
  languages text[] DEFAULT ARRAY[]::text[],
  education text,
  introduction text,
  social jsonb DEFAULT '{}'::jsonb,
  is_profile_public boolean DEFAULT false,
  is_profile_complete boolean DEFAULT false,
  profile_image text,
  photos text[] DEFAULT ARRAY[]::text[],
  username text UNIQUE,
  date_of_birth text,
  introduction_video text,
  additional_videos jsonb DEFAULT '[]'::jsonb,
  whatsapp_link text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create notifications table
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users ON DELETE CASCADE,
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL CHECK (type IN ('info', 'success', 'warning', 'error')),
  read boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Public profiles are viewable by everyone." ON public.profiles;
DROP POLICY IF EXISTS "Users can view their own profile." ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile." ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile." ON public.profiles;

-- Create policies for profiles
CREATE POLICY "Public profiles are viewable by everyone." ON public.profiles
  FOR SELECT USING (is_profile_public);

CREATE POLICY "Users can view their own profile." ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile." ON public.profiles
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile." ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Create policies for notifications
CREATE POLICY "Users can view their own notifications." ON public.notifications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications." ON public.notifications
  FOR UPDATE USING (auth.uid() = user_id);

-- Allow anyone to insert notifications for profile views
CREATE POLICY "Allow anyone to insert profile view notifications." ON public.notifications
  FOR INSERT WITH CHECK (type = 'info' AND title = 'Profile View');

-- Create a function to handle new user creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (
    id,
    username,
    is_profile_complete,
    is_profile_public
  )
  VALUES (
    new.id,
    COALESCE(new.email, 'user_' || substr(new.id::text, 1, 8)),
    false,
    true
  );
  
  -- Create a welcome notification
  INSERT INTO public.notifications (user_id, title, message, type)
  VALUES (new.id, 'Welcome to Castiko!', 'Thank you for joining. Complete your profile to get started.', 'info');
  
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a trigger to automatically create a profile for new users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user(); 