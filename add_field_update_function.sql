-- Create a stored function to update any profile field
CREATE OR REPLACE FUNCTION update_profile_field(
    p_id UUID,
    p_field TEXT,
    p_value TEXT
) RETURNS BOOLEAN AS $$
DECLARE
    sql_statement TEXT;
BEGIN
    -- Dynamic SQL to update the specified field
    sql_statement := format('UPDATE profiles SET %I = $1, updated_at = NOW() WHERE id = $2', p_field);
    
    -- Execute the dynamic SQL
    EXECUTE sql_statement USING p_value, p_id;
    
    -- Return true if the update was successful
    RETURN FOUND;
EXCEPTION
    WHEN OTHERS THEN
        -- Log the error
        RAISE NOTICE 'Error updating profile field %: %', p_field, SQLERRM;
        RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER; 