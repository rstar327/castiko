-- Fix column name discrepancies in the notifications table
-- The error suggests there might be column name differences
-- This script will check for the common case of 'read' vs 'is_read'

DO $$
DECLARE
  has_read_column boolean;
  has_is_read_column boolean;
BEGIN
  -- Check if 'read' column exists
  SELECT EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'notifications' 
    AND column_name = 'read'
  ) INTO has_read_column;
  
  -- Check if 'is_read' column exists
  SELECT EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'notifications' 
    AND column_name = 'is_read'
  ) INTO has_is_read_column;
  
  RAISE NOTICE 'Columns check: read = %, is_read = %', has_read_column, has_is_read_column;
  
  -- Standardize column name:
  -- If both exist, do nothing (but log it)
  -- If only is_read exists, add read
  -- If only read exists, add is_read
  -- If neither exists, add read
  
  IF has_read_column AND has_is_read_column THEN
    RAISE NOTICE 'Both column names exist - keeping both';
  ELSIF has_is_read_column AND NOT has_read_column THEN
    -- Add 'read' column that mirrors 'is_read'
    ALTER TABLE public.notifications ADD COLUMN read boolean DEFAULT false;
    
    -- Add trigger to keep them in sync
    CREATE OR REPLACE FUNCTION sync_read_columns()
    RETURNS TRIGGER AS $$
    BEGIN
      IF TG_OP = 'UPDATE' THEN
        IF NEW.is_read IS DISTINCT FROM OLD.is_read THEN
          NEW.read = NEW.is_read;
        ELSIF NEW.read IS DISTINCT FROM OLD.read THEN
          NEW.is_read = NEW.read;
        END IF;
      END IF;
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
    
    CREATE TRIGGER sync_notification_read_status
    BEFORE UPDATE ON public.notifications
    FOR EACH ROW EXECUTE FUNCTION sync_read_columns();
    
    RAISE NOTICE 'Added read column and sync trigger';
  ELSIF has_read_column AND NOT has_is_read_column THEN
    -- Add 'is_read' column that mirrors 'read'
    ALTER TABLE public.notifications ADD COLUMN is_read boolean DEFAULT false;
    
    -- Add trigger to keep them in sync
    CREATE OR REPLACE FUNCTION sync_read_columns()
    RETURNS TRIGGER AS $$
    BEGIN
      IF TG_OP = 'UPDATE' THEN
        IF NEW.is_read IS DISTINCT FROM OLD.is_read THEN
          NEW.read = NEW.is_read;
        ELSIF NEW.read IS DISTINCT FROM OLD.read THEN
          NEW.is_read = NEW.read;
        END IF;
      END IF;
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
    
    CREATE TRIGGER sync_notification_read_status
    BEFORE UPDATE ON public.notifications
    FOR EACH ROW EXECUTE FUNCTION sync_read_columns();
    
    RAISE NOTICE 'Added is_read column and sync trigger';
  ELSE
    -- Neither column exists - create the standard 'read' column
    ALTER TABLE public.notifications ADD COLUMN read boolean DEFAULT false;
    RAISE NOTICE 'Added read column';
  END IF;
  
  -- Print table schema for verification
  RAISE NOTICE 'Updated notifications table schema:';
END $$; 