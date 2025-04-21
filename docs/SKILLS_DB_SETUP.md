# Skills Database Setup Guide

This guide will help you set up the skills database tables and seed the initial data for the skills selection system.

## Error "relation 'public.skills' does not exist"

If you're seeing this error, it means the skills table hasn't been created in your Supabase database yet. Follow the steps below to create the necessary tables and seed the data.

## Setup Options

### Option 1: Using the Supabase SQL Editor (Recommended)

1. Log in to your [Supabase Dashboard](https://app.supabase.com)
2. Go to your project
3. Navigate to the SQL Editor
4. Create a new query
5. Copy and paste the contents of `db/migrations/create_skills_tables.sql` into the editor
6. Run the query to create the tables and security policies
7. Create another query
8. Copy and paste the contents of `db/seed_data/skills_seed.sql` into the editor
9. Run the query to insert all the skill data

### Option 2: Using the Setup Script

We've provided a shell script that can execute the SQL files through the Supabase API:

1. Make sure you have the Supabase URL and anonymous key:
   ```bash
   export SUPABASE_URL="https://your-project-id.supabase.co"
   export SUPABASE_ANON_KEY="your-anon-key"
   ```

2. Make the script executable:
   ```bash
   chmod +x scripts/setup-skills-db.sh
   ```

3. Run the script:
   ```bash
   ./scripts/setup-skills-db.sh
   ```

### Option 3: Manual API Call

You can also execute the SQL directly via the Supabase API:

```bash
curl -X POST \
  -H "apikey: YOUR_ANON_KEY" \
  -H "Authorization: Bearer YOUR_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{"query": "CREATE TABLE IF NOT EXISTS skills..."}' \
  "https://YOUR_PROJECT_ID.supabase.co/rest/v1/rpc/exec_sql"
```

## Verifying Setup

To verify the setup worked correctly:

1. Go to the Supabase Dashboard
2. Navigate to "Table Editor"
3. You should see the `skills` and `user_skills` tables
4. Open the `skills` table and confirm that all the skills have been inserted
5. The skills should be organized by categories like "Acting & Performance", "Dance", etc.

## Troubleshooting

### Table Already Exists Error

If you see an error about the table already existing, you can either:
- Skip table creation and just run the seed data SQL
- Or drop the existing tables first:
  ```sql
  DROP TABLE IF EXISTS user_skills;
  DROP TABLE IF EXISTS skills;
  ```

### Permission Issues

Make sure your Supabase service role has permission to create tables and insert data. The migrations should be run with appropriate privileges.

### RLS Policies

The setup includes Row Level Security (RLS) policies that control who can:
- View skills (everyone)
- View user skills (only the user and public profiles)
- Add/update user skills (only the user)

If you're having permission issues, check that these policies are set up correctly.

## Using the Skills System

Once set up, the skills selection component will be able to:
1. Fetch the skills database
2. Group skills by category
3. Allow users to search and select skills
4. Save selected skills to the user_skills table

The system has a fallback mechanism that will still work even if the database setup isn't complete, but with limited functionality.

## Migrating Existing Skills

If you have existing users with skills stored in the old format (array in profiles table), run the migration script:

```bash
npx ts-node scripts/migrate_skills.ts
```

This will:
1. Fetch existing skills from the profile
2. Map them to the new skill IDs
3. Create entries in the user_skills table 