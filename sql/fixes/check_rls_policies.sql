-- Create a function to check RLS policies for a given table
CREATE OR REPLACE FUNCTION check_rls_policies(table_name text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result jsonb;
  policy_count int;
  policies jsonb;
BEGIN
  -- Check if the table exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public'
    AND table_name = check_rls_policies.table_name
  ) THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Table does not exist',
      'table_name', check_rls_policies.table_name
    );
  END IF;
  
  -- Check if RLS is enabled
  SELECT COUNT(*) INTO policy_count
  FROM pg_policies
  WHERE schemaname = 'public'
  AND tablename = check_rls_policies.table_name;
  
  -- Get the policies as JSON
  SELECT jsonb_agg(jsonb_build_object(
    'policy_name', policyname,
    'roles', roles,
    'cmd', cmd,
    'qual', qual,
    'with_check', with_check
  )) INTO policies
  FROM pg_policies
  WHERE schemaname = 'public'
  AND tablename = check_rls_policies.table_name;
  
  -- Build the result
  result := jsonb_build_object(
    'success', true,
    'table_name', check_rls_policies.table_name,
    'rls_enabled', policy_count > 0,
    'policy_count', policy_count,
    'policies', COALESCE(policies, '[]'::jsonb)
  );
  
  RETURN result;
END;
$$; 