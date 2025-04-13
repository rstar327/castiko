import { runMigrations } from './run-migrations';

/**
 * Script to run the additional_media migration
 */
async function runAdditionalMediaMigration() {
  try {
    console.log('Starting migration to add additional_media field to profiles table...');
    await runMigrations();
    console.log('Migration completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

// Run the migration if this file is executed directly
if (require.main === module) {
  runAdditionalMediaMigration()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

export { runAdditionalMediaMigration }; 