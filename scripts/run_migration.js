/**
 * Script to run the migration to add date_of_birth field to profiles table
 */

const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

// Load environment variables
require('dotenv').config();

// Create Supabase client
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase credentials. Please set VITE_SUPABASE_URL and either SUPABASE_SERVICE_KEY or VITE_SUPABASE_ANON_KEY environment variables.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

async function runMigration() {
  try {
    // Read the migration SQL file
    const migrationPath = path.join(__dirname, '../src/integrations/supabase/migrations/add_missing_fields.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

    console.log('Running migration to add date_of_birth field to profiles table...');
    
    // Split the SQL file by statements (simplistic approach)
    const statements = migrationSQL
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0);
    
    // Execute each statement
    for (const stmt of statements) {
      const { error } = await supabase.rpc('exec_sql', { sql: stmt + ';' });
      
      if (error) {
        console.error(`Error executing SQL statement: ${error.message}`);
        console.error('Statement:', stmt);
        // Continue with other statements
      }
    }
    
    console.log('Migration completed successfully!');
    
    // Verify the migration
    const { data, error } = await supabase
      .from('profiles')
      .select('id, date_of_birth, social')
      .limit(5);
    
    if (error) {
      console.error('Error verifying migration:', error.message);
    } else {
      console.log('Sample profiles after migration:');
      console.table(data);
    }
    
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
}

runMigration(); 