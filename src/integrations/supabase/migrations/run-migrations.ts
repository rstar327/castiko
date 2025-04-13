import fs from 'fs';
import path from 'path';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Initialize Supabase client with service role key for admin privileges
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase URL or service role key in environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

async function runMigration(client: SupabaseClient, sqlContent: string, fileName: string): Promise<void> {
  console.log(`Running migration: ${fileName}`);
  
  try {
    // Execute the SQL content
    const { error } = await client.rpc('exec_sql', { sql_query: sqlContent });
    
    if (error) {
      console.error(`Error running migration ${fileName}:`, error);
      throw error;
    }
    
    console.log(`Successfully ran migration: ${fileName}`);
  } catch (err) {
    console.error(`Failed to execute migration ${fileName}:`, err);
    throw err;
  }
}

async function runMigrations(): Promise<void> {
  const migrationsDir = __dirname;
  
  try {
    // Get all SQL files from the migrations directory
    const files = fs.readdirSync(migrationsDir)
      .filter(file => file.endsWith('.sql'))
      .sort(); // Sort to ensure migrations run in order
    
    console.log(`Found ${files.length} migration files`);
    
    // Run each migration file
    for (const file of files) {
      const filePath = path.join(migrationsDir, file);
      const sqlContent = fs.readFileSync(filePath, 'utf8');
      
      await runMigration(supabase, sqlContent, file);
    }
    
    console.log('All migrations completed successfully');
  } catch (err) {
    console.error('Migration process failed:', err);
    process.exit(1);
  }
}

// Run migrations if this file is executed directly
if (require.main === module) {
  runMigrations()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

export { runMigrations }; 