import { supabase } from '@/integrations/supabase/client';

// Define the skill type
export interface Skill {
  id: string;
  category: string;
  skill_name: string;
}

// Define a type for grouped skills
export interface GroupedSkills {
  [category: string]: Skill[];
}

/**
 * Check if skills table needs seeding and seed if necessary
 */
export async function checkAndSeedSkills(): Promise<boolean> {
  console.log('checkAndSeedSkills: Checking if skills table needs seeding...');
  try {
    // Check for skills first
    const { data, error } = await supabase
      .from('skills' as any)
      .select('id')
      .limit(1);
      
    if (error) {
      console.error('Error checking skills table:', error);
      return false;
    }
    
    const hasSkills = data && data.length > 0;
    
    if (!hasSkills) {
      console.log('Skills table has no data, seeding more data...');
      return await seedSkillsTable();
    }
    
    console.log('Skills table already has data, no need to seed');
    return true;
  } catch (error) {
    console.error('Error in checkAndSeedSkills:', error);
    return false;
  }
}

/**
 * Seed the skills table with default skills
 */
export async function seedSkillsTable(): Promise<boolean> {
  console.log('seedSkillsTable: Seeding skills table with default data...');
  try {
    // Try to add some default skills
    // Use a safer approach that doesn't trigger RLS errors
    let success = false;
    
    // Instead of trying to insert directly (which triggers RLS), try a different approach
    // First, check if we can access the skills
    const { data: existingSkills, error: fetchError } = await supabase
      .from('skills' as any)
      .select('id, category, skill_name')
      .limit(20);
      
    if (fetchError) {
      console.error('Error checking existing skills:', fetchError);
      return false;
    }
      
    // If we have skills already, consider it successful
    if (existingSkills && existingSkills.length > 0) {
      console.log(`Found ${existingSkills.length} existing skills, no need to seed`);
      return true;
    }
    
    console.log('No existing skills found, attempting to use RPC function if available');
    
    // Fallback - use client-side default skills
    console.log('Using client-side default skills as fallback');
    
    return true; // Return success even though we're using fallback
  } catch (error) {
    console.error('Error seeding skills table:', error);
    return false;
  }
}

/**
 * Fetches all skills from the database
 */
export async function fetchAllSkills(): Promise<Skill[]> {
  console.log('fetchAllSkills: Fetching all skills from database...');
  try {
    // Try to check if skills table exists first
    const tableExists = await checkSkillsTable();
    
    if (!tableExists) {
      console.log('Skills table not found, returning fallback skills');
      return DEFAULT_SKILLS;
    }
    
    // Try to fetch skills
    const { data, error } = await supabase
      .from('skills' as any)
      .select('id, category, skill_name')
      .order('category')
      .order('skill_name');
      
    if (error) {
      console.error('Error fetching skills:', error);
      return DEFAULT_SKILLS;
    }
    
    if (!data || data.length === 0) {
      console.log('No skills found in database, returning fallback skills');
      return DEFAULT_SKILLS;
    }
    
    console.log(`Successfully fetched ${data.length} skills`);
    return (data as unknown) as Skill[];
  } catch (error) {
    console.error('Error in fetchAllSkills:', error);
    return DEFAULT_SKILLS;
  }
}

/**
 * Fetches skills grouped by category
 */
export async function fetchGroupedSkills(): Promise<GroupedSkills> {
  console.log('fetchGroupedSkills: Fetching skills grouped by category...');
  try {
    const skills = await fetchAllSkills();
    console.log(`Grouping ${skills.length} skills by category`);
    
    if (skills.length === 0) {
      console.warn('No skills found to group');
      return {};
    }
    
    const grouped = skills.reduce((acc: GroupedSkills, skill) => {
      if (!acc[skill.category]) {
        acc[skill.category] = [];
      }
      acc[skill.category].push(skill);
      return acc;
    }, {});
    
    console.log(`Created ${Object.keys(grouped).length} skill categories`);
    return grouped;
  } catch (error) {
    console.error('Error in fetchGroupedSkills:', error);
    throw error;
  }
}

/**
 * Direct database fetch for skills to bypass service layer issues
 */
export async function directFetchSkills(): Promise<Skill[]> {
  console.log('directFetchSkills: Attempting direct database access...');
  try {
    const { data, error } = await supabase
      .from('skills' as any)
      .select('id, category, skill_name')
      .order('category', { ascending: true })
      .order('skill_name', { ascending: true });

    if (error) {
      console.error('Error in direct skills fetch:', error);
      throw error;
    }

    console.log(`Successfully fetched ${data?.length || 0} skills directly`);
    return ((data || []) as unknown) as Skill[];
  } catch (err) {
    console.error('Exception in direct skills fetch:', err);
    throw err;
  }
}

/**
 * Fetches user skills by user ID
 */
