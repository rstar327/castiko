-- Fix the notifications table metadata column to ensure proper JSONB support

-- First check if the notifications table exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'notifications'
  ) THEN
    RAISE NOTICE 'Notifications table does not exist, creating it...';
    
    -- Create the notifications table with proper columns
    CREATE TABLE public.notifications (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
      title text NOT NULL,
      message text NOT NULL,
      type text NOT NULL DEFAULT 'info',
      read boolean DEFAULT false,
      metadata jsonb DEFAULT '{}'::jsonb,
      created_at timestamp with time zone DEFAULT timezone('utc', now())
    );
    
    -- Create indexes for performance
    CREATE INDEX idx_notifications_user_id ON public.notifications(user_id);
    CREATE INDEX idx_notifications_read ON public.notifications(read);
    CREATE INDEX idx_notifications_created_at ON public.notifications(created_at DESC);
    
    RAISE NOTICE 'Notifications table created with proper metadata column';
  ELSE
    RAISE NOTICE 'Notifications table exists, checking metadata column...';
    
    -- Check if the metadata column exists
    IF NOT EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'notifications' 
      AND column_name = 'metadata'
    ) THEN
      RAISE NOTICE 'Adding metadata column...';
      
      -- Add the metadata column if it doesn't exist
      ALTER TABLE public.notifications ADD COLUMN metadata jsonb DEFAULT '{}'::jsonb;
      
      RAISE NOTICE 'Metadata column added';
    ELSE
      -- Check if the metadata column has the right type
      IF (
        SELECT data_type 
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'notifications' 
        AND column_name = 'metadata'
      ) != 'jsonb' THEN
        RAISE NOTICE 'Fixing metadata column type...';
        
        -- Try to convert any existing data to JSONB
        ALTER TABLE public.notifications 
        ALTER COLUMN metadata TYPE jsonb USING 
          CASE 
            WHEN metadata IS NULL THEN '{}'::jsonb
            WHEN metadata::text = '' THEN '{}'::jsonb
            ELSE metadata::jsonb
          END;
          
        RAISE NOTICE 'Metadata column type fixed';
      ELSE
        RAISE NOTICE 'Metadata column exists and has the correct type';
      END IF;
    END IF;
  END IF;
  
  -- Set default value for metadata column if needed
  ALTER TABLE public.notifications 
  ALTER COLUMN metadata SET DEFAULT '{}'::jsonb;
  
  -- Fix any NULL metadata values
  UPDATE public.notifications 
  SET metadata = '{}'::jsonb 
  WHERE metadata IS NULL;
  
  RAISE NOTICE 'Metadata column is now properly configured';
END
$$; 