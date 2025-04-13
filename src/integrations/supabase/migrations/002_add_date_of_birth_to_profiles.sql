-- Add date_of_birth column to profiles table if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND column_name = 'date_of_birth'
    ) THEN
        ALTER TABLE profiles ADD COLUMN date_of_birth DATE;
        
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
    END IF;
END
$$; 