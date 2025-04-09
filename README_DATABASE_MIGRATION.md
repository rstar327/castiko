# Database Migration Guide

This guide explains how to apply the database migrations to fix the profile update issues.

## Problem

Currently, the application is encountering errors when updating profile data:

1. "Could not find the 'height' column of 'profiles' in the schema cache"
2. "Could not find the 'location' column of 'profiles' in the schema cache"
3. "Could not find the 'social' column of 'profiles' in the schema cache"

These errors occur because some required columns are missing from the database schema or there are schema cache issues.

## Solution

We've created SQL scripts to:

1. Add all required columns to the `profiles` table
2. Create database functions to handle updates when schema cache issues occur
3. Updated the TypeScript code to use these functions as fallbacks

## How to Apply the Database Changes

You can apply these changes in one of two ways:

### Option 1: Using the Supabase Dashboard

1. Log in to your Supabase dashboard
2. Navigate to the "SQL Editor" section
3. Create a new query
4. Copy and paste the contents of `add_missing_columns.sql` into the query editor
5. Run the query
6. Create another new query
7. Copy and paste the contents of `add_stored_function.sql` into the query editor
8. Run the query
9. Create another new query
10. Copy and paste the contents of `add_field_update_function.sql` into the query editor
11. Run the query

### Option 2: Using the Supabase CLI

If you have the Supabase CLI installed:

```bash
# Navigate to the project directory
cd your-project-directory

# Run the SQL scripts
supabase db execute --file add_missing_columns.sql
supabase db execute --file add_stored_function.sql
supabase db execute --file add_field_update_function.sql
```

## Verifying the Changes

After applying the changes, you should:

1. Verify that all the columns exist in the `profiles` table:
   - `height` (TEXT)
   - `location` (TEXT)
   - `social` (JSONB)
   - And all other required columns

2. Verify that the database functions exist:
   - `update_profile_social(p_id UUID, p_social JSONB)`
   - `update_profile_field(p_id UUID, p_field TEXT, p_value TEXT)`

3. Deploy the updated TypeScript code that uses these functions

## Troubleshooting

If you encounter errors when running the SQL scripts:

1. Make sure you have the necessary permissions to modify the database schema
2. Check if any of the columns or functions already exist
3. Look for syntax errors in the SQL scripts
4. If using the Supabase CLI, ensure you're connecting to the correct database

If you encounter errors after applying the changes:

1. Check the browser console for error messages
2. Verify that the TypeScript code is correctly calling the database functions
3. Make sure the database functions are returning the expected values

## Support

If you need further assistance, please contact the application maintainer. 