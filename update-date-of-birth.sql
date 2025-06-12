-- Replace USER_ID with the actual user ID from Firebase Auth
-- Replace 'YYYY-MM-DD' with the actual date of birth
UPDATE profiles
SET 
  date_of_birth = 'YYYY-MM-DD',
  social = COALESCE(social, '{}'::jsonb) || jsonb_build_object('date_of_birth', 'YYYY-MM-DD'),
  updated_at = NOW()
WHERE id = 'USER_ID';

-- To get your user ID, run:
-- SELECT id FROM profiles WHERE email = 'your-email@example.com';

-- To check if the update worked:
-- SELECT id, date_of_birth, social->>'date_of_birth' AS social_dob FROM profiles WHERE id = 'USER_ID'; 