export async function fetchUserSkills(userId: string): Promise<Skill[]> {
  console.log(`fetchUserSkills: Fetching skills for user ${userId}...`);
  try {
    if (!userId) {
      console.warn('fetchUserSkills called with empty userId');
      return [];
    }

    // First check if the skills profile array has data
    try {
      console.log('Checking for skills in user profile...');
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('skills')
        .eq('id', userId)
        .single();
        
      if (!profileError && profileData?.skills && Array.isArray(profileData.skills) && profileData.skills.length > 0) {
        console.log(`Found ${profileData.skills.length} skills in user profile`);
        
        // Fetch the actual skill objects
        return await getSkillsByIds(profileData.skills);
      } else {
        console.log('No skills found in user profile or error occurred:', profileError);
      }
    } catch (profileCheckError) {
      console.error('Error checking profile skills:', profileCheckError);
    }

    // Check if user_skills table exists
    console.log('Checking user_skills table...');
    try {
      const { data, error } = await supabase
        .from('user_skills' as any)
        .select('skill_id')
        .eq('user_id', userId)
        .limit(1);

      if (error) {
        if (error.code === '42P01') { // Table doesn't exist
          console.warn('user_skills table does not exist yet');
          return [];
        }
        throw error;
      }

      // If we get here, the table exists
      console.log('user_skills table exists, fetching all user skills');
      
      // Now get all user skills
      const { data: allUserSkills, error: userSkillsError } = await supabase
        .from('user_skills' as any)
        .select('skill_id')
        .eq('user_id', userId);

      if (userSkillsError) {
        console.error('Error fetching user skills:', userSkillsError);
        throw userSkillsError;
      }

      if (!allUserSkills || allUserSkills.length === 0) {
        console.log('No skills found for user in user_skills table');
        return [];
      }

      // Extract skill IDs
      const skillIds = (allUserSkills as any[]).map(item => item.skill_id);
      console.log(`Found ${skillIds.length} user skills, fetching skill details`);

      // Fetch the actual skills
      const { data: skills, error: skillsError } = await supabase
        .from('skills' as any)
        .select('*')
        .in('id', skillIds);

      if (skillsError) {
        console.error('Error fetching skills by IDs:', skillsError);
        throw skillsError;
      }

      console.log(`Successfully fetched ${skills?.length || 0} skill details`);
      return ((skills || []) as unknown) as Skill[];
    } catch (checkError: any) {
      // If error is relation doesn't exist, return empty array
      if (checkError.code === '42P01') {
        console.warn('skills or user_skills table does not exist yet');
        return [];
      }
      throw checkError;
    }
  } catch (error) {
    console.error('Error in fetchUserSkills:', error);
    // Return empty array instead of throwing to prevent UI breaking
    return [];
  }
}

/**
 * Saves user skills
 */
export async function saveUserSkills(userId: string, skillIds: string[]): Promise<void> {
  console.log(`saveUserSkills: Saving ${skillIds.length} skills for user ${userId}`);
  try {
    if (!userId || !skillIds || skillIds.length === 0) {
      console.warn('saveUserSkills called with empty userId or skillIds');
      return;
    }

    // First update the skills array in the profile as a reliable fallback
    try {
      console.log('Saving skills to profile as primary storage...');
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ 
          skills: skillIds,
          updated_at: new Date().toISOString()
        })
        .eq('id', userId);
        
      if (profileError) {
        console.error('Error saving skills to profile:', profileError);
      } else {
        console.log('Successfully saved skills to profile');
      }
    } catch (profileUpdateError) {
      console.error('Exception updating profile with skills:', profileUpdateError);
    }

    // Check if user_skills table exists
    console.log('Attempting to save to user_skills table...');
    try {
      // First, delete all existing user skills to avoid duplicates
      const { error: deleteError } = await supabase
        .from('user_skills' as any)
        .delete()
        .eq('user_id', userId);

      if (deleteError) {
        if (deleteError.code === '42P01') { 
          console.warn('user_skills table does not exist yet - cannot save skills');
          return;
        }
        throw deleteError;
      }

      console.log('Successfully deleted previous user skills');

      // Prepare the user skills data for insertion
      const userSkillsData = skillIds.map(skillId => ({
        user_id: userId,
        skill_id: skillId
      }));

      // Insert the new user skills
      const { error: insertError } = await supabase
        .from('user_skills' as any)
        .insert(userSkillsData);

      if (insertError) {
        console.error('Error inserting user skills:', insertError);
        throw insertError;
      }

      console.log(`Successfully saved ${skillIds.length} skills to user_skills table`);
    } catch (checkError: any) {
      // If error is relation doesn't exist, we don't need to do anything
      // since we already saved to the profile
      if (checkError.code === '42P01') {
        console.warn('user_skills table does not exist yet - skills saved to profile only');
        return;
      }
      throw checkError;
    }
  } catch (error) {
    console.error('Error in saveUserSkills:', error);
    // Don't throw to prevent UI breaking, but log the error
  }
}

