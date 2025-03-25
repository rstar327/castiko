
import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from '../types';
import { updateUserProfile } from '../authUtils';

export async function logout() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
  return { success: true };
}

export async function updateUser(userId: string, data: Partial<UserProfile>) {
  await updateUserProfile(userId, data);
  return { success: true };
}
