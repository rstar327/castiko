-- Create a stored function to update profile social data
CREATE OR REPLACE FUNCTION update_profile_social(
    p_id UUID,
    p_social JSONB
) RETURNS BOOLEAN AS $$
BEGIN
    -- Update the social data for the specified profile
    UPDATE profiles 
    SET 
        social = p_social,
        updated_at = NOW()
    WHERE id = p_id;
    
    -- Return true if the update was successful
    RETURN FOUND;
EXCEPTION
    WHEN OTHERS THEN
        -- Log the error
        RAISE NOTICE 'Error updating profile social data: %', SQLERRM;
        RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER; 