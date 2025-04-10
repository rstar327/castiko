-- Create a view to help debug profile issues

CREATE OR REPLACE VIEW profile_debug_view AS
SELECT 
  id, 
  first_name, 
  last_name,
  profile_image,
  array_length(photos, 1) as photo_count,
  photos,
  array_length(skills, 1) as skill_count,
  skills, 
  array_length(languages, 1) as language_count,
  languages,
  whatsapp_link,
  social->>'date_of_birth' as date_of_birth,
  social->>'introduction_video' as introduction_video,
  jsonb_array_length(COALESCE(social->'additional_videos', '[]'::jsonb)) as additional_videos_count,
  social->'additional_videos' as additional_videos,
  updated_at
FROM 
  public.profiles; 