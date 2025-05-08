-- Enable Realtime for notifications table
BEGIN;
  -- Remove the supabase_realtime publication if it exists
  DROP PUBLICATION IF EXISTS supabase_realtime;
  
  -- Re-create the supabase_realtime publication with no tables
  CREATE PUBLICATION supabase_realtime;
COMMIT;

-- Add the notifications table to the publication
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;

-- Add the profile_views table to the publication
ALTER PUBLICATION supabase_realtime ADD TABLE profile_views;

-- Log that the changes were made
DO $$
BEGIN
  RAISE NOTICE 'Enabled Realtime for notifications and profile_views tables';
END $$; 