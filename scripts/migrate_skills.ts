/**
 * Migration Script to Import Legacy Skills to New Skills System
 * 
 * This script migrates skills from the old profiles.skills array format
 * to the new skills table and user_skills mapping.
 * 
 * Run with: npx ts-node scripts/migrate_skills.ts
 */

import { supabase } from '../src/integrations/supabase/client';
import { fetchAllSkills, Skill } from '../src/services/skills.service';

async function migrateSkills() {
  try {
    console.log('Starting skills migration...');
    
    // 1. Get all skills from the new skills table
    const allSkills = await fetchAllSkills();
    console.log(`Loaded ${allSkills.length} skills from the skills table`);
    
    // Create a map for efficient lookup
    const skillMap = new Map<string, Skill>();
    allSkills.forEach(skill => {
      skillMap.set(skill.skill_name.toLowerCase(), skill);
    });
    
    // 2. Get all profiles with skills
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, skills')
      .not('skills', 'is', null);
    
    if (profilesError) {
      throw new Error(`Error fetching profiles: ${profilesError.message}`);
    }
    
    console.log(`Found ${profiles.length} profiles with skills to migrate`);
    
    // 3. Process each profile's skills
    let totalMigratedProfiles = 0;
    let totalSkillsMapped = 0;
    
    for (const profile of profiles) {
      if (!profile.id || !Array.isArray(profile.skills) || profile.skills.length === 0) {
        continue;
      }
      
      // Extract the skills array from the profile
      const userSkills = profile.skills as string[];
      
      // Keep track of valid skill IDs to insert in the user_skills table
      const validSkillIds: string[] = [];
      const notFoundSkills: string[] = [];
      
      // Map each skill to its ID in the skills table
      for (const skillName of userSkills) {
        const lowerSkillName = skillName.toLowerCase().trim();
        const skill = skillMap.get(lowerSkillName);
        
        if (skill) {
          validSkillIds.push(skill.id);
        } else {
          // Try to find a partial match
          let found = false;
          for (const [name, skillObj] of skillMap.entries()) {
            // Check if the skill name includes the profile skill or vice versa
            if (name.includes(lowerSkillName) || lowerSkillName.includes(name)) {
              validSkillIds.push(skillObj.id);
              found = true;
              break;
            }
          }
          
          if (!found) {
            notFoundSkills.push(skillName);
          }
        }
      }
      
      if (validSkillIds.length > 0) {
        // First, delete any existing entries for this user
        const { error: deleteError } = await supabase
          .from('user_skills')
          .delete()
          .eq('user_id', profile.id);
        
        if (deleteError) {
          console.error(`Error deleting existing user skills for ${profile.id}: ${deleteError.message}`);
          continue;
        }
        
        // Insert new user_skills entries
        const userSkillsData = validSkillIds.map(skillId => ({
          user_id: profile.id,
          skill_id: skillId
        }));
        
        const { error: insertError } = await supabase
          .from('user_skills')
          .insert(userSkillsData);
        
        if (insertError) {
          console.error(`Error inserting user skills for ${profile.id}: ${insertError.message}`);
          continue;
        }
        
        totalMigratedProfiles++;
        totalSkillsMapped += validSkillIds.length;
        
        console.log(`Migrated ${validSkillIds.length} skills for user ${profile.id}`);
        
        if (notFoundSkills.length > 0) {
          console.log(`Could not map the following skills for user ${profile.id}: ${notFoundSkills.join(', ')}`);
        }
      }
    }
    
    console.log('\nMigration Summary:');
    console.log(`Total profiles processed: ${profiles.length}`);
    console.log(`Successfully migrated profiles: ${totalMigratedProfiles}`);
    console.log(`Total skill mappings created: ${totalSkillsMapped}`);
    
    console.log('\nMigration completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
  }
}

// Run the migration
migrateSkills();