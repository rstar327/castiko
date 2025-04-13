/**
 * Script to fix date_of_birth inconsistencies in profiles table
 * 
 * This script:
 * 1. Checks for profiles where date_of_birth is null but exists in social.date_of_birth
 * 2. Checks for profiles where social.date_of_birth is null but date_of_birth exists
 * 3. Syncs both fields to ensure consistency
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Create Supabase client
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase credentials. Please set VITE_SUPABASE_URL and either SUPABASE_SERVICE_KEY or VITE_SUPABASE_ANON_KEY environment variables.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function fixDateOfBirthField() {
  console.log('Starting fix for date_of_birth inconsistencies...');
  
  try {
    // Fetch all profiles
    const { data: profiles, error } = await supabase
      .from('profiles')
      .select('id, date_of_birth, social');
    
    if (error) {
      console.error('Error fetching profiles:', error.message);
      return;
    }
    
    console.log(`Found ${profiles.length} profiles to check`);
    
    let fixCount = 0;
    let errorCount = 0;
    
    // Process each profile
    for (const profile of profiles) {
      try {
        const socialData = profile.social || {};
        const directDob = profile.date_of_birth;
        const socialDob = typeof socialData === 'object' ? socialData.date_of_birth : null;
        
        // Skip if both are null or already in sync
        if ((!directDob && !socialDob) || (directDob === socialDob)) {
          continue;
        }
        
        // Determine which value to use (prioritize direct field)
        const dobToUse = directDob || socialDob;
        
        // Create updated social object
        const updatedSocial = {
          ...socialData,
          date_of_birth: dobToUse
        };
        
        // Update both fields to ensure consistency
        const { error: updateError } = await supabase
          .from('profiles')
          .update({
            date_of_birth: dobToUse,
            social: updatedSocial
          })
          .eq('id', profile.id);
        
        if (updateError) {
          console.error(`Error updating profile ${profile.id}:`, updateError.message);
          errorCount++;
        } else {
          console.log(`Fixed profile ${profile.id}: set date_of_birth to "${dobToUse}"`);
          fixCount++;
        }
      } catch (err) {
        console.error(`Error processing profile ${profile.id}:`, err.message);
        errorCount++;
      }
    }
    
    console.log(`
Fix completed:
- ${fixCount} profiles updated successfully
- ${errorCount} errors encountered
    `);
    
  } catch (err) {
    console.error('Error running fix script:', err);
  }
}

fixDateOfBirthField(); 