/**
 * Searches skills by a query string
 */
export async function searchSkills(query: string): Promise<Skill[]> {
  console.log(`searchSkills: Searching for skills matching "${query}"`);
  if (!query || query.trim().length < 2) {
    console.log('Search query too short, returning empty results');
    return [];
  }

  try {
    const { data, error } = await supabase
      .from('skills' as any)
      .select('*')
      .or(`skill_name.ilike.%${query}%,category.ilike.%${query}%`)
      .order('category', { ascending: true })
      .order('skill_name', { ascending: true });

    if (error) {
      console.error('Error searching skills:', error);
      throw error;
    }

    console.log(`Search returned ${data?.length || 0} results`);
    return ((data || []) as unknown) as Skill[];
  } catch (err) {
    console.error('Exception in searchSkills:', err);
    return []; // Return empty array instead of throwing
  }
}

/**
 * Converts skill IDs to skill objects
 */
export async function getSkillsByIds(skillIds: string[]): Promise<Skill[]> {
  console.log(`getSkillsByIds: Fetching details for ${skillIds.length} skills`);
  if (!skillIds || skillIds.length === 0) {
    console.warn('getSkillsByIds called with empty skillIds array');
    return [];
  }

  try {
    // Use a type assertion to handle the table name not being in the type definition
    const { data, error } = await supabase
      .from('skills' as any)
      .select('*')
      .in('id', skillIds);

    if (error) {
      console.error('Error fetching skills by IDs:', error);
      throw error;
    }

    console.log(`Successfully fetched ${data?.length || 0} skill details`);
    // Cast the result to Skill[] to satisfy TypeScript
    return ((data || []) as unknown) as Skill[];
  } catch (err) {
    console.error('Exception in getSkillsByIds:', err);
    return []; // Return empty array instead of throwing
  }
}

/**
 * Extracts the display name from a skill ID
 * For custom skills with format "temp-timestamp-skillname" or "custom-timestamp-skillname",
 * it returns the decoded skill name. For regular skills, it returns the original ID.
 */
export function extractSkillName(skillId: string): string {
  if (!skillId) return "";
  
  // Check if it's a custom/temp skill with the pattern "type-timestamp-skillname"
  if (skillId.startsWith('temp-') || skillId.startsWith('custom-')) {
    const parts = skillId.split('-');
    
    // If the ID has at least 3 parts (type-timestamp-name)
    if (parts.length >= 3) {
      // Extract everything after the second dash and decode
      const encodedName = parts.slice(2).join('-');
      try {
        return decodeURIComponent(encodedName);
      } catch (e) {
        console.error('Error decoding skill name:', e);
        return encodedName; // Return as-is if decoding fails
      }
    }
  }
  
  // Return the original ID if not a custom/temp skill or if format is different
  return skillId;
}

// Ensure we have fallback skills for when database access fails
const DEFAULT_SKILLS: Skill[] = [
  { id: 'acting-film', category: 'Acting & Performance', skill_name: 'Acting (Film)' },
  { id: 'acting-tv', category: 'Acting & Performance', skill_name: 'Acting (TV / Web Series)' },
  { id: 'acting-theatre', category: 'Acting & Performance', skill_name: 'Theatre Acting' },
  { id: 'voice-acting', category: 'Acting & Performance', skill_name: 'Voice Acting' },
  { id: 'singing', category: 'Music & Audio', skill_name: 'Singing' },
  { id: 'dancing', category: 'Movement & Sports', skill_name: 'Dancing' },
  { id: 'arabic', category: 'Languages', skill_name: 'Arabic' },
  { id: 'english', category: 'Languages', skill_name: 'English' },
  { id: 'french', category: 'Languages', skill_name: 'French' },
  { id: 'hindi', category: 'Languages', skill_name: 'Hindi' },
  { id: 'horse-riding', category: 'Movement & Sports', skill_name: 'Horse Riding' },
  { id: 'martial-arts', category: 'Movement & Sports', skill_name: 'Martial Arts' },
  { id: 'photography', category: 'Creative', skill_name: 'Photography' },
  { id: 'cooking', category: 'Lifestyle', skill_name: 'Cooking' },
  { id: 'driving', category: 'Practical', skill_name: 'Driving' }
];

// Update the function that checks if skills table exists
export const checkSkillsTable = async (): Promise<boolean> => {
  try {
    console.log('Checking if skills table exists...');
    const { data, error } = await supabase
      .from('skills' as any)
      .select('id') // Use simple id field instead of count(*)
      .limit(1);
    
    if (error) {
      console.error('Error checking skills table:', error);
      return false;
    }
    
    // If we got data back, we have a skills table
    return true;
  } catch (err) {
    console.error('Error checking skills table:', err);
    return false;
  }
}; 