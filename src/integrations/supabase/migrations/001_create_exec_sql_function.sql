-- Create a function to allow running dynamic SQL statements
-- This function will be used by our migration script to execute SQL migrations
CREATE OR REPLACE FUNCTION exec_sql(sql_query TEXT) 
RETURNS VOID 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  EXECUTE sql_query;
END;
$$;

-- Grant execution privileges to authenticated users
-- Note: In production, you might want to restrict this to specific roles
ALTER FUNCTION exec_sql(TEXT) SECURITY DEFINER;
REVOKE ALL ON FUNCTION exec_sql(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION exec_sql(TEXT) TO service_role; 