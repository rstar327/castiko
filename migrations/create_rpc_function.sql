-- Create a stored procedure to run SQL (admin only)
CREATE OR REPLACE FUNCTION run_sql(query text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  EXECUTE query;
END;
$$;

-- Set permissions to restrict it to service_role
REVOKE ALL ON FUNCTION run_sql(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION run_sql(text) FROM AUTHENTICATED;
REVOKE ALL ON FUNCTION run_sql(text) FROM ANON;

COMMENT ON FUNCTION run_sql(text) IS 'Executes SQL commands. This function should only be callable with the service_role key.'; 